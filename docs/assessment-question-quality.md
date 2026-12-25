# Assessment question quality audit and remediation

Date: 2026-12-24. Policy version: `2026-12-24.1`.

This document records an audit of every assessment source Mathua serves, the defect found in the Wishart concept, the quality layer built to detect and prevent it and the operational limits that remain. Counts in this document come from the audit tool and the report it writes. The report is the source of truth for per-question evidence.

## 1. Root cause of the Wishart defect

The learner reported this question on `prob.mv.wishart`:

> A Wishart matrix has 57 degrees of freedom. How many degrees of freedom does it have?

Expected answer: `57`.

The question came from the generator for `prob.mv.wishart` in `internal/generator/probability/wave26.go`. The template interpolated `nu` into the premise and asked the learner to report `nu` again. The answer `nu` was computed from the same parameter as the premise, so the item was logically a tautology. The earlier repair in commit `eda2006a` changed KP1 to ask for the trace of the expected value, which is `d * nu`. The audit found that KP1 was only one instance. KP2 restated the dimension as a variable count. KP3 restated the number of symmetric entries instead of asking a mathematical consequence.

Root cause in the pipeline:

1. A generator computes a key by projecting its own input parameter, for example `answer = nu` after putting `nu` in the stem.
2. `Registry.Register` checks only that a generator exists and that graded generators accept their own key. It had no semantic check, no independent math check and no concept check.
3. `Registry.GenerateContext` returned the first generated problem without validating its logical relation to the stem.
4. Diagnostic, lesson practice, review, quiz and practice selection all draw from `Registry.GenerateContext` or `BatchGenerateContext`, so every pathway inherited the defect.
5. Curated questions imported through `scripts/seed-questions` and served by `handlePractice` had no quality check either.
6. Existing tests checked formatting, overflow, LaTeX duplication and answer-pattern leaks. None checked tautology, independent answer verification or concept alignment.

Wishart now passes all three knowledge points. KP1 asks for the trace of the expected value with an identity scale matrix (`d * nu`). KP2 asks for the expected `(1,1)` entry (`nu`). KP3 asks for the number of independent off-diagonal entries (`d(d-1)/2`). The facts map is unchanged, so difficulty and prompt parameter distributions are preserved.

## 2. Assessment source and pathway inventory

| Source or pathway | Location | Selection or delivery | Gate coverage |
| --- | --- | --- | --- |
| Generator registry | `internal/generator/registry.go` | Used by study, review, remedial, practice, diagnostic, quiz and lab | Fail-closed before return, redraw then quarantine |
| Main practice | `internal/server/server.go` `handlePractice` | Generator batch when a generator exists; curated DB rows otherwise | Generator gate plus curated evaluator filter |
| Diagnostic CAT | `internal/diagnostic/cat.go` | Calls registry for adaptive items | Registry gate |
| Mastery quiz | `internal/quiz/quiz.go` | Calls registry and grades via grader | Registry gate |
| Engine next, review and remedial | `internal/engine/engine.go` | Calls `GenerateContext` and persists anchors | Registry gate |
| Curated DB import | `scripts/seed-questions/main.go` | External JSON into `questions` | Fail-closed evaluator before import |
| Reasoning Lab | `internal/reasoning` catalogue | Four exercise kinds, 466 items | Evaluated by `cmd/audit-questions -include-reasoning` |
| Learner reports | `POST /api/reports`, `internal/server/reports.go` | Stored in `question_reports` | Admin detail and stats evaluate report content |
| Admin reports | `internal/server/adminv2.go` | List, detail, status update and grade replay | Detail returns quality payload; list with `stats=1` returns aggregates |

The practice handler is the only reader of the curated `questions` table during delivery. The main binary purges generated rows from that table at boot, so generated items always pass through the registry.

## 3. Defect taxonomy and rules

The quality layer in `internal/quality` implements five categories, ten independent dimensions and four dispositions.

Categories:

- A, logical and semantic: tautology, circular definition, answer leakage, repetition, missing information, multiple interpretations, contradictory premise, invalid premise, ambiguous wording, no valid answer.
- B, mathematical correctness: wrong key, invalid theorem application, missing assumption, unit or dimension mismatch, boundary condition, explanation mismatch.
- C, assessment design: concept mismatch, too trivial, guessable, untaught dependency, low discrimination, pedagogically useless.
- D, answer and grading: invalid answer specification, grading mismatch, grader rejects its own key, grader too permissive, equivalent format rejected, precision or tolerance.
- E, language and presentation: grammar fragment, broken LaTeX, ambiguous reference, missing diagram, rendered symbol, unclear instructions.

Dimensions, each scored and explained separately:

1. `mathematical_correctness`
2. `logical_consistency`
3. `semantic_clarity`
4. `answer_validity`
5. `concept_alignment`
6. `pedagogical_usefulness`
7. `difficulty_appropriateness`
8. `diagnostic_discrimination`
9. `answer_leakage`
10. `grading_compatibility`

A result carries dimension results, findings with severity and evidence, a disposition, a suggested correction and a human review flag. A critical finding forces disposition `reject` and sets every relevant dimension to zero. Scores are not averaged into a single quality score. Only `pass` and `warning` are allowed into active assessment. `reject` and `needs_review` are quarantined.

Notable deterministic rules:

- Tautology detection matches a premise quantity with a question for the same noun and an answer equal to the premise value. It also handles alias forms such as dimension and coordinate, category and concentration parameter and explicit answer announcements.
- Independent math checks evaluate arithmetic, exact rational polynomials, derivatives, antiderivatives, linear equations and quadratic roots. They compare a computed value with the stored key and flag wrong keys as critical.
- Grading compatibility checks that the configured grader accepts its own key, rejects clearly wrong values, accepts equivalent decimal and fraction forms where appropriate and never accepts a proof payload in a numeric field.
- Semantic checks reject negative discriminants presented as real roots, contradictory premises, probability values outside zero to one, invalid theorem hypotheses, unit mismatches, concept mismatch, circular definitions and explanation contradictions.
- Language checks detect doubled LaTeX commands, unmatched inline math and left-right delimiters, replacement characters, duplicated words and missing diagrams.
- Any panic inside an evaluator becomes a `validation_error` reject that requires human review. It cannot become a pass.

## 4. Audit counts

Fast deterministic audit command:

```sh
go run ./cmd/audit-questions -sample 1 -no-grading -out reports/question-audit-fast.json
```

Reports: `reports/question-audit.json` (grading-enabled) and `reports/question-audit-fast.json` (deterministic checks only).

Counts for the grading-enabled inspection on 2026-12-25:

| Metric | Count |
| --- | ---: |
| Inspected items | 12571 |
| Pass | 12571 |
| Warning | 0 |
| Reject | 0 |
| Needs review | 0 |
| Critical failures | 0 |
| Exact duplicate groups | 79 |
| Near-duplicate groups | 790 |
| Invalid answer specifications | 0 |
| High-risk concepts | 0 |

The 12571 inspected items cover all 4035 registered generator concepts across their knowledge points and sample draws (12105 items, all pass), Reasoning Lab exercises (466 items, all pass, enabled by default with `-include-reasoning=true`) and curated rows found in the local `questions` table. The local database had zero curated rows at audit time. The report records counts separately in `by_source`.

Defects by category:

| Category | Count |
| --- | ---: |
| A, logical and semantic | 0 |
| B, mathematical correctness | 0 |
| C, assessment design | 0 |
| D, answer and grading | 0 |
| E, language and presentation | 0 |

The grading-enabled audit reports zero rejects. The grading-enabled audit also checks grader self-consistency, proof envelopes and numeric tolerance. It reports no grading defects and no warnings after the numeric tolerance fix described below. The fast audit omits grader subprocess calls for speed. Because the two audits draw independently from the process-wide random source, their counts can differ. The committed fast report records 1 reject across 1 concept, the draw-dependent `alg.exp.half_life` variant whose KP3 stem draws a fraction of one half; the grading sample drew no failing variant. Neither report treats a high pass count as proof of mathematical soundness; the tools report coverage and limits explicitly.

## 5. Repaired and quarantined items

Repaired in the quality branch:

- `prob.mv.wishart` KP1, KP2 and KP3 in `internal/generator/probability/wave26.go`, with matching recomputation tests in `wave26_test.go`. KP1 asks for the trace of the expected value. KP2 asks for the expected `(1,1)` entry with scale matrix `a I`. KP3 asks for the number of independent off-diagonal entries.
- All 35 concepts in `wave26.go`: the seven `prob.stoch.*` concepts (quadratic variation, Ito formula, Ito isometry, Girsanov, Fokker-Planck, martingale representation and Levy characterisation), the seven `prob.stat.*` concepts (estimator, bias, consistency, sufficiency, Cramer-Rao, MLE and confidence interval), the seven `prob.mv.*` concepts (normal, conditioning, covariance, Dirichlet, copula, Wishart and elliptical), the seven `prob.comb.*` concepts (coupon, birthday, occupancy, records, permutation, hashing and bins) and the seven `prob.rel.*` concepts (hazard, survival, Weibull, reliability function, MTBF, series and parallel). Each knowledge point now asks for a derived integer quantity, keeps its facts map and recomputation test. Each passes the quality gate with at least five distinct prompts per knowledge point in twelve draws.
- `prob.process.gaussian` in `wave6_remaining.go`, with matching recomputation tests in `wave6_remaining_test.go`: covariance of Brownian motion at two times, variance of an increment and a conditional expectation given an earlier value.
- All 22 previously quarantined machine learning concepts in `internal/generator/machinelearning/wave22.go`, with recomputation tests in `wave22_test.go`: the six `ml.causal.*` concepts (ATE, confounding, counterfactual, DAG, instrumental variables and propensity), the three `ml.kernel.*` concepts (GP regression, kernel PCA and multiple kernel), the four `ml.prob.*` concepts (Bayesian optimization, Dirichlet, MCMC and variational inference), the five `ml.robust.*` concepts (adversarial examples, distribution shift, fairness, OOD and poisoning) and the four `ml.theory.*` concepts (concentration, ERM, no free lunch and shattering). Each knowledge point now asks for a derived integer quantity and passes the quality gate.
- Numeric grading tolerance in `internal/grader/numeric.go`: fixed decimal keys use half a unit in the last printed place, so a large key such as `9218138713.786` no longer accepts `9218138721.036` through a relative window. Exact integer keys reject nonzero fractional additions. Regression tests are in `numeric_tolerance_test.go`.

The probability and machine learning redesigns removed all 22 probability rejects and all 22 machine learning rejects reported earlier, including their 39 previously quarantined concepts. Together with the discrete, linear algebra, geometry, optimization, precalculus, abstract structures, numerical analysis, ordinary differential equations and topology redesigns below, no probability, machine learning, discrete, linear algebra, geometry, optimization, precalculus, abstract structures, numerical analysis, ordinary differential equations or topology concept remains quarantined in the grading audit.

- Discrete family in `internal/generator/discrete`: all 16 quarantined concepts (Dijkstra, Huffman, backtracking, branch and bound, Shannon entropy, LDPC, BCH, space complexity, approximation algorithms, characteristic roots, continued fractions, lattices, loop invariants, infinite descent, constructive proofs and Turing machines) now ask derived integer computations across all three knowledge points. Entropy lives in `variety_wave2g.go` and Turing machines in `wave6_remaining.go`; the other functions and helpers live in `wave27.go`. Recompute cases are in `wave27_test.go` and `wave6_remaining_test.go`.
- Linear algebra family in `internal/generator/linalg/wave24.go`: all 10 quarantined concepts (direct sums, Jacobi splitting, residuals, convergence rates, Arnoldi, GMRES, conjugate gradients, preconditioned iterations, forward error and componentwise stability) now ask derived integer computations across all three knowledge points, with recompute cases in `wave24_test.go`. Formulas are wrapped in LaTeX and facts maps are preserved.

- Geometry family in `internal/generator/geometry/wave28.go`: all four quarantined concepts (`geo.solid.platonic`, `geo.polygon.apothem`, `geo.polygon.star` and `geo.polygon.constructible`) now ask derived integer computations across all three knowledge points, with recomputation tests in `wave28_test.go`. Constructible polygons also publishes the `primes` fact used by its existing solution schema.
- Optimization family: all five quarantined concepts (`optim.column_generation` and `optim.dantzig_wolfe` in `internal/generator/optimization/wave13b.go`, `optim.bundle_method` in `wave13c.go`, `optim.riccati` in `wave14.go` and `optim.complex_step` in `wave14c.go`) now ask derived integer computations across all three knowledge points, with recomputation tests in `recompute_test.go`.

- Precalculus and abstract structures families: all five quarantined precalculus concepts (`precalc.exp.log_properties`, `precalc.trig.harmonic`, `precalc.seq.geometric_mean`, `precalc.seq.amortization` and `precalc.seq.series_bound`) in `internal/generator/precalculus/wave25.go` and all three quarantined abstract structures concepts (`abstract.structures.chain_homotopy`, `abstract.structures.direct_limit` and `abstract.structures.exact_functor`) in `internal/generator/abstract/wave23.go` now ask derived integer computations across all three knowledge points. Recompute cases live in `wave25_test.go` and `wave23_test.go`. Raw formulas are wrapped in LaTeX. The Artin and Hilbert90 parameter lists were expanded to remove variety flakes. The quarantine gate test now uses a synthetic tautology generator so it does not depend on an unrepaired concept.
- Numerical analysis family: all four quarantined concepts in `internal/generator/numerical/wave16.go` and `wave16c.go` (`numa.sparse.matvec`, `numa.stochastic.quasi`, `numa.stochastic.bootstrap` and `numa.stochastic.rng`) now ask derived integer computations across all three knowledge points. Sparse matrix-vector products ask multiply-add counts and savings, quasi-Monte Carlo asks digit gain, bound factor and warm-up adjusted evaluations, bootstrap asks total observations, operation counts and replicates per worker. Random number generation asks LCG values and total seeds. Global quality checks pass.
- Ordinary differential equations family: all three quarantined concepts in `internal/generator/odes/wave15b.go` (`ode.stiff.rosenbrock`, `ode.stiff.symplectic` and `ode.variational.geodesic`) now ask derived integer computations across all three knowledge points. Rosenbrock counts scalar unknowns, matrix factorizations and total linear solves. Symplectic integration counts force evaluations, phase-space dimension and energy-error width. Geodesics count squared lengths and angular metric components. Global quality checks pass.
- Topology family: all three quarantined concepts in `internal/generator/topology/wave20b.go` and `wave7_remaining.go` (`topo.hom.snake_lemma`, `topo.partition_unity` and `topo.singular_homology`) now ask derived integer computations across all three knowledge points, with recomputation updates in `wave20_test.go` and `wave7_remaining_test.go`. The snake lemma counts groups, degree shifts and gaps between segments. Partition of unity counts refinement sets, overlapping support pairs and surviving nonzero functions. Singular homology counts graph first-homology rank, wedge sums and Euler characteristic. Global quality checks pass.

Quarantined automatically by the fail-closed gate because their templates restate a premise as a count and cannot be repaired without choosing a new mathematical objective. Each remains in the registry so an operator can inspect the quality error, and selection returns QualityError. The 1 concept is `alg.exp.half_life`. Its KP3 stem draws one-half of the original amount with probability one quarter. In that draw the answer equals the given half-life. The fast report accounts for 1 rejected item; the grading report drew no failing variant.

Each quarantined record stays in the JSON report with its original question, answer, explanation, findings, defect codes, suggested correction and resolution status `quarantined_pending_review`. No learner attempt or report is deleted.
## 6. Validation architecture and prevention

Creation, import and selection use one versioned policy:

- `quality.Evaluator` caches results by SHA-256 of policy version and item content. Expensive checks such as symbolic equivalence or grader replay are skipped in the hot path when the type is not safely inferable and are run in the audit command and admin reporting.
- `Registry.GenerateContext` evaluates each draw, redraws up to eight attempts and caches the last rejection as quarantine for that concept. A defective item cannot enter active assessment even if an earlier stage accepted it.
- `BatchGenerateContext` returns only allowed items. If none survive, it returns `QualityError`.
- `handlePractice` filters curated rows through the same evaluator and returns 503 if rows exist but none pass. It never falls back to an unvalidated row.
- `scripts/seed-questions` rejects defective external rows and exits with code 2 after importing only passing rows.
- Admin report detail evaluates the reported content and exposes the full quality payload. `GET /api/admin/reports?stats=1` aggregates quality dispositions, defect categories, defect codes and recurring concepts.
- Existing report status changes remain in the admin audit history. Report records and learner attempts are never removed by the pipeline.

Lean 4 is not used to judge semantic or pedagogical quality. The existing `internal/leanverify` and `formal/` tooling can check formal claims such as an algebra identity under stated hypotheses. `quality.DeepVerifier` is an optional hook for that purpose. A formal pass says nothing about clarity, difficulty, leakage and concept fit. An unavailable Lean toolchain never turns a deterministic semantic reject into a pass. No external paid AI service is called.

## 7. Regression coverage and math verification

Tests added:

- `internal/quality/quality_test.go`: Wishart old and repaired variants, Dirichlet and other tautologies, legitimate coincidental numbers and answer terms, leakage, circular definitions, missing information, invalid real roots, contradictory premises, theorem hypotheses, unit mismatch, ambiguous square root, concept mismatch, broken LaTeX, explanation mismatch, wrong and correct arithmetic keys, derivative and integral keys, polynomial equivalence, grader self-key and permissive or rejecting graders, proof payload in numeric field, duplicates, cache reuse, report aggregation and critical override.
- `internal/generator/all/quality_gate_test.go`: real registry serves repaired Wishart items, while a synthetic tautology generator is rejected through `QualityError`.
- `internal/server/admin_quality_test.go`: report detail payload contains defect categories, original question, expected and actual answers, concept mapping, findings, dimensions, correction and resolution fields.

Deterministic math verification is intentionally bounded to questions whose mathematics can be parsed exactly or evaluated safely. It computes independent answers instead of trusting generator keys, checks polynomial equivalence with exact rational coefficients and checks domain conditions such as negative discriminants and theorem hypotheses. Questions outside those parsers receive partial verification scores and are never marked mathematically verified solely because an LLM or another generator agrees.

## 8. Limitations and human review

- The semantic detectors are deterministic heuristics plus exact parsers. They can miss subtle mathematical falsehoods or unusual prose. A pass means no rule matched, not a proof of correctness.
- The draw-dependent `alg.exp.half_life` variant is the only rejected item in the committed reports. It is not automatically rewritten because a new stem and key could silently change the assessed knowledge point, difficulty or pedagogical objective. The report preserves the evidence and recommended disposition.
- Duplicate counts vary between audit runs because generators draw from the process-wide random source. The report records the count for the specific run. Exact duplicates and near-duplicates are reported but do not automatically reject items, because similar wording can be legitimate across draws or parameterized templates.
- Generator draws use the global random source, so repeated audit runs can draw different samples and shift duplicate group counts or expose a borderline template in a later run. Run the audit after any generator change and treat any new quarantine as a defect to inspect.
- Grading checks run fully in the grading-enabled audit and admin path. The hot path skips symbolic grading when the grading type cannot be inferred safely, which is recorded as a partial compatibility score.
- Curated rows in deployments must be reimported through the gated seed command or filtered by serving. Existing curated rows that fail the gate are withheld, not served.
- Lean verification covers only explicitly formalized claims. It is not a semantic judge and it is not on the runtime path.

## 9. Exact files changed

Quality package:

- `internal/quality/types.go`
- `internal/quality/semantic.go`
- `internal/quality/mathcheck.go`
- `internal/quality/grading.go`
- `internal/quality/evaluate.go`
- `internal/quality/duplicates.go`
- `internal/quality/report.go`
- `internal/quality/quality_test.go`

Integration and remediation:

- `internal/generator/registry.go`
- `internal/generator/generator_test.go`
- `internal/generator/solutions_contract_test.go`
- `internal/generator/all/quality_gate_test.go`
- `internal/generator/probability/wave26.go`
- `internal/generator/probability/wave26_test.go`
- `internal/generator/probability/wave6_remaining.go`
- `internal/generator/probability/wave6_remaining_test.go`
- `internal/generator/machinelearning/wave22.go`
- `internal/generator/machinelearning/wave22_test.go`
- `internal/generator/precalculus/wave9_remaining.go`
- `internal/grader/numeric.go`
- `internal/grader/numeric_tolerance_test.go`
- `internal/server/server.go`
- `internal/server/adminv2.go`
- `internal/server/admin_quality_test.go`
- `internal/generator/discrete/wave27.go`
- `internal/generator/discrete/wave27_test.go`
- `internal/generator/discrete/variety_wave2g.go`
- `internal/generator/discrete/wave6_remaining.go`
- `internal/generator/discrete/wave6_remaining_test.go`
- `internal/generator/linalg/wave24.go`
- `internal/generator/linalg/wave24_test.go`
- `scripts/seed-questions/main.go`
- `cmd/audit-questions/main.go`
- `reports/question-audit.json`
- `internal/generator/precalculus/wave25.go`
- `internal/generator/precalculus/wave25_test.go`
- `internal/generator/abstract/wave23.go`
- `internal/generator/abstract/wave23_test.go`
- `internal/generator/numerical/wave16.go`
- `internal/generator/numerical/wave16c.go`
- `internal/generator/odes/wave15b.go`
- `internal/generator/topology/wave7_remaining_test.go`
- `internal/generator/topology/wave20_test.go`
- `internal/generator/topology/wave7_remaining.go`
- `internal/generator/topology/wave20b.go`
- `reports/question-audit-fast.json`
- `docs/assessment-question-quality.md`

- `internal/generator/geometry/wave28.go`
- `internal/generator/geometry/wave28_test.go`
- `internal/generator/optimization/wave13b.go`
- `internal/generator/optimization/wave13c.go`
- `internal/generator/optimization/wave14.go`
- `internal/generator/optimization/wave14c.go`
- `internal/generator/optimization/recompute_test.go`

## 10. Database migrations

No schema change is required for this release. Quality results are deterministic from immutable generator code, policy version and item content, so they are computed and cached instead of stored. Learner reports keep their existing fields and admin report status history remains in the existing audit table. The audit JSON stores the full snapshot and evidence for offline review and rollback comparison.

If a later release needs reviewed question revisions stored in the database, add a new versioned table rather than overwriting `questions` or `question_reports`. Do not delete report history during that migration.

## 11. Rollout, rollback and operations

Rollout steps:

1. Run `go test ./internal/quality ./internal/generator/... ./internal/server/...` and `go test ./...`.
2. Run `go run ./cmd/audit-questions -sample 1 -no-grading -out reports/question-audit-fast.json` and inspect `totals`, `quarantined` and `high_risk_concepts`. Run the grading-enabled audit before a release that changes graders.
3. Deploy the quality gate with the registry. Monitor `QualityError` responses and the admin report stats. Concepts in the quarantine list return no question until their generators are redesigned.
4. Reimport curated content with `scripts/seed-questions`; the command exits non-zero when it finds a defective row.
5. Review admin reports in order of recurring defect codes and concept IDs. Record resolutions through the existing report status workflow so the decision stays auditable.

Rollback:

1. Revert this change set to restore the previous registry and handlers. The schema is unchanged, so no database rollback is needed.
2. Keep `reports/question-audit-fast.json` and any grading audit JSON: they record the policy version and the exact rejected items. Do not clear learner reports or attempts during rollback.
3. A rollback re-exposes the known defects until a fix is redeployed. Do not rollback the registry gate alone while leaving curated content ungated.
