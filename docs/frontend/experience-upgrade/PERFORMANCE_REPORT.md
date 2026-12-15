# Performance report

Lab numbers from one laptop (RTX 3060) and local Docker. They are not measurements of real visitors.

## Page speed

Lighthouse 13.6.0, throttled mobile, median of three runs per page. Before: `704b74b`. After: `512b74d`, the same app code as the release.
The machine scored about the same both times (index about 1,995 before, 1,880 to 2,040 after).

| Page | Blocking time before | After | Largest paint after |
|---|---|---|---|
| Landing | 334 ms (mixed builds) | 207 ms local, 346 ms withheld build | 0.91 s |
| Overview | 400 ms | 331 ms | 0.76 s |
| Campaign planner | 614 ms | 347 ms | 0.91 s |
| Target A | 600 ms | 404 ms | 0.91 s |
| Target B | 621 ms | 424 ms | 0.91 s |
| Scoring | 422 ms | 455 ms | 0.76 s |

Layout shift is 0 and the accessibility score 100 on every page. **Scoring did not improve** (408 ms in an earlier run, so read it as
unchanged). Pages above 200 ms are still above the project's own mark.

## Script downloaded

390 px wide, page read to the bottom, against the 2026-11-27 sizes. Limit: +10 %.

| Page | Local build | Withheld build |
|---|---|---|
| Landing | 279 KiB (−30 %) | 260 KiB (−35 %) |
| Methodology | 235 KiB (−8 %) | 242 KiB (−5 %) |
| Overview | 196 KiB (−38 %) | 203 KiB (+2 %) |
| Target A | 323 KiB (+2 %) | 198 KiB (−38 %) |
| Scoring | 198 KiB (+1 %) | 204 KiB (+4 %) |
| Data quality | 192 KiB (+4 %) | 202 KiB (+4 %) |

Measured on the released commit.
**Why it fell:** simple bars are HTML, chart code waits until a chart is near the screen, and the landing loads a smaller animation set.

## 3D scene

| Limit | Before | After |
|---|---|---|
| Scene code, at most 262,000 bytes | 248,794 | 249,588 |
| Draw calls a frame, at most 40 | 34 | 26 whole, 27 open |
| Frames a second when idle, at most 60 | as fast as the display (300 on this laptop) | 60 |
| Frames when paused | 0 | 0 |
| Triangles | not recorded | about 38,000 |

Five trips between landing and workspace leak no graphics context and memory stays flat (`hero-lifecycle.spec`).
