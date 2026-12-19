"""Audit CLI reads, build each new lesson, and prepare anonymous judging packets."""
import concurrent.futures
import difflib
import json
from pathlib import Path
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
from study import FLAGS, HERE, TASK, git

ROOT = HERE.parents[1]
study = Path(sys.argv[2]).resolve()
BUILD = study / "packets"
key = json.loads((study/"key.json").read_text())
questions = ["warning precedes response", "matched camera, visible parcel and separated readable silhouettes",
             "gaze redirects before the checked hand", "revised hesitation and recovery read across neighboring frames"]


def build(r):
    token = r["id"]
    work = study/token
    if not (study/(token+".answer")).exists():
        raise ValueError("No answer for "+token)
    events = [json.loads(x) for x in (study/(token+".events")).read_text().splitlines()]
    assert events[-1]["type"] == "turn.completed"
    files = set(git(work,"ls-files").decode().splitlines())
    opened = []
    for event in events:
        item = event.get("item",{})
        if event["type"] != "item.completed" or item.get("type") in ["error","reasoning","agent_message"]:
            continue
        assert item["type"] == "command_execution", item["type"]
        cmd = shlex.split(item["command"])
        assert len(cmd) == 3 and cmd[:2] in (["/bin/zsh","-lc"],["/bin/zsh","-c"]), cmd
        words = shlex.split(cmd[2])
        assert words[0] == "cat" and set(words[1:]) <= files, words
        assert item["exit_code"] == 0, words
        opened.extend(words[1:])
    assert not git(work,"status","--porcelain")
    assert git(work,"rev-parse","HEAD").decode().strip() == r["commit"]
    source = (study/(token+".answer")).read_text().strip()
    source = re.sub(r"^\x60{3}(?:typescript|ts)?\s*\n(.*)\n\x60{3}$", r"\1", source, flags=re.S)
    dest = BUILD/token
    dest.mkdir()
    (dest/"exposure.json").write_text(json.dumps({"opened":opened,
        "injected_root":"AGENTS.md" in files,"injected_skill_descriptor":str("skills/asdtoon-animator/SKILL.md") in files,
        "usage":events[-1].get("usage")},indent=2))
    lesson = dest/"lesson"
    shutil.copytree(work/"skills/asdtoon-animator/examples",lesson)
    (lesson/"reaction.ts").write_text(source+"\n")
    # Use a private SDK package built from the same source and the frozen checkout compiler.
    modules=lesson/"node_modules"
    modules.mkdir()
    sdk=modules/"asdtoon"
    sdk.mkdir()
    shutil.copytree(study/"build-sdk"/"dist",sdk/"dist")
    shutil.copyfile(work/"package.json",sdk/"package.json")
    for dep in ["@resvg","@types"]:
        (modules/dep).symlink_to(ROOT/"node_modules"/dep,target_is_directory=True)
    shutil.copyfile(HERE/"probes.mjs",lesson/"probes.mjs")
    diff = list(difflib.unified_diff([], (source+"\n").splitlines(True), "/dev/null","reaction.ts"))
    (dest/"solution.diff").write_text("".join(diff))
    result=subprocess.run([ROOT/"node_modules/.bin/tsc","-p","tsconfig.json"],cwd=lesson,
                          capture_output=True,text=True,timeout=90)
    (dest/"build.log").write_text(result.stdout+result.stderr)
    # tsc emits runnable JS even for type errors; grade any independently runnable probe.
    probe=subprocess.run(["node","probes.mjs","dist/reaction.js"],cwd=lesson,
                         capture_output=True,text=True,timeout=120)
    (dest/"probe.log").write_text(probe.stdout+probe.stderr)
    results=json.loads((lesson/"probes.json").read_text()) if (lesson/"probes.json").exists() else {}
    if result.returncode:
        results["contract"]="strict build failed"
    (dest/"scores.json").write_text(json.dumps(results,indent=2))
    if (lesson/"sheet.png").exists(): shutil.copyfile(lesson/"sheet.png",dest/"sheet.png")
    print(token,result.returncode,probe.returncode,flush=True)


def judge(r):
    dest=BUILD/r["id"]
    # Use an empty fresh directory, not the worker checkout. No packet contains a condition key.
    with tempfile.TemporaryDirectory(prefix="packet-") as neutral:
        tmp=Path(neutral)
        args=["codex","exec",*FLAGS,"--skip-git-repo-check","-C",neutral,"-m","gpt-6.2-sol"]
        if (dest/"sheet.png").exists():
            shutil.copyfile(dest/"sheet.png",tmp/"frames.png")
            args.extend(["-i",str(tmp/"frames.png")])
        prompt=("Independently grade this implementation. Do not call tools. Return only a JSON object "
                "with 'points' as four 0/1 integers in rubric order and 'observations' as four short "
                "concrete reasons. Missing visual evidence earns zero. The top row is the original; "
                "bottom is revised. Columns relative to cue in seconds: -0.25, 0, .125, .25, .375, .5, "
                ".625, .875, 1, 1.25. Task: "+TASK+"\nRubric (one point each): "+json.dumps(questions)+
                "\n"+(dest/"solution.diff").read_text())
        (dest/"judge.prompt").write_text(prompt)
        with (dest/"judge.events").open("x") as out, (dest/"judge.stderr").open("x") as err:
            result=subprocess.run(args+["-o",str(tmp/"score"),"-"],input=prompt,text=True,stdout=out,
                                  stderr=err,timeout=600)
        result.check_returncode()
        shutil.copyfile(tmp/"score",dest/"judge.json")
        print(r["id"],"judged",flush=True)


def build_sdk():
    # All three conditions have identical non-Markdown content. Compile that
    # revision, even if the checkout running the grader has since moved on.
    dest = study / "build-sdk"
    snapshot = study / key[0]["id"]
    if not dest.exists():
        dest.mkdir()
        shutil.copytree(snapshot / "src", dest / "src")
        for name in ["tsconfig.json", "package.json"]:
            shutil.copyfile(snapshot / name, dest / name)
        (dest / "node_modules").symlink_to(ROOT / "node_modules", target_is_directory=True)
    subprocess.run([ROOT / "node_modules/.bin/tsc", "-p", dest / "tsconfig.json"], check=True)


if __name__ == "__main__":
    if sys.argv[1] == "build":
        build_sdk()
    fn={"build":build,"judge":judge}[sys.argv[1]]
    BUILD.mkdir(parents=True,exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        pending = [r for r in key if not (BUILD/r["id"]/("scores.json" if fn == build else "judge.json")).exists()]
        list(pool.map(fn,pending))
