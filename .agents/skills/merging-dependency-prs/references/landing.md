# Landing the dependency plan

Use this after the exact plan in SKILL.md is written. Keep each remote action within it
and follow AGENTS.md's safety rules.

## Individual PRs

Process the planned PRs in ascending number, one at a time. Immediately before each
merge, verify its current head, repeat SKILL.md's Step 2 review if that head changed,
and check the complete required check set and feedback. Confirm the merged state and
landed commit afterwards.

An earlier merge can leave a later planned PR behind the base. Request the necessary bot
rebase covered by the plan, then observe the changed head. Apply Step 4's review and
comparison with the plan before accepting its new checks. For a Dependabot PR, the
planned comment is:

```text
@dependabot rebase
```

That comment is a request, not a successful rebase. Never merge on checks for its old
head, and never send a Dependabot command to a Renovate PR. Rerun a job only for a
reason you can name.

## Combined PR

Start an owned, clean worktree and branch from the current default-branch commit. Record
the base and the exact planned packages/ranges. Read each planned PR's full diff to
learn the intended changes; do not integrate its commits or resolve a conflict by
picking whichever version is higher.

Apply one planned change at a time with its owning tool:

The npm commands below apply only to existing direct manifest entries. A lockfile-only
indirect update has no dependency section or direct range to preserve: hold it out of
the combined plan as Step 2 requires. If one is discovered later, stop that update and
report it; do not promote the package to a direct dependency, copy its lockfile entries
by hand, or silently switch its landing mode. The add commands save direct entries to
`dependencies` or `devDependencies` ([pnpm add](https://pnpm.io/cli/add), checked
2026-10-02).

```bash
pnpm add '<package>@<reviewed-range>'
pnpm add -D '<dev-package>@<reviewed-range>'
```

Pass the exact reviewed range, preserving the manifest's existing caret, tilde or
exact-version style and dependency section. An already-present framework companion can
be updated only to the target named in the plan's family completion. A new package is a
separate dependency decision, even when it belongs to that family.

For an Action, edit only the planned `uses:` pin: copy the full new SHA and the
`# vX.Y.Z` version comment from the reviewed PR exactly. Changes to permissions,
triggers, secrets or source are held, as SKILL.md says.

### Review the lockfile

Let pnpm generate `pnpm-lock.yaml`; never resolve or edit it by hand. Compare the
manifest and lockfile diff with the union of the reviewed PR changes and the planned
family completion. Read resolved versions, sources, integrity values and transitive
changes, not merely the top-level manifest.

Every changed package must be named by those reviewed diffs or the family completion. If
an unrelated package moves, restore its baseline through the owning tool and regenerate
the lockfile. Do not retain the change just because installation succeeds. A new
package, source or build allowance falls under SKILL.md's "Hold"; so does unplanned
movement that only a new override or policy change would remove.

### Verify and publish

```bash
pnpm install --frozen-lockfile
pnpm check:source
```

Apply only settled mechanical fixes inside the plan. A migration, new dependency,
changed supply-chain decision or weakened check is not such a fix.

Commit with the normal hook, inspect the committed tree, and push that branch. Open or
update its PR against the recorded default branch with a Conventional Commit title and
`.github/PULL_REQUEST_TEMPLATE.md`. Include the exact original PRs, package versions and
family completion, the lockfile review, executed checks and release-note findings.

Wait for all required current-head CI and review evidence. A correction push invalidates
the previous head's evidence. Diagnose a required failure instead of waiting passively.

## Confirm landing before closing originals

Re-read the head and default branch at the landing boundary; merge only the verified
head and confirm the returned merge commit and PR state.

After a confirmed combined merge, close only the superseded originals with a pointer to
the combined PR, then delete only the branches the plan names. Confirm each closure and
deletion. If the combined PR remains open or is abandoned, leave the originals open.
Report partial cleanup separately from a successful merge.
