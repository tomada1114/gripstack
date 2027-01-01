---
name: shipping-issues
description: >
  Turns one GitHub issue into one pull request that waits for the owner: picking the
  next ready issue or a named one, a branch from the latest main, the implementation
  test first, a check of every acceptance criterion, pnpm check:source, a review of the
  own diff, the pull request with Closes #N, and repairing red CI. Never merges. Use
  when asked to ship, implement, work on or pick up an issue, to do the next issue, or
  to continue the backlog, on a developer's machine or in a cloud session.
---

# Shipping Issues

**Owns:** the way from an open issue to a pull request with green checks. **Does not
own:** the labels and what an issue must contain (`triaging-issues`); the order of work
on a behaviour change (`developing-test-first`); the commits (`committing-changes`); the
pull request itself (`opening-pull-requests`).

**One request, one issue, one pull request. The owner reviews and merges each one.**
Stop after opening it; do not start the next issue unless asked.

**Asking for an issue to be shipped is the sign-off for exactly these writes:** commits
on the issue's own branch, pushing that branch, one pull request for it, and edits to
that pull request. Not a merge, not auto-merge, not a push to `main`, not closing or
relabelling another issue, not a new dependency unless the issue names it.

## 1. Look before starting

- `git status --short` is empty, and `git fetch origin main` works. Someone else's
  changes in the tree: stop and say so.
- `node_modules` is missing, or older than `pnpm-lock.yaml`: run `scripts/setup.sh`. A
  cloud machine can start from a snapshot that was made without this repository.
- Read the open issues and open pull requests. An issue that an open pull request
  already closes is taken.

A cloud session may have no `gh`, or a proxy that refuses `gh issue`, `gh pr` and
GraphQL. Use the GitHub tools the session offers, or REST through `gh api`:

```bash
gh api "repos/{owner}/{repo}/issues?state=open&per_page=100" \
  --jq '.[] | select(.pull_request | not) | {number, title, labels: [.labels[].name]}'
gh api "repos/{owner}/{repo}/pulls?state=open&per_page=100" --jq '.[] | {number, title, body}'
gh api "repos/{owner}/{repo}/issues/12" --jq .body
```

## 2. Pick

A named issue is the one, unless it is blocked: then say what blocks it and stop.
Otherwise:

1. Drop issues labelled `tracking`, `on hold`, `blocked: design` or `blocked: external`.
2. Drop issues whose `Depends on: #N` names an open issue. Look at the state of `#N`,
   not at the `blocked: dependency` label, which may be out of date.
3. Take the highest tier, `priority: P0` first, and the lowest number within it.

Say which issue it is and why, in one line. Nothing left: report what each remaining
issue waits for, and stop.

## 3. Understand

- Read the whole issue, the documents and skills it names, and the issue it belongs to.
- Compare it with the code as it is now. When the issue is wrong or out of date in a way
  that changes the result, stop and say so before writing code.
- A choice the issue leaves open: take the option that is easy to undo, and write it in
  the pull request. A choice that is hard to undo waits for the owner.

## 4. Implement

- Branch from the latest `main`: `<type>/<number>-<slug>`, such as
  `feat/12-seat-figure`. When the session was given a branch of its own, use that one.
- **REQUIRED:** `developing-test-first`, and the skill that owns each kind of file, from
  AGENTS.md's Skills table.
- Stay inside the issue. Anything else you notice is listed in the pull request, or
  drafted as an issue; it does not widen the change.
- When the work settles a question a skill marks as not proven, or changes a decision a
  skill states, change that skill in the same pull request.
- Push early on a long task. A cloud machine is thrown away; only what is pushed
  remains.

## 5. Prove it

- Go through the acceptance criteria one by one. For each, name the test or the command
  that shows it. One that cannot be shown is not done.
- `pnpm check:source` passes.
- For a screen, look at it, in both languages, at phone and desktop width, light and
  dark. **REQUIRED:** `running-the-app`.
- Read the whole diff once as a reviewer, with AGENTS.md's "Code Review Rules". Fix what
  is real, then run the gate again.

## 6. Open the pull request

**REQUIRED:** `opening-pull-requests`. In addition:

- The body starts from what the owner sees or can do differently, and says how to look
  at it. The owner reads results, not code.
- `Closes #<number>` on its own line. Only part of the issue: `Refs #<number>`, and what
  is left.
- List the choices you made, and the follow-ups you noticed.
- Without a usable `gh pr create`, use the session's GitHub tools, or
  `gh api repos/{owner}/{repo}/pulls -f title=… -f head=… -f base=main -F body=@<file>`.

## 7. Get the checks green

- Wait for CI with whatever wakes you when it ends, not with a sleeping loop.
- Red: read the log, fix the cause on the branch, push. **After three attempts, stop**
  and report what fails and what you tried.
- Never weaken a gate, skip a test or bypass a hook to turn a check green.
- A conflict with `main`: merge `main` into the branch. No force-push.

## 8. Report

The pull request's link, what changed for a reader of the site, what to look at, what is
still open, and which issues become ready once this one is merged. Those carry
`blocked: dependency`; the label is removed after the merge, as `triaging-issues` says.

## Stop and ask when

- the issue needs an account, a purchase, a key, a setting on GitHub or Cloudflare, or a
  dependency it does not name;
- it would publish something, or drop or rebuild stored data;
- two readings of the issue lead to different products;
- the gate itself looks wrong.
