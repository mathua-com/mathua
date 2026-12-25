package server

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/auth"
	"github.com/chuma-beep/mathua/internal/concepts"
	"github.com/chuma-beep/mathua/internal/engine"
	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/storage"
	"github.com/chuma-beep/mathua/internal/wrapped"
)

func setupWrappedTestServer(t *testing.T) (*Server, *http.ServeMux, *storage.SQLiteStore, *auth.AuthService) {
	t.Helper()
	store, err := storage.NewSQLiteStore(":memory:")
	if err != nil {
		t.Fatalf("NewSQLiteStore: %v", err)
	}
	t.Cleanup(func() { _ = store.Close() })

	dag, err := concepts.Build([]concepts.Concept{
		{ID: "arith.add", Label: "Addition", Domain: "arithmetic", GradingType: "numeric", MasteryThreshold: concepts.MasteryThreshold{Streak: 3, AvgTimeSeconds: 10}},
		{ID: "alg.linear", Label: "Linear Equations", Domain: "algebra", GradingType: "numeric", Prerequisites: []string{"arith.add"}, MasteryThreshold: concepts.MasteryThreshold{Streak: 3, AvgTimeSeconds: 20}},
	})
	if err != nil {
		t.Fatalf("NewDAG: %v", err)
	}
	eng := engine.New(store, dag, generator.NewRegistry(), nil, nil)
	t.Cleanup(func() { eng.Close() })
	authSvc := auth.New(store)
	srv := New(eng, store, authSvc)
	mux := http.NewServeMux()
	srv.Register(mux)
	return srv, mux, store, authSvc
}

func doJSONReq(t *testing.T, mux http.Handler, method, path, token string, body any) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatalf("encode body: %v", err)
		}
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	return rec
}

func TestWrappedEndpoints_EndToEndAdminLearnerGuestAndShare(t *testing.T) {
	_, mux, store, authSvc := setupWrappedTestServer(t)

	adminTok, adminUser, err := authSvc.Signup("Grace Hopper", "grace", "Password123!")
	if err != nil {
		t.Fatalf("signup admin: %v", err)
	}
	if _, err := store.SetRoleAudited("cli", adminUser.ID, storage.RoleOwner); err != nil {
		t.Fatalf("promote admin: %v", err)
	}

	learnerTok, learner, err := authSvc.Signup("Ada Lovelace", "ada", "Password123!")
	if err != nil {
		t.Fatalf("signup learner: %v", err)
	}
	guest, err := store.ClaimGuestStudent("guest_wrapped_1", "Guest Learner")
	if err != nil {
		t.Fatalf("claim guest: %v", err)
	}
	guestTok, err := auth.IssueGuestToken(guest.ID)
	if err != nil {
		t.Fatalf("issue guest token: %v", err)
	}

	// Seed 2026 activity for learner (Full tier: 12 attempts across 4 days) and guest (Light tier: 2 attempts).
	sess, err := store.CreateSession(learner.ID)
	if err != nil {
		t.Fatalf("create session: %v", err)
	}
	for i := 0; i < 12; i++ {
		ts := time.Date(2026, 4, 1+(i/3), 10, i, 0, 0, time.UTC)
		if _, err := store.RecordAttempt(storage.AttemptEntry{
			SessionID: sess.ID, StudentID: learner.ID, ConceptID: "arith.add",
			Answer: "4", Expected: "4", Correct: true, ElapsedSeconds: 15,
			Timestamp: ts, Source: "practice",
		}); err != nil {
			t.Fatalf("RecordAttempt learner: %v", err)
		}
	}
	if _, err := store.RecordXPEventsBatch([]storage.XPEvent{{
		StudentID: learner.ID, Amount: 180, Reason: "study", EventKey: "w-1",
		CreatedAt: time.Date(2026, 4, 2, 10, 0, 0, 0, time.UTC),
	}}); err != nil {
		t.Fatalf("RecordXPEventsBatch learner: %v", err)
	}
	_ = store.AwardXP(learner.ID, 180, "study", "w-tot")

	gSess, _ := store.CreateSession(guest.ID)
	_, _ = store.RecordAttempt(storage.AttemptEntry{
		SessionID: gSess.ID, StudentID: guest.ID, ConceptID: "arith.add",
		Answer: "2", Expected: "2", Correct: true, ElapsedSeconds: 10,
		Timestamp: time.Date(2026, 5, 1, 10, 0, 0, 0, time.UTC), Source: "practice",
	})

	// 1. Non-admin cannot freeze or publish (403).
	if rec := doJSONReq(t, mux, http.MethodPost, "/api/admin/wrapped/freeze", learnerTok, map[string]any{"year": 2026}); rec.Code != http.StatusForbidden {
		t.Fatalf("non-admin freeze status = %d, want 403", rec.Code)
	}

	// 2. Before publish, learner sees available=false.
	rec := doJSONReq(t, mux, http.MethodGet, "/api/wrapped?year=2026", learnerTok, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("wrapped before publish = %d: %s", rec.Code, rec.Body.String())
	}
	var preResp struct {
		Available bool `json:"available"`
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &preResp)
	if preResp.Available {
		t.Fatal("expected available=false before publish")
	}

	// 3. Cannot publish before freezing (409).
	if rec := doJSONReq(t, mux, http.MethodPost, "/api/admin/wrapped/publish", adminTok, map[string]any{"year": 2026, "published": true}); rec.Code != http.StatusConflict {
		t.Fatalf("publish before freeze status = %d, want 409", rec.Code)
	}

	// 4. Admin freezes then publishes 2026 campaign.
	if rec := doJSONReq(t, mux, http.MethodPost, "/api/admin/wrapped/freeze", adminTok, map[string]any{"year": 2026}); rec.Code != http.StatusOK {
		t.Fatalf("admin freeze status = %d: %s", rec.Code, rec.Body.String())
	}
	if rec := doJSONReq(t, mux, http.MethodPost, "/api/admin/wrapped/publish", adminTok, map[string]any{"year": 2026, "published": true}); rec.Code != http.StatusOK {
		t.Fatalf("admin publish status = %d: %s", rec.Code, rec.Body.String())
	}

	// 5. Learner fetches full recap.
	rec = doJSONReq(t, mux, http.MethodGet, "/api/wrapped?year=2026", learnerTok, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("learner wrapped status = %d: %s", rec.Code, rec.Body.String())
	}
	var learnerResp struct {
		Available bool `json:"available"`
		Wrapped   struct {
			Eligibility string `json:"eligibility"`
			Headline    struct {
				TotalAttempts int `json:"total_attempts"`
				NetXP         int `json:"net_xp"`
			} `json:"headline"`
		} `json:"wrapped"`
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &learnerResp)
	if !learnerResp.Available || learnerResp.Wrapped.Eligibility != "full" || learnerResp.Wrapped.Headline.TotalAttempts != 12 {
		t.Fatalf("unexpected learner wrapped: %+v", learnerResp)
	}

	// 6. Guest fetches own Light recap without account creation, cannot publish share link.
	rec = doJSONReq(t, mux, http.MethodGet, "/api/wrapped?year=2026", guestTok, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("guest wrapped status = %d: %s", rec.Code, rec.Body.String())
	}
	var guestResp struct {
		Available bool `json:"available"`
		Wrapped   struct {
			Eligibility string `json:"eligibility"`
			IsGuest     bool   `json:"is_guest"`
			Competitive struct {
				AnnualRank int `json:"annual_rank"`
				CohortSize int `json:"cohort_size"`
			} `json:"competitive"`
		} `json:"wrapped"`
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &guestResp)
	if !guestResp.Available || !guestResp.Wrapped.IsGuest || guestResp.Wrapped.Eligibility != "light" {
		t.Fatalf("unexpected guest wrapped: %+v", guestResp)
	}
	if guestResp.Wrapped.Competitive.AnnualRank != 0 || guestResp.Wrapped.Competitive.CohortSize != 0 {
		t.Fatalf("guest must not receive cohort rank: %+v", guestResp.Wrapped.Competitive)
	}
	if rec := doJSONReq(t, mux, http.MethodPost, "/api/wrapped/share", guestTok, map[string]any{"year": 2026, "enabled": true}); rec.Code != http.StatusForbidden {
		t.Fatalf("guest share status = %d, want 403", rec.Code)
	}

	// 7. Registered learner enables, reads, rotates and revokes share link.
	shareRec := doJSONReq(t, mux, http.MethodPost, "/api/wrapped/share", learnerTok, map[string]any{
		"year":              2026,
		"enabled":           true,
		"approved_sections": []string{"headline", "archetype"},
	})
	if shareRec.Code != http.StatusOK {
		t.Fatalf("enable share = %d: %s", shareRec.Code, shareRec.Body.String())
	}
	var shareOut struct {
		Enabled bool   `json:"enabled"`
		Token   string `json:"token"`
	}
	_ = json.Unmarshal(shareRec.Body.Bytes(), &shareOut)
	if !shareOut.Enabled || shareOut.Token == "" {
		t.Fatalf("expected minted share token, got %+v", shareOut)
	}

	pubRec := doJSONReq(t, mux, http.MethodGet, "/api/wrapped/share/"+shareOut.Token, "", nil)
	if pubRec.Code != http.StatusOK {
		t.Fatalf("public share = %d: %s", pubRec.Code, pubRec.Body.String())
	}

	// Rotate token; old token must immediately 404.
	rotRec := doJSONReq(t, mux, http.MethodPost, "/api/wrapped/share", learnerTok, map[string]any{
		"year":    2026,
		"enabled": true,
		"rotate":  true,
	})
	var rotOut struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(rotRec.Body.Bytes(), &rotOut)
	if rotOut.Token == "" || rotOut.Token == shareOut.Token {
		t.Fatalf("expected rotated token, got %q vs %q", rotOut.Token, shareOut.Token)
	}
	if oldRec := doJSONReq(t, mux, http.MethodGet, "/api/wrapped/share/"+shareOut.Token, "", nil); oldRec.Code != http.StatusNotFound {
		t.Fatalf("old rotated token status = %d, want 404", oldRec.Code)
	}

	// 8. Admin triggers leaderboard snapshot and learner reads /api/leaderboard/history.
	if snapRec := doJSONReq(t, mux, http.MethodPost, "/api/admin/wrapped/leaderboard-snapshot", adminTok, nil); snapRec.Code != http.StatusOK {
		t.Fatalf("admin leaderboard snapshot = %d: %s", snapRec.Code, snapRec.Body.String())
	}
	histRec := doJSONReq(t, mux, http.MethodGet, "/api/leaderboard/history", learnerTok, nil)
	if histRec.Code != http.StatusOK {
		t.Fatalf("leaderboard history = %d: %s", histRec.Code, histRec.Body.String())
	}
	var histOut struct {
		StartedAt string `json:"started_at"`
		Titles    []any  `json:"titles"`
		Snapshots []any  `json:"snapshots"`
	}
	_ = json.Unmarshal(histRec.Body.Bytes(), &histOut)
	if histOut.StartedAt == "" || len(histOut.Snapshots) == 0 {
		t.Fatalf("expected recorded leaderboard history after snapshot run, got %+v", histOut)
	}

	// 9. Verify admin overview, preview, regenerate, title revoke, corrections, versioned re-freeze, audit logs, hidden privacy, guest adoption, ResetProgress & DeleteAccount.
	ovRec := doJSONReq(t, mux, http.MethodGet, "/api/admin/wrapped?year=2026", adminTok, nil)
	if ovRec.Code != http.StatusOK {
		t.Fatalf("admin wrapped overview = %d: %s", ovRec.Code, ovRec.Body.String())
	}
	prevRec := doJSONReq(t, mux, http.MethodGet, "/api/admin/wrapped/preview?year=2026&q=ada", adminTok, nil)
	if prevRec.Code != http.StatusOK {
		t.Fatalf("admin wrapped preview = %d: %s", prevRec.Code, prevRec.Body.String())
	}
	if bytes.Contains(prevRec.Body.Bytes(), []byte(rotOut.Token)) {
		t.Fatal("admin preview must never expose learner share_token")
	}

	// Per-learner snapshot regeneration preserves share link and logs wrapped.regenerate.
	regenRec := doJSONReq(t, mux, http.MethodPost, "/api/admin/wrapped/regenerate", adminTok, map[string]any{
		"year":   2026,
		"q":      "ada",
		"reason": "QA verification",
	})
	if regenRec.Code != http.StatusOK {
		t.Fatalf("admin regenerate = %d: %s", regenRec.Code, regenRec.Body.String())
	}
	if afterRegenPub := doJSONReq(t, mux, http.MethodGet, "/api/wrapped/share/"+rotOut.Token, "", nil); afterRegenPub.Code != http.StatusOK {
		t.Fatalf("share link should survive per-learner regeneration, got %d", afterRegenPub.Code)
	}

	// Soft-revoke a leaderboard title and verify it disappears from learner history.
	allTitles, err := store.ListAllLeaderboardTitles(20)
	if err != nil || len(allTitles) == 0 {
		t.Fatalf("expected awarded titles after snapshot run, got %d (err=%v)", len(allTitles), err)
	}
	revRec := doJSONReq(t, mux, http.MethodPost, "/api/admin/wrapped/titles/revoke", adminTok, map[string]any{
		"title_id": allTitles[0].ID,
		"reason":   "test revocation audit",
	})
	if revRec.Code != http.StatusOK {
		t.Fatalf("admin revoke title = %d: %s", revRec.Code, revRec.Body.String())
	}
	activeAfterRevoke, _ := store.ListStudentLeaderboardTitles(allTitles[0].StudentID)
	for _, tItem := range activeAfterRevoke {
		if tItem.ID == allTitles[0].ID {
			t.Fatalf("revoked title %q still returned to learner", tItem.ID)
		}
	}

	// Record audited leaderboard correction (disqualify_account) preserving original vs corrected distinction.
	corrRec := doJSONReq(t, mux, http.MethodPost, "/api/admin/wrapped/leaderboard-corrections", adminTok, map[string]any{
		"correction_type": "disqualify_account",
		"board_kind":      "all_time",
		"q":               "ada",
		"reason":          "audit test disqualification",
	})
	if corrRec.Code != http.StatusOK {
		t.Fatalf("admin leaderboard correction = %d: %s", corrRec.Code, corrRec.Body.String())
	}
	standingsAfterDisq, err := store.ComputeBoardStandings("all_time", time.Time{}, time.Time{}, 20)
	if err != nil {
		t.Fatalf("ComputeBoardStandings after disqualify: %v", err)
	}
	for _, stRow := range standingsAfterDisq {
		if stRow.StudentID == learner.ID {
			t.Fatalf("disqualified learner %s still present in corrected all_time standings", learner.ID)
		}
	}

	// Guest adopting via SignupWithGuest upgrades cached guest Wrapped snapshot without duplicating events.
	adoptedTok, adoptedUser, err := authSvc.SignupWithGuest("Adopted Guest", "adopted_guest", "Password123!", guest.ID)
	if err != nil {
		t.Fatalf("SignupWithGuest: %v", err)
	}
	if adoptedUser.ID != guest.ID {
		t.Fatalf("expected guest ID preserved on adoption: got %q want %q", adoptedUser.ID, guest.ID)
	}
	adoptedWrapRec := doJSONReq(t, mux, http.MethodGet, "/api/wrapped?year=2026", adoptedTok, nil)
	if adoptedWrapRec.Code != http.StatusOK {
		t.Fatalf("adopted guest wrapped = %d: %s", adoptedWrapRec.Code, adoptedWrapRec.Body.String())
	}
	var adoptedResp struct {
		Wrapped struct {
			IsGuest  bool `json:"is_guest"`
			Headline struct {
				TotalAttempts int `json:"total_attempts"`
			} `json:"headline"`
		} `json:"wrapped"`
		Share struct {
			CanShareLink bool `json:"can_share_link"`
		} `json:"share"`
	}
	_ = json.Unmarshal(adoptedWrapRec.Body.Bytes(), &adoptedResp)
	if adoptedResp.Wrapped.IsGuest || !adoptedResp.Share.CanShareLink || adoptedResp.Wrapped.Headline.TotalAttempts != 1 {
		t.Fatalf("adopted guest wrapped did not cleanly upgrade without duplicating events: %+v", adoptedResp)
	}

	// Re-freeze bumps calculation_version by 1.
	refRec := doJSONReq(t, mux, http.MethodPost, "/api/admin/wrapped/freeze", adminTok, map[string]any{
		"year":     2026,
		"refreeze": true,
	})
	if refRec.Code != http.StatusOK {
		t.Fatalf("admin refreeze = %d: %s", refRec.Code, refRec.Body.String())
	}
	var refOut struct {
		Campaign struct {
			CalculationVersion int `json:"calculation_version"`
		} `json:"campaign"`
	}
	_ = json.Unmarshal(refRec.Body.Bytes(), &refOut)
	wantRefreezeVersion := wrapped.CalculationVersion + 1
	if refOut.Campaign.CalculationVersion != wantRefreezeVersion {
		t.Fatalf("refreeze calculation_version = %d, want %d (CalculationVersion=%d bumped by refreeze)", refOut.Campaign.CalculationVersion, wantRefreezeVersion, wrapped.CalculationVersion)
	}

	// Config exposes seasonal featured year and published archive list, and archiving
	// hides the sidebar spotlight while keeping 2026 in wrapped_published_years.
	cfgFeaturedRec := doJSONReq(t, mux, http.MethodGet, "/api/config", "", nil)
	if cfgFeaturedRec.Code != http.StatusOK {
		t.Fatalf("GET /api/config = %d: %s", cfgFeaturedRec.Code, cfgFeaturedRec.Body.String())
	}
	var cfgFeatured struct {
		WrappedFeaturedYear   int   `json:"wrapped_featured_year"`
		WrappedPublishedYears []int `json:"wrapped_published_years"`
	}
	_ = json.Unmarshal(cfgFeaturedRec.Body.Bytes(), &cfgFeatured)
	if cfgFeatured.WrappedFeaturedYear != 2026 || len(cfgFeatured.WrappedPublishedYears) != 1 || cfgFeatured.WrappedPublishedYears[0] != 2026 {
		t.Fatalf("featured /api/config = %+v, want featured=2026 published=[2026]", cfgFeatured)
	}
	archiveRec := doJSONReq(t, mux, http.MethodPost, "/api/admin/wrapped/publish", adminTok, map[string]any{
		"year":            2026,
		"featured_in_nav": false,
	})
	if archiveRec.Code != http.StatusOK {
		t.Fatalf("archive featured_in_nav=false = %d: %s", archiveRec.Code, archiveRec.Body.String())
	}
	cfgArchivedRec := doJSONReq(t, mux, http.MethodGet, "/api/config", "", nil)
	var cfgArchived struct {
		WrappedFeaturedYear   int   `json:"wrapped_featured_year"`
		WrappedPublishedYears []int `json:"wrapped_published_years"`
	}
	_ = json.Unmarshal(cfgArchivedRec.Body.Bytes(), &cfgArchived)
	if cfgArchived.WrappedFeaturedYear != 0 || len(cfgArchived.WrappedPublishedYears) != 1 || cfgArchived.WrappedPublishedYears[0] != 2026 {
		t.Fatalf("archived /api/config = %+v, want featured=0 published=[2026]", cfgArchived)
	}

	// Admin audit log recorded every Wrapped & leaderboard mutation.
	auditEvents, err := store.ListAdminAudit(50, 0)
	if err != nil {
		t.Fatalf("ListAdminAudit: %v", err)
	}
	seenActions := map[string]bool{}
	for _, ev := range auditEvents {
		seenActions[ev.Action] = true
	}
	for _, want := range []string{
		"wrapped.freeze", "wrapped.publish", "wrapped.regenerate",
		"leaderboard.snapshot_run", "leaderboard.title_revoke", "leaderboard.correction",
	} {
		if !seenActions[want] {
			t.Fatalf("expected admin_audit action %q to be logged; saw %v", want, seenActions)
		}
	}

	// Hidden leaderboard privacy omits competitive rank and leaderboard history.
	if err := store.UpdateSettings(learner.ID, `{"leaderboard_privacy":"hidden"}`); err != nil {
		t.Fatalf("UpdateSettings: %v", err)
	}
	hidHistRec := doJSONReq(t, mux, http.MethodGet, "/api/leaderboard/history", learnerTok, nil)
	var hidHist struct {
		HiddenByPrivacy bool  `json:"hidden_by_privacy"`
		Snapshots       []any `json:"snapshots"`
	}
	_ = json.Unmarshal(hidHistRec.Body.Bytes(), &hidHist)
	if !hidHist.HiddenByPrivacy || len(hidHist.Snapshots) != 0 {
		t.Fatalf("expected hidden leaderboard history when privacy=hidden, got %+v", hidHist)
	}

	// ResetProgress must preserve the learner's frozen wrapped snapshot.
	if err := store.ResetProgress(learner.ID); err != nil {
		t.Fatalf("ResetProgress: %v", err)
	}
	afterReset, err := store.GetWrappedSnapshot(2026, learner.ID)
	if err != nil || afterReset == nil {
		t.Fatalf("expected frozen wrapped snapshot to survive ResetProgress, got (%v, %v)", afterReset, err)
	}

	// DeleteAccount must delete the learner's wrapped snapshots.
	if err := store.DeleteAccount(learner.ID); err != nil {
		t.Fatalf("DeleteAccount: %v", err)
	}
	afterDel, err := store.GetWrappedSnapshot(2026, learner.ID)
	if err != nil {
		t.Fatalf("GetWrappedSnapshot after DeleteAccount: %v", err)
	}
	if afterDel != nil {
		t.Fatalf("expected wrapped snapshot to be deleted on DeleteAccount, still found %+v", afterDel)
	}
}
