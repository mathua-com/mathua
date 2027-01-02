#!/usr/bin/env python3
"""Check package boundaries that the Go compiler cannot enforce.

Go rejects import cycles, but it cannot reject a low-level package importing a
high-level one. The durable turn store, private model history, model policy and
background job packages must stay independent of HTTP, storage and model
providers so they remain testable without a running server or database.

A boundary violation fails unless it is recorded in
`scripts/architecture_baseline.json`. The baseline is shrink-only: removing an
entry is always allowed, adding one is an explicit review decision in the
commit that edits the baseline file. Use `--write-baseline` to regenerate it
after deciding that a new edge is justified.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODULE = "github.com/chuma-beep/mathua/"
BASELINE = ROOT / "scripts" / "architecture_baseline.json"

RULES: dict[str, tuple[str, ...]] = {
    "internal/turns": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/ai",
        "internal/agent",
        "internal/jobs",
    ),
    "internal/modelhistory": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/ai",
        "internal/agent",
        "internal/turns",
    ),
    "internal/ai/tools": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/turns",
    ),
    "internal/ai/mount": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/ai/tools",
        "internal/ai/capabilities",
        "internal/turns",
    ),
    "internal/ai/capabilities": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/ai/tools",
        "internal/ai/mount",
        "internal/turns",
    ),
    "internal/jobs": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/ai",
    ),
    "internal/agent": (
        "internal/server",
        "internal/storage",
        "internal/engine",
    ),
    "internal/storage": (
        "internal/server",
        "internal/engine",
    ),
    "internal/socratic": (
        "internal/server",
        "internal/storage",
    ),
    "internal/entitlements": (
        "internal/server",
        "internal/storage",
    ),
    "internal/reasoning": (
        "internal/server",
        "internal/storage",
    ),
    "internal/imports": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/ai",
        "internal/turns",
        "internal/jobs",
    ),
    "internal/safearchive": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/ai",
        "internal/turns",
        "internal/jobs",
    ),
    "internal/externalnotes": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/ai",
        "internal/turns",
        "internal/jobs",
    ),
    "internal/playbooks": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/ai",
        "internal/turns",
        "internal/jobs",
    ),
    "internal/memory": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/ai",
        "internal/turns",
        "internal/jobs",
    ),
    "internal/pages": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/ai",
        "internal/turns",
        "internal/jobs",
    ),
    "internal/exports": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/ai",
        "internal/turns",
        "internal/jobs",
    ),
    "internal/ai": (
        "internal/server",
        "internal/storage",
        "internal/engine",
        "internal/agent",
        "internal/turns",
        "internal/jobs",
    ),
}


def go_imports() -> tuple[dict[str, list[str]], str | None]:
    """Return package directory -> sorted internal imports."""
    try:
        result = subprocess.run(
            [
                "go",
                "list",
                "-f",
                "{{.Dir}}|{{join .Imports \",\"}}|{{join .TestImports \",\"}}|{{join .XTestImports \",\"}}",
                "./...",
            ],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
    except OSError as exc:
        return {}, f"cannot run go list: {exc}"
    if result.returncode != 0:
        return {}, result.stderr.strip() or "go list failed"

    imports: dict[str, list[str]] = {}
    for line in result.stdout.splitlines():
        parts = line.split("|")
        if len(parts) < 2:
            continue
        directory = parts[0]
        try:
            rel = Path(directory).resolve().relative_to(ROOT.resolve()).as_posix()
        except ValueError:
            continue
        found: set[str] = set()
        for joined in parts[1:]:
            if not joined:
                continue
            for path in joined.split(","):
                if path.startswith(MODULE):
                    found.add(path[len(MODULE) :])
        imports[rel] = sorted(found)
    return imports, None


def violations(imports: dict[str, list[str]]) -> list[str]:
    found: list[str] = []
    for package, imported_list in imports.items():
        forbidden: set[str] = set()
        for rule, blocked in RULES.items():
            if package == rule or package.startswith(rule + "/"):
                forbidden.update(blocked)
        for imported in imported_list:
            if any(imported == prefix or imported.startswith(prefix + "/") for prefix in forbidden):
                found.append(f"{package} -> {imported}")
    return sorted(set(found))


def read_baseline() -> set[str]:
    if not BASELINE.exists():
        return set()
    data = json.loads(BASELINE.read_text(encoding="utf-8"))
    entries = data.get("violations", [])
    if not isinstance(entries, list) or not all(isinstance(item, str) for item in entries):
        raise ValueError("architecture_baseline.json violations must be a list of strings")
    return set(entries)


def write_baseline(entries: set[str]) -> None:
    payload = {"version": 1, "violations": sorted(entries)}
    BASELINE.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--write-baseline",
        action="store_true",
        help="record the current violations in scripts/architecture_baseline.json",
    )
    parser.add_argument(
        "--allow-growth",
        action="store_true",
        help="permit --write-baseline to add new violations after explicit review",
    )
    args = parser.parse_args()

    imports, error = go_imports()
    if error:
        print(f"FAIL: {error}")
        return 1

    current = set(violations(imports))
    if args.write_baseline:
        existing: set[str] = set()
        if BASELINE.exists():
            try:
                existing = read_baseline()
            except (OSError, ValueError, json.JSONDecodeError) as exc:
                print(f"FAIL: cannot read {BASELINE.relative_to(ROOT)}: {exc}")
                return 1
        growth = sorted(current - existing)
        if growth and not args.allow_growth:
            print("FAIL: refusing to grow the architecture baseline without --allow-growth:")
            for entry in growth:
                print(f"  {entry}")
            return 1
        write_baseline(current)
        print(f"wrote {len(current)} architecture baseline entries")
        return 0

    try:
        baseline = read_baseline()
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f"FAIL: cannot read {BASELINE.relative_to(ROOT)}: {exc}")
        return 1

    new = sorted(current - baseline)
    stale = sorted(baseline - current)
    if new or stale:
        for entry in new:
            print(f"new boundary violation: {entry}")
        for entry in stale:
            print(f"stale baseline entry (remove it): {entry}")
        if new:
            print(
                f"FAIL: {len(new)} new architecture boundary violation(s). "
                "Move the dependency out of the low-level package or justify and "
                "record it with --write-baseline in the reviewing commit."
            )
        else:
            print(
                f"FAIL: {len(stale)} stale baseline entr{'y' if len(stale) == 1 else 'ies'}. "
                "The baseline is shrink-only; regenerate it with --write-baseline."
            )
        return 1

    print(
        f"OK: {len(imports)} packages checked against {sum(len(p) for p in RULES.values())} "
        f"boundary rules; {len(baseline)} baseline violation(s)."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
