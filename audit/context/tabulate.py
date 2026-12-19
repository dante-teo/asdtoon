"""Join the condition key to completed, independently graded packets."""
import argparse
import csv
import json
from pathlib import Path
import statistics
import zipfile

from study import BASE, HERE, SKILL, git


def save_table(path, columns, rows):
    with path.open("w", newline="") as f:
        writer = csv.DictWriter(f, columns, delimiter="\t", lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def summarize(study, packets, output):
    key = json.loads((study / "key.json").read_text())
    assert sorted(r["arm"] for r in key) == sorted("ABC" * 3)
    output.mkdir(parents=True, exist_ok=True)
    tree = git(HERE.parents[1], "ls-tree", "-rl", BASE).decode().splitlines()
    originals = {}
    for row in tree:
        metadata, name = row.split("\t", 1)
        originals[name] = int(metadata.split()[-1])
    scores = []
    exposures = {}
    with zipfile.ZipFile(output / "evidence.zip", "w", zipfile.ZIP_DEFLATED) as archive:
        archive.write(study / "key.json", "unblind.json")
        for r in key:
            token = r["id"]
            d = packets / token
            prompt = (study / (token + ".prompt")).read_text()
            exposure = json.loads((d / "exposure.json").read_text())
            events = [json.loads(s) for s in (study / (token + ".events")).read_text().splitlines()]
            judge_events = [json.loads(s) for s in (d / "judge.events").read_text().splitlines()]
            assert judge_events[-1]["type"] == "turn.completed"
            assert all(e.get("item", {}).get("type") in (None, "error", "agent_message", "reasoning")
                       for e in judge_events)
            packet = (d / "judge.prompt").read_text()
            assert not any(needle in packet for needle in (token, BASE, r["commit"], str(study), str(d)))
            calls = [e["item"] for e in events if e["type"] == "item.completed" and
                     e["item"]["type"] == "command_execution"]
            received = "\n".join(c["aggregated_output"] for c in calls)
            # Check positive exposure as well as file availability; commands may truncate long outputs.
            opened = set(exposure["opened"])
            # Absence of a marker is valid if a worker didn't choose the file.
            # Reject cross-condition content even when a command reports a plausible path.
            markers = [
                ("Name the emotion,", "A", str(SKILL)),
                ("# Start with one sampled pose", "A", str(SKILL.parent / "references/runtime.md")),
                ("Name the change the audience", "B", str(SKILL)),
            ]
            for marker, arm, path in markers:
                if marker in received:
                    assert arm == r["arm"] and path in opened
            assert ("Give each fixture its own resources" in prompt) == (r["arm"] == "A")
            assert ("Available skill at " in prompt) == (r["arm"] != "C")
            probes = json.loads((d / "scores.json").read_text())
            grade = json.loads((d / "judge.json").read_text())
            points = grade["points"]
            assert len(points) == 4 and all(type(v) is int and v in (0, 1) for v in points)
            passed = sum(v is True for v in probes.values())
            usage = exposure["usage"]
            scores.append(dict(condition=r["arm"], packet=token, probes=passed, visual=sum(points),
                               total=passed+sum(points), input_tokens=usage["input_tokens"],
                               cached_input_tokens=usage["cached_input_tokens"], read_commands=len(calls)))
            exposures[token] = set(exposure["opened"])
            archive.writestr(f"{token}/worker.prompt", prompt)
            # Archive public command events, outputs and submission. Exclude internal model state.
            archive.writestr(f"{token}/reads.jsonl", "".join(json.dumps(c)+"\n" for c in calls))
            for name in ["solution.diff", "sheet.png", "build.log", "probe.log", "scores.json",
                         "exposure.json", "judge.prompt", "judge.json"]:
                path = d / name
                if path.exists():
                    archive.write(path, f"{token}/{name}")
            archive.writestr(f"{token}/judge-transcript.json", json.dumps(
                [e for e in judge_events if e.get("item",{}).get("type") != "reasoning"]))
        archive.write(HERE / "protocol.md", "protocol.md")
    scores.sort(key=lambda row: (row["condition"], row["packet"]))
    save_table(output/"scorecard.tsv", list(scores[0]), scores)
    inventory = []
    for name, before in originals.items():
        path = HERE.parents[1] / name
        after = path.stat().st_size if path.is_file() else 0
        if name == "AGENTS.md" or name == "docs/agents.md":
            role = "agent instructions"
        elif name == str(SKILL):
            role = "installable skill descriptor and instructions"
        elif name.startswith("skills/"):
            role = "skill prose" if name.endswith(".md") else "skill asset, lesson or configuration"
        elif name.startswith(".github/workflows/"):
            role = "executable CI rule"
        elif name.endswith(".md"):
            role = "Markdown"
        elif name.startswith("docs/"):
            role = "executable doc, fixture, data or artwork"
        else:
            role = "other tracked file"
        counts = {arm:sum(name in exposures[r["id"]] for r in key if r["arm"] == arm) for arm in "ABC"}
        injected = {"AGENTS.md":"A: full body", str(SKILL):"A/B: name and description"}.get(name, "")
        inventory.append(dict(path=name, role=role, baseline_bytes=before, final_bytes=after,
                              disposition=("removed" if not path.is_file() else
                                           "retained" if git(HERE.parents[1],"show",BASE+":"+name)==path.read_bytes()
                                           else "edited"), injected=injected, **counts))
    save_table(output/"inventory.tsv", list(inventory[0]), inventory)
    for arm in "ABC":
        rows = [r for r in scores if r["condition"] == arm]
        print(arm, {col:statistics.median(r[col] for r in rows) for col in ["total", "probes", "input_tokens"]})


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    for arg in ["study", "packets", "output"]:
        parser.add_argument(arg, type=Path)
    options = parser.parse_args()
    summarize(options.study, options.packets, options.output)
