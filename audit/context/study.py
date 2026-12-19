"""Prepare neutral text-only variants and capture independent read-only CLI sessions."""
import argparse
import concurrent.futures
import hashlib
import io
import json
from pathlib import Path
import secrets
import subprocess
import tarfile
import uuid

HERE = Path(__file__).resolve().parent
BASE = "2630ed48cf8813dbe49b6ef7f292d4b1c183e0d5"
SKILL = Path("skills/asdtoon-animator/SKILL.md")
TASK = (HERE / "protocol.md").read_text().split("Task: ", 1)[1].split("\n\n", 1)[0]
FLAGS = ["--ignore-user-config", "--ignore-rules", "--disable", "apps", "--disable",
         "plugins", "--enable", "skip_host_skill_discovery", "--ephemeral", "--sandbox",
         "read-only", "-c", "project_doc_max_bytes=0", "-c", 'model_reasoning_effort="medium"',
         "--json"]


def git(repo, *args):
    return subprocess.check_output(["git", "-C", repo, *args])


def prepare(study):
    study.mkdir(parents=True, exist_ok=True)
    archive = git(HERE.parents[1], "archive", BASE)
    arms = list("ABC" * 3)
    secrets.SystemRandom().shuffle(arms)
    records = []
    for arm in arms:
        token = uuid.uuid4().hex[:12]
        repo = study / token
        repo.mkdir()
        with tarfile.open(fileobj=io.BytesIO(archive)) as stream:
            stream.extractall(repo, filter="data")
        entry = (repo / SKILL).read_text()
        if arm != "A":
            for path in repo.rglob("*.md"):
                path.unlink()
            if arm == "B":
                (repo / SKILL).write_text("---\n" + entry.split("---\n", 2)[1] + "---\n\n" + (HERE / "domain.txt").read_text())
        git(repo, "init", "-q", "-b", "work")
        git(repo, "add", ".")
        git(repo, "-c", "user.name=Study", "-c", "user.email=study@localhost",
            "-c", "commit.gpgsign=false", "commit", "-qm", "Snapshot")
        assert not git(repo, "status", "--porcelain")
        nontext = b"\n".join(line for line in git(repo, "ls-tree", "-r", "HEAD").splitlines()
                             if not line.endswith(b".md"))
        records.append(dict(id=token, arm=arm, commit=git(repo,"rev-parse","HEAD").decode().strip(),
                            identical_tree=hashlib.sha256(nontext).hexdigest()))
        extra = (repo / "AGENTS.md").read_text() if (repo / "AGENTS.md").exists() else ""
        if (repo / SKILL).exists():
            extra += "\nAvailable skill at " + str(SKILL) + "\n" + entry.split("---\n")[1]
        prompt = ("Work in this read-only snapshot. You may read tracked text using only cat followed "
                  "by one or more literal relative file names. No other commands, connectors, history, "
                  "external reads or delegation. The harness will save your answer as "
                  "skills/asdtoon-animator/examples/reaction.ts and compile and render it separately. "
                  "Respond with just the complete TypeScript source.\n\n"
                  + TASK + "\n\nProject context:\n" + extra + "\nTracked files:\n"
                  + git(repo, "ls-files").decode())
        (study / (token + ".prompt")).write_text(prompt)
    assert len({r["identical_tree"] for r in records}) == 1
    (study / "key.json").write_text(json.dumps(records, indent=2) + "\n")


def worker(study, rec):
    token = rec["id"]
    cmd = ["codex", "exec", *FLAGS, "-C", str(study/token), "-m", "gpt-6.1-sol",
           "-o", str(study/(token+".answer")), "-"]
    with (study/(token+".events")).open("x") as out, (study/(token+".stderr")).open("x") as err:
        p = subprocess.run(cmd, input=(study/(token+".prompt")).read_bytes(), stdout=out,
                           stderr=err, timeout=900)
    print(token, p.returncode, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["prepare", "workers"])
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    if args.action == "prepare":
        prepare(args.directory)
    else:
        with concurrent.futures.ThreadPoolExecutor(3) as pool:
            list(pool.map(lambda r: worker(args.directory, r),
                          json.loads((args.directory/"key.json").read_text())))
