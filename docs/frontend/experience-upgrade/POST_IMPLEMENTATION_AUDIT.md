# Post-implementation audit

## Release

| Item | Value |
|---|---|
| Pull request | https://github.com/blazingarrows1525/bazaro-propensity-engine/pull/7, merged 2026-12-15 21:21 UTC |
| Verified commit | `74cbc9b`; merge commit `6e70de7` |
| Live site | https://bazaro-propensity-engine-web.vercel.app |
| Rollback | previous production deployment, from `704b74b`, still available in Vercel |

## Scope kept

Only files under `apps/web` changed: no data, model, API, package or published result. Compared page by page with the old version:

- every number is still there, apart from decorative section numerals and the build time;
- no page address, title or section link was lost;
- one identical request per target, sent to the live site before and after, returned identical scores and raw values.

## Verification on the released commit

`bash scripts/docker/verify.sh`:

| Step | Result |
|---|---|
| Images | 7 of 7 built from the commit |
| Lint, types, unit tests | 351 passed, 2 skipped |
| Python tests | 268 passed |
| Browser, accessibility, budgets | 217 passed, 3 skipped |
| Fault scenarios | healthy, API down, model missing, checksum mismatch: pass |
| Image audit | 0 findings in 7 images |

Two earlier full runs failed and were not released: one on a control that left the screen during chapter 5 (fixed) and on a new test that
measured too early (test corrected). GitHub's four checks passed.

**After release**, the live site was checked in desktop Chrome: all pages answered, no console error, no sideways scroll, both models scored.

## Independent review

A separate automated reviewer that had not written the code read the change and used every page on 2026-12-16, at desktop, tablet and phone
sizes. It found one critical, seven important and eight minor issues. The critical and important ones were fixed before release
([`BUG_REGISTER.md`](BUG_REGISTER.md)); what is left is in [`REMAINING_IMPROVEMENTS.md`](REMAINING_IMPROVEMENTS.md).
It did not review the fixes themselves. No person has reviewed the design yet.

Its verdict: the landing has a real centrepiece and five clearly different views; the workspace is clear and calm, and scoring beside its
answer is the best page; the weak spots were around the scene, and none needed a redesign.

## Before and after

| View | Before | After |
|---|---|---|
| Landing, 1440 px | [before](baseline/landing-1440.jpg) | [after](after/landing-1440.jpg) |
| Landing, 768 px | [before](baseline/landing-768.jpg) | [after](after/landing-768.jpg) |
| Landing, phone | [before](baseline/landing-390-320.jpg) | [after](after/landing-390.jpg) |
| Other pages, 1440 px | [first](baseline/routes-1440-a.jpg), [second](baseline/routes-1440-b.jpg) | [after](after/routes-1440.jpg) |
| Other pages, phone | [before](baseline/routes-390.jpg) | [after](after/routes-390.jpg) |
