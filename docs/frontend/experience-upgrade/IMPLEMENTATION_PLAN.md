# Implementation plan

Approved by the owner on 2026-12-15, built on `feature/experience-upgrade`, and published on 2026-12-16 after a
separate go-ahead. What was found and fixed on the way is in [`BUG_REGISTER.md`](BUG_REGISTER.md).

## Passes

| Pass | Scope | Main files | Done when |
|---|---|---|---|
| 1. Correctness (P0) | E-01, E-02 wording, E-03 header, E-07 icons, E-09 heading, `interest-cohort`, M-8 | overview, landing, site header, provenance, `next.config.ts`, button | each fix has a test that failed first |
| 2. Tokens and type (P1) | new tokens, headline scale, caveat levels, `INTERACTION_MATRIX_V2.md` | `globals.css`, `tokens.ts`, provenance, layout | contrast tests pass; 200 % text passes |
| 3. Hero layout and stop rail (P1) | open stage, rail, chapter de-duplication, 768–1023 px scene | hero-visual, stop-note, chapter, observatory-context | all widths captured; primary button on the first screen |
| 4. Instrument craft (P1) | parts, materials, light, shadows, five cameras, marker lag, frame cap | `observatory/*`, hero-scene | within the 3D budgets below |
| 5. Open view (P1) | open and close, static open drawings, phone drawings | `observatory/*`, hero-fallback | works by mouse, touch, keyboard; reduced motion checked |
| 6. Real cut-off (P1) | chapter 5 reads the planner curve | decide-cut, landing page, data selector | figures equal the planner page at 1, 10, 50 and 100 %; withheld build shows none |
| 7. Workspace structure (P1) | section navigation, caveats, overview, methodology, planner frame, system lines | `views/*`, dashboard, system | no text lost: before and after compared |
| 8. Charts and scoring (P1) | server-rendered bars, label fixes, scoring layout | charts, scoring | values identical; TBT measured before and after |
| 9. Polish (P2) | V-19, V-22, V-23, V-29, footer, empty states | various | register updated |
| 10. Final review | full verification, visual comparison, fresh independent review, documents | — | evidence recorded |

Each pass: failing test first where behaviour changes, smallest file group, targeted tests, captures, console check,
matrix and bug register updated.

## Limits that stay enforced

| Limit | Value | Today |
|---|---|---|
| 3D chunk | 262,000 B | 248,794 B, so about 13 KB is free |
| Draw calls | 40, **to become a test** | 34 |
| Route JavaScript | +10 % of the 2026-11-27 sizes | +2.0 to +5.2 % |
| Scene code on workspace pages | none | none |
| LCP and CLS (lab) | 2.5 s and 0.1 | 0.91 s and 0 |
| TBT (lab) | below 200 ms where practical; must not rise | 334–621 ms |
| Idle drawing | at most 60 frames a second; 0 when paused or off screen | up to the display rate |

If the open view cannot fit the 13 KB, detail is cut first. The limit is not raised without asking.

## Dependencies and assets

None expected: no new package, model, texture, font or paid service.

## Risks

| Risk | Handling |
|---|---|
| A larger object costs more per pixel | resolution caps stay; measured on the RTX 3060; weaker GPUs remain untested until a device is available |
| Real numbers next to an illustrative scene could be read as data in the scene | numbers only in HTML with REAL and the caveat; the scene keeps its caption |
| Fewer amber boxes could hide a caveat | wording kept in full; the main caveat stays at the top; a test lists every caveat |
| More controls in the hero | one rail, one open button, pause and reset; nothing else |
| TBT may stay above 200 ms | pass 8 is measured, and the result reported either way |

## Commands

```bash
npm run check                                    # in apps/web, through the Docker test image
docker compose --profile tools run --rm web-e2e  # end-to-end, accessibility, budgets
bash scripts/docker/verify.sh                    # official run, needs a clean tracked tree
bash scripts/docker/verify.sh --lighthouse       # first and last pass
```

`verify.sh` refuses uncommitted tracked changes, so the official run needs **local commits** on the feature branch.

## Owner decisions

**Approving the plan accepts these defaults:**

| Decision | Default |
|---|---|
| Direction | Concept 1 with Concept 3's editorial language |
| Chapter 5 slider (M-9) | shows real planner values |
| Stops below 1024 px (M-1) | change the scene without scrolling away |
| Meaning of dashed (X5 lineage) | simulated data only |
| Gold on visited stops | replaced by an ink tick |
| `interest-cohort` (G-12) | removed |
| Dataset counts on the landing (G-15) | stay, as published today |
| Local commits on the feature branch | yes; never pushed without asking |

**Need a separate yes, and are not part of this plan:**

1. Push, pull request, merge, or deployment.
2. Rewriting public Git history to remove the two household-keyed sample files.
3. Rate limiting on public scoring (F-09): backend and hosting work.
