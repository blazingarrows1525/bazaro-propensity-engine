# Remaining improvements

Nothing here blocks the site. Ranked by what it would change for a visitor.

## Needs people or devices

1. Screen readers (NVDA, VoiceOver), real phones and tablets, high-contrast mode, weak graphics hardware, Firefox and Safari.

## Owner decisions

1. **Older sample files in public Git history.** Two household-keyed files were removed on 2026-11-29 but can still be read in earlier
   commits. Removing them needs a history rewrite and a force-push.
2. **Request limits on public scoring (F-09).** Request limits exist, but there is no login and no limit per person.
3. **Campaign planner between tenths.** Like the version already handed over, it spreads purchases evenly inside each tenth and says so.
   For very small shares this understates the result. Exporting the exact curve would fix it and would change published figures.

## Small, visible

| Item | Note |
|---|---|
| Blocking time on pages with charts is still above 200 ms in the lab | see [`PERFORMANCE_REPORT.md`](PERFORMANCE_REPORT.md) |
| At 200 % text **on a 390 px phone**, most workspace pages and Methodology scroll sideways, by 4 to 127 px | 200 % text at desktop width is clean |
| The left column is empty for a while after chapter 5 | the price of keeping the scene in view while its slider is used |
| When opened, two part names lie over the scales | readable, not elegant |
| On the smallest phones the first picture is small | earlier choice: the main button stays on the first screen |
| `THREE.Clock` warning in the console | comes from React Three Fiber |

Open items about scripts and tests from earlier work are still listed in
[`visual-upgrade/REMAINING_IMPROVEMENTS.md`](../visual-upgrade/REMAINING_IMPROVEMENTS.md).
