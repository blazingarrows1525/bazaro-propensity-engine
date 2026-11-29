"""CI runs the same Docker checks as the official verification (Loop 7, the brief's LOOP 8: "All official
running and verification must use Docker").

Read from .github/workflows/ci.yml as text: the tools image has no YAML parser, and this guard adds no
dependency. Every shell command of every `run:` step counts, with multi-line blocks split into commands
and backslash continuations joined.
"""
import re
import shlex
from pathlib import Path

CI = Path(__file__).resolve().parents[1] / ".github" / "workflows" / "ci.yml"
IMAGE_OF = {
    "api": "bazaro-api", "dashboard": "bazaro-dashboard", "pipeline": "bazaro-pipeline", "web": "bazaro-web",
    "web-public": "bazaro-web-public", "web-tests": "bazaro-web-test", "web-e2e": "bazaro-web-e2e",
}


def _commands() -> list[str]:
    lines = CI.read_text(encoding="utf-8").splitlines()
    out: list[str] = []
    i = 0
    while i < len(lines):
        m = re.match(r"^(\s*)(?:- )?run:\s*(.*)$", lines[i])
        i += 1
        if not m:
            continue
        indent, rest = len(m.group(1)), m.group(2).strip()
        block = [rest]
        if rest in ("|", ">", "|-", ">-", ""):
            block = []
            while i < len(lines) and (not lines[i].strip() or len(lines[i]) - len(lines[i].lstrip()) > indent):
                block.append(lines[i].strip())
                i += 1
        pending = ""
        for b in block:
            if not b or b.startswith("#"):
                continue
            if b.endswith("\\"):
                pending += b[:-1] + " "
                continue
            out.append((pending + b).strip())
            pending = ""
        if pending.strip():
            out.append(pending.strip())
    return out


def _built(commands: list[str]) -> set[str]:
    built: set[str] = set()
    for c in commands:
        t = shlex.split(c)
        if t[:2] != ["docker", "compose"]:
            continue
        if "build" in t:
            after = t[t.index("build") + 1 :]
        elif "up" in t and "--build" in t:
            after = t[t.index("up") + 1 :]
        else:
            continue
        built |= {x for x in after if not x.startswith("-")} & set(IMAGE_OF)
    return built


def test_ci_runs_suites_through_docker():
    commands = _commands()
    assert commands, "no run steps found in ci.yml"
    native = [c for c in commands if re.search(r"(^|[\s;&|(])(npm|npx|pytest|pip|pip3)\b", c) and not c.startswith("docker compose ")]
    assert native == [], "every suite runs inside the same Docker images as scripts/docker/verify.sh"
    text = CI.read_text(encoding="utf-8")
    assert "actions/setup-node" not in text and "actions/setup-python" not in text, "no native toolchain in CI"


def test_ci_builds_every_image():
    commands = _commands()
    assert sorted(set(IMAGE_OF) - _built(commands)) == [], "CI builds every image"
    audited: set[str] = set()
    for c in commands:
        if "scripts/docker/audit_images.sh" in c:
            audited |= {x.split(":")[0] for x in shlex.split(c) if x.startswith("bazaro-")}
    assert sorted(set(IMAGE_OF.values()) - audited) == [], "every image CI builds is audited"
