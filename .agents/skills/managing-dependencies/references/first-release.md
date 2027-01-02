# Before the first release

The dependency cooldown is off, so a fix published today can be installed while nobody
uses the app yet. Turn it on in one PR before the first release:

| File                     | Setting                                 | Now | Restore to |
| ------------------------ | --------------------------------------- | --- | ---------- |
| `pnpm-workspace.yaml`    | `minimumReleaseAge` (minutes)           | 0   | 10080      |
| `.github/dependabot.yml` | `cooldown.default-days`, in both blocks | 0   | 7          |

- In the same PR, rewrite what describes the cooldown as off: the comments beside both
  settings, SECURITY.md's "Supply-chain posture", and the cooldown section of the main
  skill.
- Run `pnpm install`. If it refuses a locked version younger than seven days, wait for
  it to age, or ask the owner for the exact-version exception the main skill describes.
- `tests/workflows.test.ts` fails when the two files state different windows.
