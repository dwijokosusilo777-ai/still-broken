#!/usr/bin/env python3
"""Interim automatic vote counting until the GitHub Action is installed.

The registered GitHub credential cannot create .github/workflows files
(no workflow permission), so .github/workflows/count-vote.yml is prepared
locally but not yet in the repo. Until Joko adds it (or the credential is
reconnected with workflow permission), this script runs on a schedule:
it reads open vote issues, counts each with tools/count_vote.py
(duplicate-checked per account), regenerates pages, deploys the changed
files additively, then comments on and closes each processed issue.
Once the Action is live, delete the schedule that runs this.
"""
import base64
import hashlib
import os
import subprocess
import sys

sys.path.insert(0, "/home/hatch/workspace/custom-connectors/custom.github/bin")
from gh import api  # noqa: E402

OWNER, REPO = "dwijokosusilo777-ai", "still-broken"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def snapshot():
    hashes = {}
    for dirpath, _dirs, names in os.walk(ROOT):
        if "/.git" in dirpath:
            continue
        for name in names:
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, ROOT)
            with open(full, "rb") as fh:
                hashes[rel] = hashlib.sha1(fh.read()).hexdigest()
    return hashes


def deploy(changed):
    _, ref = api("GET", f"/repos/{OWNER}/{REPO}/git/ref/heads/main")
    head = ref["object"]["sha"]
    _, commit = api("GET", f"/repos/{OWNER}/{REPO}/git/commits/{head}")
    entries = []
    for rel in changed:
        with open(os.path.join(ROOT, rel), "rb") as fh:
            data = fh.read()
        _, blob = api("POST", f"/repos/{OWNER}/{REPO}/git/blobs",
                      {"content": base64.b64encode(data).decode(), "encoding": "base64"})
        entries.append({"path": rel, "mode": "100644", "type": "blob", "sha": blob["sha"]})
    _, tree = api("POST", f"/repos/{OWNER}/{REPO}/git/trees",
                  {"base_tree": commit["tree"]["sha"], "tree": entries})
    _, new = api("POST", f"/repos/{OWNER}/{REPO}/git/commits",
                 {"message": "Count vote(s) automatically", "tree": tree["sha"], "parents": [head]})
    api("PATCH", f"/repos/{OWNER}/{REPO}/git/refs/heads/main",
        {"sha": new["sha"], "force": False})
    return new["sha"]


def main():
    _, issues = api("GET", f"/repos/{OWNER}/{REPO}/issues?state=open&per_page=100")
    votes = [i for i in issues
             if "pull_request" not in i and "stillproblem-vote:" in (i.get("body") or "")]
    votes.sort(key=lambda i: i["number"])
    if not votes:
        print("no open vote issues")
        return 0
    before = snapshot()
    results = []
    for issue in votes:
        env = dict(os.environ,
                   VOTE_TITLE=issue.get("title") or "",
                   VOTE_BODY=issue.get("body") or "",
                   VOTE_AUTHOR=(issue.get("user") or {}).get("login") or "",
                   VOTE_ISSUE=str(issue["number"]))
        out = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "count_vote.py")],
                             env=env, capture_output=True, text=True, check=True).stdout.strip()
        status, _, message = out.partition(": ")
        results.append((issue["number"], status, message))
        print(issue["number"], out)
    if any(s in ("counted", "changed") for _n, s, _m in results):
        subprocess.run([sys.executable, os.path.join(ROOT, "tools", "generate_seo_pages.py")],
                       capture_output=True, text=True, check=True)
        after = snapshot()
        changed = sorted(r for r in after if before.get(r) != after[r])
        if changed:
            print("deploy", len(changed), "files", deploy(changed))
    for number, _status, message in results:
        api("POST", f"/repos/{OWNER}/{REPO}/issues/{number}/comments", {"body": message})
        api("PATCH", f"/repos/{OWNER}/{REPO}/issues/{number}", {"state": "closed"})
        print("closed", number)
    return 0


if __name__ == "__main__":
    sys.exit(main())
