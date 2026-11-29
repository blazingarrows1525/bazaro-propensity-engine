"""No Docker image is built with household-level rows (Loop 7, the brief's LOOP 8: "Do not bake licensed
data, models or secrets into an image").

The committed 50-row Target A sample has real household keys, and the synthetic Target B sample is keyed
by real household keys. Neither may enter the root build context. The dashboard reads the Target A sample
through a read-only bind mount at run time, the way the API receives its model bundles. Checked against
the files themselves (the tools image has no YAML parser, and this guard adds no dependency); the image
audit, scripts/docker/audit_images.sh, checks the built images.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SAMPLE = "reports/features/target_a_features_sample.csv"


def _rules(path: Path) -> list[str]:
    return [ln.strip() for ln in path.read_text(encoding="utf-8").splitlines() if ln.strip() and not ln.strip().startswith("#")]


def _service_block(name: str) -> list[str]:
    """The lines of one top-level service in docker-compose.yml, up to the next service."""
    text = (ROOT / "docker-compose.yml").read_text(encoding="utf-8")
    m = re.search(rf"^  {re.escape(name)}:[ \t]*\n(.*?)(?=^  [A-Za-z0-9_-]+:|^\S|\Z)", text, re.M | re.S)
    assert m, f"no {name!r} service in docker-compose.yml"
    return [ln.strip().lstrip("- ").strip() for ln in m.group(1).splitlines() if ln.strip() and not ln.strip().startswith("#")]


def test_no_csv_can_enter_the_root_build_context():
    rules = _rules(ROOT / ".dockerignore")
    assert "**/*.csv" in rules, ".dockerignore must exclude every CSV from the root build context"
    # the last matching rule wins, so a "!" rule after the exclusion could bring a CSV back
    later = rules[len(rules) - 1 - rules[::-1].index("**/*.csv") + 1 :]
    assert [r for r in later if r.startswith("!")] == []


def test_no_dockerfile_copies_a_household_level_file():
    offending = []
    for dockerfile in sorted(ROOT.glob("Dockerfile*")):
        for n, raw in enumerate(dockerfile.read_text(encoding="utf-8").splitlines(), 1):
            line = raw.strip()
            if not re.match(r"(?i)(COPY|ADD)\s", line):
                continue
            args = [t for t in line.split()[1:] if not t.startswith("--")]
            for src in args[:-1]:  # the last argument is the destination
                # the samples are named *_sample*.csv and *_SYNTHETIC.csv; whole report folders would carry them
                if re.search(r"_sample|SYNTHETIC", Path(src).name) or src.rstrip("/") in {"reports", "reports/features", "reports/synthetic"}:
                    offending.append(f"{dockerfile.name}:{n}: {line}")
    assert offending == []


def test_documented_script_commands_run_through_bash():
    """A bare `scripts/…/x.sh` command fails with "Permission denied" on a checkout without the
    executable bit and does not run in PowerShell at all, so the documented commands say `bash …`."""
    bare = []
    for doc in ("README.md", "docs/frontend/DEPLOYMENT_RUNBOOK.md", "docs/frontend/audit/RESILIENCE_TEST_REPORT.md"):
        fenced = False
        for n, line in enumerate((ROOT / doc).read_text(encoding="utf-8").splitlines(), 1):
            if line.strip().startswith("```"):
                fenced = not fenced
            elif fenced and re.match(r"\s*(\./)?scripts/\S+\.sh\b", line):
                bare.append(f"{doc}:{n}: {line.strip()}")
    assert bare == []


def test_dashboard_gets_the_target_a_sample_read_only():
    block = _service_block("dashboard")
    want = [
        "type: bind",
        f"source: ./{SAMPLE}",
        f"target: /app/{SAMPLE}",
        "read_only: true",
        "create_host_path: false",  # a Linux engine refuses a missing file; on Docker Desktop the preflight does
    ]
    assert [w for w in want if w not in block] == []
    assert [ln for ln in block if ln.startswith("source:") and ln != f"source: ./{SAMPLE}"] == [], "only the sample is bound"


def test_the_household_keyed_samples_are_git_ignored():
    """The two 50-row samples hold real household keys, so they stay local (owner's decision, 2026-11-29)."""
    ignored = _rules(ROOT / ".gitignore")
    for path in (SAMPLE, "reports/synthetic/target_b_membership_sample_SYNTHETIC.csv"):
        assert path in ignored, f"{path} must be listed in .gitignore"
