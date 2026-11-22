# Deployment comparison

Terms and prices read on 2026-11-22. They change; re-check before connecting anything.

## 1. What the stack needs (measured)

- **Web**: Next.js 16 server (standalone output). Static analytics pages plus a small BFF.
- **API**: FastAPI + LightGBM image (684 MB). **109 MiB** RAM idle with both models, **124 MiB** after
  three 1,000-row scoring calls. Two model bundles, 536 KB in total.
- **Model bundles** are derived from licensed dunnhumby data (academic use; redistribution not
  assumed). They are not in Git or in any image.
- **Aggregate reports** are committed and public-safe once the allowlisted export (see
  `FRONTEND_ARCHITECTURE.md` §3) drops row-level fields.

## 2. Provider facts

### Vercel Hobby (docs updated 2026-11-12; Terms updated 2026-10-19)

- Terms §4: Hobby is for "personal or non-commercial use"; the Terms do not define commercial use.
- Terms §3: on Hobby, Vercel "may use Your Content to train" its AI/ML models and may share content
  with third parties for their model development. The stated opt-out is in Team account settings or by
  upgrading to Enterprise.
- Vercel may disable or remove Hobby projects "with or without notice"; exceeding limits can lead to
  termination, and Hobby cannot buy extra usage.
- Limits relevant here: functions up to 300 s; 1M invocations and 4 h active CPU per month; 100 GB fast
  data transfer; 5,000 image transformations; one developer seat.

Consequences: only code and allowlisted aggregate data may be deployed there. No row-level samples, no
model bundles, no secrets beyond a backend token. The owner must decide whether an internship training
project counts as personal/non-commercial.

### Render Free (render.com/docs/free, /pricing, /docs/docker)

- Free web service: **512 MB RAM, 0.1 CPU**. Spins down after **15 minutes** without traffic; wake-up
  takes **about one minute**. Render may restart free services at any time.
- 750 free instance hours per workspace per month; when used up, all free services are suspended until
  next month.
- Ephemeral filesystem, **no persistent disk** on free. Docker builds and prebuilt registry images are
  supported; environment variables and secret files (`/etc/secrets/<name>`) are available to Docker
  services.
- Outbound bandwidth counts against the workspace allowance (5 GB on the Hobby workspace).
- "Do not use them for production applications." Regions: Oregon, Ohio, Virginia, Frankfurt,
  **Singapore**.
- Cheapest paid instance: `0.5c-512mb`, **$7/month**, 0.5 CPU, 512 MB, no spin-down.

Consequences: the API fits in memory (124 MiB of 512 MB). Scoring speed on 0.1 CPU is untested; the
laptop needed about 1 s per 1,000 rows on a full core, so the BFF must cap requests to a few records.
Model bundles must be fetched at start-up on every cold start (no disk), from a private location, with
a checksum.

### Selfhost.dev (selfhost.dev/pricing, /projects, /deploy/docker)

- **$5 signup credit**, no card, "limited time"; no expiry date stated. For accounts that never top up,
  servers are deleted when the balance reaches zero (a live project's copy is kept 3 days).
- Smallest project server: **2 vCPU, 4 GB RAM, 40 GB SSD**, about **$0.02/hour** (Cost-Optimized,
  Germany/Finland only). Computed 24×7 cost: $0.02 × 24 × 30 = **$14.40 per 30 days** (the page's
  calculator shows about $14/month); **$43 per 90 days**. The $5 credit lasts about 10 days.
- Locations: Germany, Finland, US East and West, Singapore. **No India location.** Singapore is offered
  only on Regular/Dedicated tiers; no Singapore price is shown.
- Builds a Dockerfile or `docker-compose.yml` on the server; automatic HTTPS on a generated address;
  backups +20%. Runs on Hetzner Cloud; ARM and x86 machines are priced separately, so images must match
  the chosen architecture.
- No free tier after the credit.

## 3. Comparison

| Option | Frontend | FastAPI backend | Free / credit limits | Cold start | Persistent storage | Model bundle strategy | Effort | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1. Vercel + Render Free | Vercel Hobby | Render Free (Docker) | Vercel caps; Render 750 h, suspends at limit | API ~1 min after 15 min idle | None on Render Free | Fetch from private storage + SHA256 at each start | Medium | Viable for a demo **if** O-2, O-3 and O-4 allow it |
| 2. Vercel + Selfhost.dev API | Vercel Hobby | Selfhost.dev Docker | $5 credit ≈ 10 days, then ≈ $14/month | None | Server disk | Copy bundle to the server over SSH, checksum at start | Medium–high | Works, but splits the stack across two providers for little gain |
| 3. Full stack on Selfhost.dev | Same Compose file | Same Compose file | As above | None | Server disk | Copy bundle to the server, mounted read-only exactly as locally | Medium (server upkeep, firewall, updates) | Closest to the local Docker setup; not free beyond ~10 days |
| 4. Full stack on Render | Render web service | Render web service | Two free services share 750 h (≈ 1 always-on service) | ~1 min for each | None | As option 1 | Medium | Weak: two cold starts in series, hours run out |
| 5. Local Docker only | `docker compose up` | Same | None | None | Local disk | Read-only mount (today) | Low | **Verified and lawful today** |

## 4. Recommendation

1. **Now: local Docker only (option 5).** It is the only route that is verified, needs no licence or
   terms decisions, and keeps the model and row-level samples on the laptop.
2. **If a public link is wanted: analytics-only public demo on Vercel Hobby (option 1 without the API).**
   The public build contains code and allowlisted aggregate JSON only. Every analytics page works with
   no backend, so there is no cold start and no model leaves the laptop. The scoring playground and the
   system-health page show "live scoring runs in the local Docker build" instead of a fake result. This
   needs only decision O-2.
3. **If live public scoring is wanted later: add the API on Render Free (option 1) or move the whole
   stack to Selfhost.dev (option 3).** Both need O-3 (model hosting permission) and O-4 (abuse controls:
   server-only token between BFF and API, per-call record cap, rate limit, generic error texts). Render is
   free but cold-starts; Selfhost.dev is always on but costs about $14 per month after the credit.

A deployment is only called successful after the acceptance gate in the master prompt §14.7 passes; no
deployment URL exists yet.
