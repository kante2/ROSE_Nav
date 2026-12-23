"""Update the live dataset summary independently of the paper’s Table 1."""

import csv
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "rose-nav-data" / "data"


def rows(name):
    with (DATA / name).open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def totals():
    questions = rows("questions.csv")
    trials = rows("trials.csv")
    report = json.loads((DATA / "evaluation.json").read_text(encoding="utf-8"))
    ids = {q["question_id"] for q in questions}
    counts = Counter(t["question_id"] for t in trials)
    matched = Counter(t["question_id"] for t in trials if t["common"] == "True")
    policies = {t["policy"] for t in trials}
    homes = {q["scene"] for q in questions}
    if not ids or "" in ids or len(ids) != len(questions) or ids != set(counts):
        raise ValueError("Question IDs are empty, duplicated or inconsistent across CSV files")
    for q in questions:
        key = q["question_id"]
        if (int(q["trials"]), int(q["common_trials"])) != (counts[key], matched[key]):
            raise ValueError(f"Trial totals disagree for {key}")
    trial_ids = {t["id"]: t["common"] for t in trials}
    report_ids = {r["id"]: str(r["common"]) for r in report["runs"]}
    if (policies != set(report["policies"]) or trial_ids != report_ids
            or len(trial_ids) != len(trials) or len(report_ids) != len(report["runs"])):
        raise ValueError("The interactive report and trial CSV describe different releases")
    return len(ids), len(trials), sum(matched.values()), len(policies), len(homes)


def replace(path, summary):
    start, end = "<!-- dataset:start -->", "<!-- dataset:end -->"
    text = path.read_text(encoding="utf-8")
    if text.count(start) != 1 or text.count(end) != 1 or text.index(start) >= text.index(end):
        raise ValueError(f"Invalid dataset markers in {path}")
    new = text.split(start)[0] + start + summary + end + text.split(end)[1]
    if text != new:
        path.write_text(new, encoding="utf-8")


if __name__ == "__main__":
    queries, trials, matched, policies, homes = totals()
    scope = f"{policies} policies on {queries:,} queries across {homes} simulated homes"
    print(f"{scope}, {trials:,} scored trials, {matched:,} matched trials")
    if trials == matched:
        coverage = f"All {trials:,} scored trials have matching queries and seeds across all {policies} policies."
    else:
        coverage = f"Of {trials:,} scored trials, {matched:,} share a query and seed across all {policies} policies."
    replace(ROOT / "index.html",
            f"The current release covers {scope}. {coverage} Compare the results "
            "or replay the same instruction with different policies.")
    replace(ROOT / "README.md",
            "\n\nThe [interactive dataset](https://kante2.github.io/ROSE_Nav/rose-nav-data/) "
            f"covers {scope}. {coverage}\n\n")
