# Bug register — experience upgrade

Finding numbers come from [`BASELINE_AUDIT.md`](BASELINE_AUDIT.md) (E, N), the earlier visual review
(V, A, M, F, G) and this upgrade's own checks (U). **Guard** is the test that fails if the fault returns.

## Fixed: correctness and behaviour

| ID | Severity | What went wrong | Root cause | Fix | Guard |
|---|---|---|---|---|---|
| E-01 | P0 | The live Overview described a "local FastAPI service" that does not exist there | one sentence for every deployment | wording follows the deployment | `experience-upgrade.test` |
| E-02, M-9 | P0 | The chapter 5 slider looked as if it changed the 64 % beside it, but moved only a drawing | illustration and figure were not connected | the slider reads the planner's real curve; no figure where data is withheld | `hero-ui.test`, `hero-scene.spec`, `public.spec` |
| U-01 | P1 | After a score, the page slid and a quick second press could land on Reset and clear the answer | Reset sat under Score, and the page moved to show the result | Reset moved to the fields it resets; the page stays still when the answer is already visible | `api.spec`, `resilience.spec` |
| U-02 | P1 | A failed check was announced at the top of a long form, far from the button | focus stayed on the button | focus moves to the summary | `api.spec` "invalid input…" |
| E-05 | P1 | The scene drew as fast as the display allowed: 300 times a second on a 300 Hz laptop | continuous render loop | at most 60 a second; none while paused or off screen | `frame-cap.test`, `hero-scene.spec` |
| — | P2 | Labels followed the scene one frame late | camera matrix not updated after `lookAt` | updated before projecting | code review |
| M-8 | P2 | A button used a browser hook without saying so; a server page could not have used it | mixed module | split in two | build |
| G-12 | P3 | Console warning on every page for `interest-cohort` | obsolete header entry | removed | `experience-upgrade.test` |

## Fixed: layout and appearance

| ID | Severity | What was wrong | Fix | Guard |
|---|---|---|---|---|
| E-03 | P1 | Header wrapped over three lines at 768 px | no wrapping at normal text size, clean wrap at 200 % | `a11y-input.spec`, `experience-upgrade.test` |
| E-04, M-1 | P1 | No picture beside chapters from 768 to 1023 px; a stop scrolled the scene away | the scene stays pinned above its text | `scroll-story.spec` |
| U-03 | P1 | Methodology overflowed sideways at 200 % text | columns follow the reader's text size, not the window's pixels | `a11y-responsive.spec` |
| U-04 | P1 | The health table hid Target B off-screen on phones | both targets fit the phone's width | visual check, 390 and 320 px |
| E-06 | P2 | Phone pictures cut through the instrument | a drawing per chapter, framed on its part | visual check |
| U-05 | P2 | With reduced motion on a desktop, chapters had a tiny drawing and an empty half | the drawing stands beside the text | `scroll-story.spec` |
| U-06 | P2 | "The gold plane follows the slider" was shown where no plane moves | said only while the scene runs | code review |
| E-07, V-21 | P2 | Icons shrank or floated when their label wrapped | icons keep their size and line | `experience-upgrade.test` |
| E-08, E-09 | P2 | Chapter text repeated by the scene note; two headings for one section | one of each | `chapter.test`, `experience-upgrade.test` |
| N-03, V-20 | P2 | Long SHAP names cut; uneven axis ticks | bars drawn in HTML with their values, no axis | `visual-qa` V-02, `bar-list.test` |
| V-19 | P3 | Reference label sat on the precision–recall curve | named in the key under the chart | `charts.test` |
| V-22, V-23, V-28 to V-31, V-34 | P3 | stalled-looking icon; cut "(SYNTHETIC)"; empty third on Methodology; two check-list styles; ⓘ on its own line; planner curve without a frame; neutral links in Target A blue | fixed as listed | unit tests; visual check |
| V-24 to V-27, V-32, V-33 | P3 | faults of the old hero (boxed light, default slider, band cutting the scene, pinned markers, headline in five lines) | the parts were replaced | `hero-scene.spec` "the evidence never overlaps the scene" |
| N-02, N-04 to N-07 | P3 | two brand lines in the drawer; squeezed tables; stray commas; long lines; double arrow | fixed as listed | unit tests; visual check |
| A-03 | P3 | Home and End did nothing on the stops | they go to the first and last | `hero-ui.test` |

## Found by the independent review, fixed before release

| ID | Severity | What was wrong | Fix | Guard |
|---|---|---|---|---|
| R-C1 | P0 | The new chapter 5 slider showed estimates between measured points as results (top 1 % read 6 %) | it stops only at the ten measured tenths, with one decimal | `hero-ui.test` compares them with the measured data |
| R-I1 | P1 | With enlarged browser text at 1440 px, Pause disappeared while the scene moved | one set of breakpoints, in the reader's text size | `tokens.test`, `a11y-input.spec` |
| R-I2 | P1 | At 200 % text the last stops ran off the page unseen | the rail wraps; the test now checks each control's position | `a11y-responsive.spec` |
| R-I3 | P2 | Part names pointed 13 px below their part | centred on it | visual check |
| R-I4 | P2 | Reset did not undo a drag on the first view (older fault) | it always does | `hero-scene.spec`, `stage-state.test` |
| R-I5 | P2 | The − button dropped keyboard focus at its end; steps were not announced | focus stays; each step is spoken | `hero-ui.test` |
| R-I6 | P2 | The blue scale faded off the edge between 1024 and 1440 px | the camera steps back on narrow stages | `rig-math.test`, six stage shapes |
| R-I7 | P2 | The sidebar's page links stayed scrolled away back at the top | restored there | `app.spec` |
| R-M | P3 | plane stopped short at 100 %; light with hard edges; header named the wrong section on tablets; "--5" sent as missing; labels crossed by lines | fixed | unit and browser tests |

## Not fixed here

See [`REMAINING_IMPROVEMENTS.md`](REMAINING_IMPROVEMENTS.md).
