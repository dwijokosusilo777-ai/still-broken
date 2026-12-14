#!/usr/bin/env python3
"""Count one public vote filed as a GitHub issue, automatically.

The site's "Make my vote count" link opens a short prefilled issue whose
body carries one machine line:

    stillproblem-vote: p37 agree

This script (run by .github/workflows/count-vote.yml on issue open)
adds that vote to the public count in data/problems.json right away —
no manual moderation. Duplicate check: data/votes.json remembers each
GitHub account's current choice per problem, so the same account voting
again does not double-count, and voting the other way moves the vote.

Env in: VOTE_TITLE, VOTE_BODY, VOTE_AUTHOR, VOTE_ISSUE (number).
Env out (GITHUB_OUTPUT): status = counted|changed|duplicate|invalid,
message = one short line to comment on the issue.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROBLEMS = os.path.join(ROOT, "data", "problems.json")
REGISTRY = os.path.join(ROOT, "data", "votes.json")
MARKER = re.compile(r"stillproblem-vote:\s*(p\d+)\s+(agree|disagree)\b")


def emit(status, message):
    print(f"{status}: {message}")
    out = os.environ.get("GITHUB_OUTPUT")
    if out:
        with open(out, "a", encoding="utf-8") as fh:
            fh.write(f"status={status}\nmessage={message}\n")
    return 0


def main():
    title = os.environ.get("VOTE_TITLE", "")
    body = os.environ.get("VOTE_BODY", "") or ""
    author = (os.environ.get("VOTE_AUTHOR", "") or "").strip().lower()
    issue = os.environ.get("VOTE_ISSUE", "")
    match = MARKER.search(body) or MARKER.search(title)
    if not match or not author:
        return emit("invalid", "This vote could not be read, so it was not counted. "
                               "Please vote again from stillproblem.my.id.")
    pid, choice = match.group(1), match.group(2)

    with open(PROBLEMS, encoding="utf-8") as fh:
        data = json.load(fh)
    problems = data["problems"] if isinstance(data, dict) else data
    problem = next((p for p in problems if p.get("id") == pid), None)
    if problem is None:
        return emit("invalid", "That problem is not on the board, so this vote was not counted.")

    registry = {"votes": {}}
    if os.path.exists(REGISTRY):
        with open(REGISTRY, encoding="utf-8") as fh:
            registry = json.load(fh)
    votes = registry.setdefault("votes", {}).setdefault(pid, {})
    previous = (votes.get(author) or {}).get("choice")

    agree = int(problem.get("votes_agree") or problem.get("votes") or 0)
    disagree = int(problem.get("votes_disagree") or 0)
    if previous == choice:
        return emit("duplicate", "Already counted — one vote per person per problem, "
                                 "so this one did not change the count.")
    if previous == "agree":
        agree = max(0, agree - 1)
    elif previous == "disagree":
        disagree = max(0, disagree - 1)
    if choice == "agree":
        agree += 1
    else:
        disagree += 1
    problem["votes_agree"] = agree
    problem["votes_disagree"] = disagree
    problem["votes"] = agree  # legacy mirror
    votes[author] = {"choice": choice, "issue": int(issue) if str(issue).isdigit() else issue}

    with open(PROBLEMS, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    with open(REGISTRY, "w", encoding="utf-8") as fh:
        json.dump(registry, fh, ensure_ascii=False, indent=1, sort_keys=True)
        fh.write("\n")
    total = agree + disagree
    pct = round(agree / total * 100) if total else 0
    verb = "Vote moved and counted" if previous else "Counted"
    return emit("changed" if previous else "counted",
                f"{verb}. {problem.get('title', pid)} now stands at "
                f"{pct}% agree ({agree} agree · {disagree} disagree · {total} "
                f"voter{'s' if total != 1 else ''}) on stillproblem.my.id.")


if __name__ == "__main__":
    sys.exit(main())
