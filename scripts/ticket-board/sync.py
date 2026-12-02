#!/usr/bin/env python3
"""Mirror AeroBeat Beads into GitHub issues and the org "AeroBeat" project board.

Beads are the source of truth. This script only reads Beads, except that it sets
`external_ref` (gh-<repo>#<n>) on Beads whose local checkout DB is writable and
has no external_ref yet. It never deletes Beads or issues.

Idempotent: issues are found by the `<!-- bead:<id> -->` marker in their body
(label `bead`), and only changed titles/bodies/states/fields are written.

Usage:
  sync.py setup               create/repair the org project, columns and fields
  sync.py sync [--dry-run] [--no-project] [--repo NAME ...]

Board columns (Status):
  Backlog            open Bead with blockers, or blocked/deferred
  Ready              open Bead with no open blockers (bd ready)
  In progress        in_progress Bead
  In review/QA       Bead labelled review/qa, or closed but not yet in a release
  Release candidate  listed in releases.json "candidates"
  Done               listed in releases.json "released" (shipped in a live
                     release that passed its E2E); the issue is closed
"""
import argparse, hashlib, json, os, re, subprocess, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
CFG = json.loads((HERE / "config.json").read_text())
ORG = CFG["org"]
PROJECTS_ROOT = Path(os.environ.get("AEROBEAT_PROJECTS", "/home/derrick/.dsh/projects/aerobeat"))
CLONES = Path(os.environ.get("TICKET_BOARD_CLONES", PROJECTS_ROOT / ".ticket-board/clones"))
STATUS_COLUMNS = ["Backlog", "Ready", "In progress", "In review/QA", "Release candidate", "Done"]
DRY = False
CREATES = 0  # GitHub allows ~500 content creations/hour; cap per run


def log(*a):
    print(*a, flush=True)


def run(cmd, cwd=None, check=True, inp=None):
    p = subprocess.run(cmd, cwd=cwd, input=inp, capture_output=True, text=True)
    if check and p.returncode != 0:
        raise RuntimeError(f"{' '.join(map(str, cmd))} -> {p.returncode}: {p.stderr.strip()[:500]}")
    return p


def gh_api(path, method="GET", body=None, retries=4):
    cmd = ["gh", "api", "-X", method, path]
    if body is not None:
        cmd += ["--input", "-"]
    for attempt in range(retries):
        p = run(cmd, check=False, inp=json.dumps(body) if body is not None else None)
        if p.returncode == 0:
            return json.loads(p.stdout) if p.stdout.strip() else None
        if "rate limit" in p.stderr.lower() or "secondary" in p.stderr.lower():
            time.sleep(60 * (attempt + 1))
            continue
        raise RuntimeError(f"gh api {method} {path}: {p.stderr.strip()[:500]}")
    raise RuntimeError(f"gh api {method} {path}: rate limited")


def graphql(query, **vars):
    cmd = ["gh", "api", "graphql", "-f", f"query={query}"]
    for k, v in vars.items():
        cmd += ["-F" if isinstance(v, int) else "-f", f"{k}={v}"]
    for attempt in range(4):
        p = run(cmd, check=False)
        if p.returncode == 0:
            out = json.loads(p.stdout)
            if out.get("errors"):
                raise RuntimeError(json.dumps(out["errors"])[:800])
            return out["data"]
        if "rate limit" in p.stderr.lower():
            time.sleep(60 * (attempt + 1))
            continue
        raise RuntimeError(f"graphql: {p.stderr.strip()[:800]}")
    raise RuntimeError("graphql: rate limited")


# ---------------------------------------------------------------- Beads input

def bd_json(args, cwd):
    p = run(["bd", *args, "--json"], cwd=cwd, check=False)
    if p.returncode != 0 or not p.stdout.strip().startswith("["):
        return None
    return json.loads(p.stdout)


def bead_source(repo):
    """Return (dir, writable) for the repo's Beads, preferring the local checkout."""
    local = PROJECTS_ROOT / repo
    if (local / ".beads").is_dir() and bd_json(["list", "--limit", "1"], local) is not None:
        return local, True
    clone = CLONES / repo
    if (clone / ".beads").is_dir():
        run(["bd", "dolt", "pull"], cwd=clone, check=False)
        if bd_json(["list", "--limit", "1"], clone) is not None:
            return clone, False
    return None, False


def load_beads(repo):
    src, writable = bead_source(repo)
    if not src:
        return None, None, False
    beads = bd_json(["list", "--all", "--limit", "0"], src) or []
    ready = {b["id"] for b in (bd_json(["ready", "--limit", "0"], src) or [])}
    return beads, ready, writable and src


# ------------------------------------------------------------- mapping rules

SECRET_PATTERNS = [
    (re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----", re.S), "[redacted key]"),
    (re.compile(r"\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{30,})"), "[redacted token]"),
    (re.compile(r"(?i)\b(password|passwd|secret|token|api[_-]?key|authorization|bearer)\b(\s*[:=]\s*|\s+)([^\s`'\"]{6,})"), r"\1\2[redacted]"),
    (re.compile(r"(?i)\b[\w.-]+\.ts\.net\b"), "[tailnet host]"),
    (re.compile(r"\b100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b"), "[tailnet ip]"),
    (re.compile(r"\b[\w.+-]+@[A-Za-z][\w-]*(\.[\w-]+)*\.[A-Za-z]{2,}\b"), "[email]"),
    (re.compile(r"/home/[\w.-]+/"), "~/"),
]


def scrub(text):
    for pat, rep in SECRET_PATTERNS:
        text = pat.sub(rep, text)
    return text


def area_for(bead, repo, by_id):
    text = f"{bead.get('title','')} {bead.get('description','')[:400]}".lower()
    labels = set(bead.get("labels") or [])
    for lab in labels:
        if lab.startswith("area:"):
            return lab[5:]
    for rule in CFG["area_rules"]:
        if re.search(rule["match"], text, re.I):
            return rule["area"]
    if repo in CFG["repo_areas"]:
        return CFG["repo_areas"][repo]
    if any(repo.startswith(p) for p in CFG["godot_repo_prefixes"]):
        return "engine (Godot)"
    parent = by_id.get(bead.get("parent") or "")
    if parent and parent is not bead:
        return area_for(parent, repo, {})
    return None


def owner_lead(bead, area):
    for lab in bead.get("labels") or []:
        if lab.startswith("lead:"):
            return lab[5:]
    return CFG["area_leads"].get(area or "", "")


def release_of(bid, releases):
    for ver, ids in releases.get("released", {}).items():
        if bid in ids:
            return "Done", ver
    for ver, ids in releases.get("candidates", {}).items():
        if bid in ids:
            return "Release candidate", ver
    return None, None


NOT_PLANNED = re.compile(r"(?i)\b(duplicate|superseded|won'?t ?(fix|do)|not planned|obsolete|stale|invalid|abandon|retired?|no longer)\b")


def column_for(bead, ready, releases):
    col, ver = release_of(bead["id"], releases)
    if col:
        return col, ver
    labels = {l.lower() for l in bead.get("labels") or []}
    st = bead["status"]
    if st == "closed":
        return "In review/QA", ""
    if labels & {"review", "qa", "in-review"}:
        return "In review/QA", ""
    if st == "in_progress":
        return "In progress", ""
    if st == "open" and bead["id"] in ready:
        return "Ready", ""
    return "Backlog", ""


def should_mirror(bead, releases):
    if bead.get("issue_type") in CFG.get("skip_types", []):
        return False
    if bead["status"] != "closed":
        return True
    if release_of(bead["id"], releases)[0]:
        return True
    return (bead.get("closed_at") or "") >= CFG["mirror_closed_since"]


def issue_payload(bead, repo, col, ver):
    bid = bead["id"]
    btype = "bug" if bead.get("issue_type") == "bug" else "feature"
    desc = scrub((bead.get("description") or "").strip())
    if len(desc) > 2500:
        desc = desc[:2500] + "\n\n…(truncated; full text in the Bead)"
    meta = [f"**Bead:** `{bid}` in `{repo}`", f"**Bead status:** {bead['status']}",
            f"**Priority:** P{bead.get('priority', 2)}", f"**Type:** {bead.get('issue_type')}"]
    if bead.get("parent"):
        meta.append(f"**Parent:** `{bead['parent']}`")
    body = "\n".join([
        f"<!-- bead:{bid} -->",
        " · ".join(meta),
        "",
        f"Mirrored from Beads (source of truth: `bd show {bid}` in `{repo}`). "
        "Edits here are overwritten by the hourly sync; change the Bead instead.",
        "", "---", "", desc or "_No description._",
    ])
    title = scrub(bead.get("title") or bid)
    title = (title[:230] + "…") if len(title) > 230 else title
    labels = ["bead"] + (["bug"] if btype == "bug" else []) + \
        [l for l in (bead.get("labels") or []) if l in CFG["passthrough_labels"]]
    done = col == "Done"
    not_planned = bead["status"] == "closed" and not ver and NOT_PLANNED.search(bead.get("close_reason") or "")
    state = "closed" if done or not_planned else "open"
    reason = "completed" if done else ("not_planned" if not_planned else None)
    return {"title": f"{title} [{bid}]", "body": body, "labels": sorted(set(labels)),
            "state": state, "state_reason": reason, "type": btype}


# ------------------------------------------------------------------- GitHub

MARKER = re.compile(r"<!-- bead:([\w.-]+) -->")


def ensure_labels(repo):
    for name, color, desc in CFG["labels"]:
        if not DRY:
            run(["gh", "label", "create", name, "-R", f"{ORG}/{repo}", "--color", color,
                 "--description", desc, "--force"], check=False)


def existing_issues(repo, beads=()):
    # Discovery errors must never turn into permission to create every issue again.
    p = run(["gh", "issue", "list", "-R", f"{ORG}/{repo}", "--label", "bead", "--state", "all",
             "--limit", "2000", "--json", "number,id,title,body,state,labels,url"])
    out = {}
    for iss in json.loads(p.stdout):
        m = MARKER.search(iss.get("body") or "")
        if m:
            # Retain the oldest issue when duplicate markers are discovered.
            if m.group(1) not in out or iss["number"] < out[m.group(1)]["number"]:
                out[m.group(1)] = iss
    for bead in beads:
        ref = re.fullmatch(r"gh-" + re.escape(repo) + r"#([0-9]+)", bead.get("external_ref") or "")
        if not ref:
            continue
        number = int(ref.group(1))
        have = out.get(bead["id"])
        if have and have["number"] == number:
            continue
        # GitHub lists can omit recently created issues even an hour later.
        # The Bead backlink is canonical; read it directly, never recreate it.
        iss = gh_api(f"repos/{ORG}/{repo}/issues/{number}")
        marker = MARKER.search(iss.get("body") or "")
        if not marker or marker.group(1) != bead["id"] or "pull_request" in iss:
            raise RuntimeError(f"{bead['id']}: external_ref #{number} does not match issue marker")
        iss["id"] = iss["node_id"]  # REST numeric id is not a Project node id.
        iss["url"] = iss["html_url"]
        out[bead["id"]] = iss
    return out


def upsert_issue(repo, bid, want, have):
    if have is None:
        global CREATES
        if CREATES >= CFG.get("max_creates_per_run", 300):
            log(f"  defer {repo} {bid} (create cap reached; next run)")
            return {"number": 0, "id": None, "url": ""}
        CREATES += 1
        log(f"  create {repo} {bid}: {want['title'][:70]}")
        if DRY:
            return {"number": 0, "id": None, "url": ""}
        body = {"title": want["title"], "body": want["body"], "labels": want["labels"]}
        r = gh_api(f"repos/{ORG}/{repo}/issues", "POST", body)
        time.sleep(CFG.get("create_delay_seconds", 2))
        if want["state"] == "closed":
            gh_api(f"repos/{ORG}/{repo}/issues/{r['number']}", "PATCH",
                   {"state": "closed", "state_reason": want["state_reason"]})
        return {"number": r["number"], "id": r["node_id"], "url": r["html_url"]}
    patch = {}
    if have["title"] != want["title"]:
        patch["title"] = want["title"]
    if (have["body"] or "").strip() != want["body"].strip():
        patch["body"] = want["body"]
    if sorted(l["name"] for l in have["labels"] if l["name"] in CFG["managed_labels"]) != \
            [l for l in want["labels"] if l in CFG["managed_labels"]]:
        keep = [l["name"] for l in have["labels"] if l["name"] not in CFG["managed_labels"]]
        patch["labels"] = sorted(set(keep + want["labels"]))
    if have["state"].lower() != want["state"]:
        patch["state"] = want["state"]
        if want["state_reason"]:
            patch["state_reason"] = want["state_reason"]
    if patch:
        log(f"  update {repo}#{have['number']} {bid}: {', '.join(patch)}")
        if not DRY:
            gh_api(f"repos/{ORG}/{repo}/issues/{have['number']}", "PATCH", patch)
            time.sleep(0.5)
    return {"number": have["number"], "id": have["id"], "url": have["url"]}


def set_external_ref(src, bead, repo, number):
    ref = f"gh-{repo}#{number}"
    if not src or not number or bead.get("external_ref"):
        return
    log(f"  link {bead['id']} -> {ref}")
    if not DRY:
        run(["bd", "update", bead["id"], "--external-ref", ref], cwd=src, check=False)


# ------------------------------------------------------------------ Project

def find_project():
    d = graphql("""query($org:String!){organization(login:$org){projectsV2(first:50){nodes{id number title url}}}}""", org=ORG)
    for p in d["organization"]["projectsV2"]["nodes"]:
        if p["title"] == CFG["project_title"]:
            return p
    return None


def project_fields(pid):
    d = graphql("""query($id:ID!){node(id:$id){... on ProjectV2{fields(first:50){nodes{
      ... on ProjectV2SingleSelectField{id name dataType options{id name}}
      ... on ProjectV2Field{id name dataType}}}}}}""", id=pid)
    return {f["name"]: f for f in d["node"]["fields"]["nodes"] if f}


def project_items(pid):
    items, after = {}, None
    q = """query($id:ID!,$after:String){node(id:$id){... on ProjectV2{items(first:100,after:$after){
      pageInfo{hasNextPage endCursor}
      nodes{id isArchived content{... on Issue{id}}
        fieldValues(first:20){nodes{
          ... on ProjectV2ItemFieldSingleSelectValue{name field{... on ProjectV2SingleSelectField{name}}}
          ... on ProjectV2ItemFieldTextValue{text field{... on ProjectV2Field{name}}}}}}}}}}"""
    while True:
        d = graphql(q, id=pid, **({"after": after} if after else {}))["node"]["items"]
        for n in d["nodes"]:
            if not n.get("content"):
                continue
            vals = {}
            for v in n["fieldValues"]["nodes"]:
                if v and v.get("field"):
                    vals[v["field"]["name"]] = v.get("name", v.get("text"))
            items[n["content"]["id"]] = {"id": n["id"], "values": vals}
        if not d["pageInfo"]["hasNextPage"]:
            return items
        after = d["pageInfo"]["endCursor"]


def set_field(pid, item_id, field, value):
    if field["dataType"] == "SINGLE_SELECT":
        opt = next((o["id"] for o in field["options"] if o["name"] == value), None)
        if not opt:
            log(f"    ! no option {value!r} in {field['name']}")
            return
        graphql("""mutation($p:ID!,$i:ID!,$f:ID!,$o:String!){updateProjectV2ItemFieldValue(input:{projectId:$p,itemId:$i,fieldId:$f,value:{singleSelectOptionId:$o}}){clientMutationId}}""",
                p=pid, i=item_id, f=field["id"], o=opt)
    elif value:
        graphql("""mutation($p:ID!,$i:ID!,$f:ID!,$t:String!){updateProjectV2ItemFieldValue(input:{projectId:$p,itemId:$i,fieldId:$f,value:{text:$t}}){clientMutationId}}""",
                p=pid, i=item_id, f=field["id"], t=value)
    else:
        graphql("""mutation($p:ID!,$i:ID!,$f:ID!){clearProjectV2ItemFieldValue(input:{projectId:$p,itemId:$i,fieldId:$f}){clientMutationId}}""",
                p=pid, i=item_id, f=field["id"])


def sync_project_item(proj, fields, items, issue_id, want_fields, label):
    if not issue_id:
        return
    item = items.get(issue_id)
    if item is None:
        log(f"  add to board {label}")
        if DRY:
            return
        d = graphql("""mutation($p:ID!,$c:ID!){addProjectV2ItemById(input:{projectId:$p,contentId:$c}){item{id}}}""",
                    p=proj["id"], c=issue_id)
        item = {"id": d["addProjectV2ItemById"]["item"]["id"], "values": {}}
        items[issue_id] = item
    for name, value in want_fields.items():
        if (item["values"].get(name) or "") != (value or "") and name in fields:
            log(f"    {label} {name}: {item['values'].get(name)!r} -> {value!r}")
            if not DRY:
                set_field(proj["id"], item["id"], fields[name], value)


# -------------------------------------------------------------------- setup

def setup():
    proj = find_project()
    if not proj:
        oid = graphql("""query($org:String!){organization(login:$org){id}}""", org=ORG)["organization"]["id"]
        proj = graphql("""mutation($o:ID!,$t:String!){createProjectV2(input:{ownerId:$o,title:$t}){projectV2{id number title url}}}""",
                       o=oid, t=CFG["project_title"])["createProjectV2"]["projectV2"]
        log(f"created project {proj['url']}")
    graphql("""mutation($p:ID!,$d:String!,$r:String!){updateProjectV2(input:{projectId:$p,public:false,shortDescription:$d,readme:$r}){projectV2{id}}}""",
            p=proj["id"], d=CFG["project_description"], r=(HERE / "BOARD_README.md").read_text())
    fields = project_fields(proj["id"])
    colors = {"Backlog": "GRAY", "Ready": "BLUE", "In progress": "YELLOW", "In review/QA": "PURPLE",
              "Release candidate": "ORANGE", "Done": "GREEN"}
    status = fields["Status"]
    if [o["name"] for o in status["options"]] != STATUS_COLUMNS:
        opts = ",".join(f'{{name:"{n}",color:{colors[n]},description:""}}' for n in STATUS_COLUMNS)
        graphql(f"""mutation($f:ID!){{updateProjectV2Field(input:{{fieldId:$f,singleSelectOptions:[{opts}]}}){{projectV2Field{{... on ProjectV2SingleSelectField{{id}}}}}}}}""",
                f=status["id"])
        log("set Status columns")
    for name, spec in CFG["fields"].items():
        if name in fields:
            if spec["type"] == "SINGLE_SELECT" and [o["name"] for o in fields[name]["options"]] != spec["options"]:
                opts = ",".join(f'{{name:"{n}",color:GRAY,description:""}}' for n in spec["options"])
                graphql(f"""mutation($f:ID!){{updateProjectV2Field(input:{{fieldId:$f,singleSelectOptions:[{opts}]}}){{projectV2Field{{... on ProjectV2SingleSelectField{{id}}}}}}}}""",
                        f=fields[name]["id"])
                log(f"updated field {name}")
            continue
        if spec["type"] == "SINGLE_SELECT":
            opts = ",".join(f'{{name:"{n}",color:GRAY,description:""}}' for n in spec["options"])
            graphql(f"""mutation($p:ID!,$n:String!){{createProjectV2Field(input:{{projectId:$p,dataType:SINGLE_SELECT,name:$n,singleSelectOptions:[{opts}]}}){{projectV2Field{{... on ProjectV2SingleSelectField{{id}}}}}}}}""",
                    p=proj["id"], n=name)
        else:
            graphql("""mutation($p:ID!,$n:String!){createProjectV2Field(input:{projectId:$p,dataType:TEXT,name:$n}){projectV2Field{... on ProjectV2Field{id}}}}""",
                    p=proj["id"], n=name)
        log(f"created field {name}")
    log(proj["url"])
    return proj


# --------------------------------------------------------------------- sync

def sync(repos, use_project):
    releases = json.loads((HERE / "releases.json").read_text())
    proj = fields = items = None
    if use_project:
        proj = find_project()
        if not proj:
            sys.exit("project missing: run `sync.py setup` first")
        fields = project_fields(proj["id"])
        items = project_items(proj["id"])
    totals = {"mirrored": 0, "repos": 0, "skipped_repos": []}
    for repo in repos:
        try:
            sync_repo(repo, releases, proj, fields, items, totals)
        except Exception as e:  # one bad repo must not stop the hourly run
            log(f"! {repo}: {e}")
            totals.setdefault("errors", []).append(repo)
    log(json.dumps(totals))
    if proj:
        log(proj["url"])


def sync_repo(repo, releases, proj, fields, items, totals):
    use_project = proj is not None
    if True:
        beads, ready, src = load_beads(repo)
        if beads is None:
            totals["skipped_repos"].append(repo)
            return
        by_id = {b["id"]: b for b in beads}
        todo = [b for b in beads if should_mirror(b, releases)]
        have = existing_issues(repo, beads) if todo or not DRY else {}
        # Keep already-mirrored Beads in sync even after they fall out of the window.
        todo += [by_id[i] for i in have if i in by_id and by_id[i] not in todo]
        if not todo:
            return
        log(f"{repo}: {len(todo)} beads ({'local' if src else 'mirror clone'})")
        totals["repos"] += 1
        ensure_labels(repo)
        for b in sorted(todo, key=lambda b: b["id"]):
            col, ver = column_for(b, ready, releases)
            want = issue_payload(b, repo, col, ver)
            iss = upsert_issue(repo, b["id"], want, have.get(b["id"]))
            set_external_ref(src, b, repo, iss["number"])
            totals["mirrored"] += 1
            if use_project:
                area = area_for(b, repo, by_id)
                sync_project_item(proj, fields, items, iss["id"], {
                    "Status": col, "Release": ver or "", "Area": area or "",
                    "Ticket type": want["type"], "Owner Lead": owner_lead(b, area),
                    "Bead": b["id"],
                }, f"{repo}#{iss['number']}")


def all_repos():
    # Archived repos are read-only and repos without issues cannot host cards.
    p = run(["gh", "repo", "list", ORG, "--limit", "500", "--no-archived", "--json", "name,hasIssuesEnabled",
             "-q", ".[] | select(.hasIssuesEnabled) | .name"])
    return sorted(set(p.stdout.split()))


def main():
    global DRY
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["setup", "sync"])
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--no-project", action="store_true")
    ap.add_argument("--repo", action="append")
    a = ap.parse_args()
    DRY = a.dry_run
    if a.cmd == "setup":
        setup()
    else:
        sync(a.repo or all_repos(), not a.no_project)


if __name__ == "__main__":
    main()
