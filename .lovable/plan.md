
This is a large multi-part request. I'll break it into 4 shippable phases so you can review and approve. Each phase is independent and can be paused.

---

## Phase 1 — Visual rebrand + compact density

Goal: app feels like the red NET reference (uploaded mockups) — tighter spacing, smaller text/icons, deep red as the primary color, and the new code-bracket logo used everywhere a logo appears.

- **Logo**: save the uploaded red `< >` icon as `src/assets/app-logo.png` (via Lovable Assets pointer). Replace every existing logo/favicon reference: `index.html` favicon + apple-touch-icon, `public/manifest.webmanifest`, splash/login header, bottom-nav center button accent, `ProfileHeader`, `AuthPage`, AI fab, etc.
- **Color tokens** (`src/index.css`): shift `--primary` from current orange to the deep red from the mockup (~`hsl(0 60% 38%)`), update `--ring`, `--accent`, gradients, and dark-mode variants. Keep teal as secondary only. Tweak `--radius` slightly larger to match the rounded square logo aesthetic.
- **Compact density**: introduce a `text-[13px]` body default and a `--space-tight` scale. Reduce paddings/margins across `HomePage`, `FeedEventCard`, `BottomNav`, `ExplorePage`, `ProfilePage`, `LivePage`, `NotificationsPage`. Shrink icon size defaults from `h-5 w-5` → `h-4 w-4` (nav/action icons) and headings down one step. Cards stack closer (no gaps between feed items beyond a 1px divider, IG-style).

## Phase 2 — Image resizer on upload

Goal: any user-uploaded image is auto-resized/cropped to a portrait-friendly ratio so it fits small screens without letterboxing.

- New utility `src/lib/imageResize.ts` using `<canvas>`:
  - Target: max 1080px on the long edge, auto-fit to 4:5 (feed) or 1:1 (avatar) using cover-crop, output JPEG quality 0.85.
  - Exposed as `resizeImage(file, { aspect: "4:5" | "1:1" | "9:16", maxEdge })`.
- Wire into every upload site: `PostEvent` (cover image + slideshow frames), `EditProfilePage` (avatar → 1:1), and the Reels media upload. The existing `src/lib/compress.ts` is extended, not replaced, so existing flow keeps working.
- Show a tiny preview of the resized output before publish.

## Phase 3 — Real live events from multiple sources

Goal: pull verified events from Ticketmaster, Eventbrite, Meetup, PredictHQ (already present), and SerpApi (Google Events) into the same feed, deduped and normalized.

- **Secrets requested** (via `add_secret` after you confirm): `TICKETMASTER_API_KEY`, `EVENTBRITE_API_TOKEN`, `MEETUP_API_TOKEN`, `SERPAPI_KEY`. PredictHQ already configured.
- **New edge functions** under `supabase/functions/`:
  - `fetch-ticketmaster` — Discovery API `/events.json`, normalized output.
  - `fetch-eventbrite` — `/v3/events/search` with continuation tokens.
  - `fetch-meetup` — GraphQL `/find/upcomingEvents`.
  - `fetch-serpapi-events` — `engine=google_events` for local discovery.
  - `fetch-aggregated-events` — fan-out to all of the above + existing PredictHQ + `fetch-sports`, then dedupe by fuzzy title + start-time + location proximity, return a unified `Event[]`.
- **Normalized shape**: `{ id, source, title, description, date, end_date, time, location, lat, lng, category, price, image_url, ticket_link, organizer_name, is_live }`.
- **Caching**: results cached 10 min in a new `public.cached_external_events` table (RLS public-read, service-role write) so we don't hammer APIs on every load.
- **UI**: `HomePage` and `ExplorePage` now consume `fetch-aggregated-events`. A small source badge ("Ticketmaster", "Eventbrite", …) renders on each external card. User-posted events keep priority order at the top.

## Phase 4 — Instagram embeds inside Reels posting

Goal: in the Reels/Live posting flow users can paste an IG post/reel URL; it's stored and rendered as an embedded player on the Reels page only (not in the regular event feed).

- DB migration: add `instagram_url text` column to the highlights/reels table (whichever currently powers `LivePage`); add a `media_kind` enum check `('video','youtube','instagram')`.
- Posting UI: new "Instagram link" tab in the Reels post sheet with a paste field + live preview. Validates `instagram.com/(p|reel|tv)/...`.
- Player: new `src/components/InstagramEmbed.tsx` using IG's official `//www.instagram.com/embed.js`, lazy-loaded once globally. Falls back to a thumbnail+link if the script is blocked.
- Reels feed (`LivePage`) renders IG embeds inline with the same snap-scroll layout; the rest of the app continues to ignore IG-only posts.

---

## Technical details (one section, optional read)

- Icon sizing centralized via a `iconSize` Tailwind plugin token; existing `lucide-react` calls swap `size={20}` → `size={16}` through a codemod (`rg -l 'size={20}' src | xargs sed`).
- Image resizer is pure browser (`createImageBitmap` + OffscreenCanvas fallback to `HTMLCanvasElement`), no extra deps.
- Aggregator dedupe uses `levenshtein < 0.2 * len && |start_ts diff| < 2h && haversine < 1km`.
- All new edge functions are public (no JWT) and listed in `supabase/config.toml` with `verify_jwt = false`.
- IG embed script is appended once on first IG card mount; cleanup unobserves IntersectionObserver on unmount to prevent the prior crash pattern.

---

## What I need from you before building

1. **API keys** — do you have Ticketmaster, Eventbrite, Meetup, SerpApi keys ready, or should I scaffold the functions and stub the missing sources until you add the keys?
2. **Red shade** — use the exact deep red from the logo (~`#8B2A2A`) for `--primary`, or a slightly brighter web-friendly red?
3. **Phase order** — ship Phase 1 (look & feel) first so you can see the rebrand, then 2/3/4? Or all in one go?

Reply with answers (or "go ahead, all phases, use placeholders for missing keys") and I'll start.
