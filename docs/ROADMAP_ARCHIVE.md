# Dashboard — Roadmap archive

> Sections of `ROADMAP.md` with **no open tasks**, moved here on 2026-10-05 so
> the live roadmap stays short (from 2026-12-31 also the done entries of
> sections still open; docs those name may be gone: see git history).
> Nothing was rewritten. History and rationale
> only: if you reopen one, move it back into `ROADMAP.md`.

## Urgent bugs (audit 2026-07-04, ranked)

Full failure scenarios in the audit; fix top-down. Blockers for extending sync:

- [x] **CRITICAL — guest sign-in wipes local shop list** — fixed 2026-07-04
      in `src/lib/cloudSync.ts`: permanently rejected outbox entries are
      dead-lettered (`dead: 1`) and kept as tombstones that shield local rows
      from pull-deletion and realtime clobber. Offline data survives sign-in;
      it just stays local-only.
- [x] **HIGH — `isPermanent()` drops transient errors** — fixed: explicit
      `classify()` (network/PGRST301 → retry; 42501/23xxx → dead-letter;
      otherwise retry up to 8 tries), transient failure stops the flush to
      preserve per-row ordering.
- [x] **HIGH — guest removal doesn't revoke access** — fixed 2026-07-04
      (`20260704170000_sharing_hardening.sql`): `revoke_area_guest` RPC
      removes membership + rotates `share_token` (old links die); manual
      "♻️ Reset link" in AreaManager. *Backend applied 2026-07-05.*
- [x] **MED-HIGH — `redeem_invite` whitelists arbitrary emails forever** —
      fixed: email normalized/validated, auto-created whitelist rows are
      flagged `auto_whitelisted` and cleaned up on revoke when the guest has
      no memberships left. *Backend applied 2026-07-05.*
- [x] **MED — transfer bucket free-for-all** — fixed: uploads go to
      `<uid>/…`, write/delete policies scoped to own folder (owner keeps
      full control incl. legacy flat paths); guests can no longer touch
      others' files. *Backend applied 2026-07-05.*
- [x] **MED — realtime handler ignores `updatedAt` + pending outbox** —
      fixed in the engine: events for rows with outbox entries are skipped,
      LWW by `updatedAt` where configured; `shop_areas` added to the
      realtime publication (sync_parity migration).
- [x] **MED — `pull()`/`syncNow()` unguarded reentrancy** — fixed: `running`
      guard around the whole flush+pull cycle; pull aborts entirely on any
      failed select (never partial-deletes).
- [x] **LOW — sync effect keys on session object identity** — fixed in
      `App.tsx`: keyed on `session?.user?.id`.
- [x] **LOW — `shop_areas` UPDATE policy missing `WITH CHECK`** — fixed in
      the hardening migration. *Backend applied 2026-07-05.*
- [x] **HIGH (user-reported 2026-07-04) — invited guest can't complete/add
      shop items** — root cause: the two sharing systems were disjoint
      (/sharing wrote only `project_members`; `shop_items` RLS checks
      `shop_area_members`). Fixed in `Sharing.tsx` (client-only, no SQL):
      invite has a 🛒 Shop List toggle that grants the default Groceries
      area; per-area toggles per guest; disabling shop access or removing
      the guest deletes their `shop_area_members` rows; an amber hint
      self-heals guests with shop access but zero areas; all mutations
      surface errors loudly. Existing broken guests: open /sharing and tap
      an area for them (or just re-toggle Shop List).

## Sync parity — every project cloud-syncable

Goal: todo, climbing and habits get the same optional cloud sync as shop-list,
via ONE generic outbox engine instead of three copies of `shopSync.ts`.

- [x] Generic sync engine `src/lib/cloudSync.ts` — done 2026-07-04:
      `createCloudSync({ projectId, tables })`, per-table config (Dexie
      table, remote name, mappers, explicit columns — never `select('*')`,
      optional realtime/updatedAt), dead-letter outbox, guarded cycle, LWW.
      `shopSync.ts` ported onto it (same nine exports, UI unchanged).
- [x] Supabase migration `20260704160000_sync_parity.sql`: `todos`,
      `climb_sessions`, `climbs`, `habits`, `habit_checks`, RLS by
      `is_member()`, realtime incl. `shop_areas`. *Applied 2026-07-05.*
- [x] Wire todo page to the engine (`src/lib/todoSync.ts` — THE reference
      integration; Dexie v5 adds `todos.updatedAt`, backfill-only upgrade)
- [x] Wire climbing to the engine (`src/lib/climbSync.ts`; `data.ts`
      superseded; session delete = one tombstone + local cascade)
- [x] Wire habits to the engine (`src/lib/habitSync.ts`; `habitStore.ts`
      keeps only pure date helpers)
- [x] Owner applied backend 2026-07-05: `npx supabase db push` — verified via
      `migration list`, all five migrations (init, owner_sharing, shop_areas,
      sync_parity, sharing_hardening) live on the hosted project.

## DX — new project in minutes (goal: add a project without doing a lot)

Target: creating a new subproject (with optional cloud sync) takes ONE small
config + one page component, no bespoke sync code. Concretely:

- [x] **Project scaffold recipe** — done 2026-07-04 as `docs/NEW_PROJECT.md`:
      the 7-step kit (registry, route, Dexie table + versioned upgrade,
      `<id>Sync.ts` config, SQL template with `is_member()` RLS + realtime,
      SyncCard mount, owner-only `db push`). Engine-debt principle stated
      in the doc.
- [x] **`docs/NEW_PROJECT.md` checklist** — same deliverable as above;
      linked from CLAUDE.md and WORKFLOW.md.
- [x] **SyncCard/empty-state as drop-ins** — `SyncCard` now takes an
      optional `sync` engine prop (drop-in status UI); `EmptyState` was
      already shared. Every synced page mounts `<SyncCard sync={sync} />`.
- [x] Stretch: `npm run new-project <id> [--synced]` — done 2026-07-04:
      `scripts/new-project.mjs` stamps the page (+ sync wrapper + SQL
      migration with --synced) and PRINTS paste-ready snippets for the three
      manual edits (registry, route, db.ts with auto-detected next version)
      instead of rewriting source files. Generated files compile standalone
      via `db.table()` + two commented casts that the printed TODOs say to
      remove after the real db.ts edit. Verified with a probe project
      (generated, typechecked, removed).

## Project 1 — Dashboard shell (entry point)

- [x] Scaffold Vite + React + TS + Tailwind v4
- [x] Hash routing with shared `Layout` (header, online/offline badge)
- [x] Home page rendering the project registry with live cross-project stats
- [x] Shared components: `Button`, `Card`, `PageHeader`, `EmptyState`, `OnlineBadge`
- [x] PWA: manifest, icons, offline precache (`vite-plugin-pwa`, autoUpdate)
- [x] Placeholder app icons (solid rounded square)
- [x] App icons: dashboard tile motif (generated via ImageMagick from SVG)
- [x] Settings page (`/settings`): storage usage/persistence, sync status, wipe device data

## Project 2 — local-transfer (offline file stash)

- [x] Add files via tap or drag&drop, stored as Blobs in IndexedDB (`db.files`)
- [x] List with size/date, download, delete
- [x] Native share sheet (`navigator.share`) — AirDrop/apps on iOS/macOS
- [x] Persistent-storage request so iOS doesn't evict data
- [x] Online/offline awareness (badge + copy)
- [x] Auto-upload to Supabase Storage when signed in (`src/lib/transferSync.ts`, bucket `transfer`, flat `<uuid>_<name>` paths; `remoteUrl` stores the object path)
- [x] Shareable download links (7-day signed URLs, 🔗 Link button)
- [x] Auto-sync on reconnect + cloud file list with per-device download ("Get on this device")

## Project 3 — shop-list (sharable groceries)

- [x] Route + page; `db.shopItems` schema exists
- [x] Add/check/uncheck items, clear bought (local-first against `db.shopItems`)
- [x] Sync via Supabase table + realtime (`src/lib/shopSync.ts`: Dexie outbox →
      flush on reconnect/foreground, pull remote as source of truth, realtime
      channel; UI unchanged, still local-first)
- [x] **Areas**: the list is split into sub-areas (`shop_areas`, items carry
      `area_id`); sharing is per-area only. Owner sees all areas implicitly;
      guests need a `shop_area_members` row. Invite ways: (1) per-area member
      management in the list (AreaManager), (2) invite link `#/join/<token>` —
      the token is the area's `share_token` (owner-only via `area_share_token`
      RPC); `redeem_invite` lets a new guest self-whitelist for that one area
      (the link IS the invitation — revoke by removing the guest). Migration
      `20260704150000_shop_areas.sql`; local data migrated into a fixed-id
      "Groceries" area that matches the server default.
- [x] Guest sharing: **Sharing** project (`/sharing`, owner-only card on home) —
      invite a guest email, toggle per-project access, remove guests, share the
      app link. Backed by owner-only RLS policies on `allowed_emails` +
      `project_members` (migration `20260704120000_owner_sharing.sql`). The
      owner bypasses membership checks (`is_member()` returns true for owner on
      every project); only guests are granular.

## Infrastructure

- [x] GitHub Actions workflow to deploy `dist/` to GitHub Pages on push to `main`
- [x] Local git repository with initial commit
- [x] GitHub repo: https://github.com/Fora00/dashboard (public — free plan doesn't allow Pages on private repos; owner approved)
- [x] Pages enabled, live at https://fora00.github.io/dashboard/
- [x] **Supabase project**: `undeyznqkmnhgdetpbdk` (https://undeyznqkmnhgdetpbdk.supabase.co),
      CLI as dev dependency (`npx supabase`), config in `supabase/`
  - [x] Auth: email **OTP code** login (not link-click — links open Safari, not
        the installed PWA, on iOS); `allowed_emails` whitelist enforced by a
        `before insert on auth.users` trigger (migration `20260704000000_init_sync.sql`)
  - [x] `project_members(project_id, email)` + `is_member()`/`is_owner()` RLS helpers
  - [x] Storage bucket `transfer` + member-only policies (client upload not wired yet)
  - [x] `shop_items` table with realtime + RLS by membership
  - [x] `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` in `.env.local` and repo Actions secrets
  - [x] Client: `src/lib/sync.ts` (client + OTP auth), `src/lib/useAuth.ts`,
        `src/components/SyncCard.tsx` (sign-in card on shop-list; local mode always works)
  - [x] Backend applied to hosted project (2026-07-04): migration + config
        pushed, whitelist trigger verified live via the auth API.
        To re-apply after changes: `npx supabase db push` (migrations) and
        `SMTP_PASS=<gmail app password> npx supabase config push` (config).
  - [x] Sign-in emails via **Gmail SMTP** (app password —
        revocable at myaccount.google.com/apppasswords). Needed because the
        free tier can't customize email templates with the default mailer, and
        the OTP-code flow needs `{{ .Token }}` in the template
        (`supabase/templates/magic_link.html`). Free-tier gotcha: keep
        `[storage.vector] enabled = false` in config.toml or `config push` 402s.

## Project 4 — todo (generic list)

- [x] Local-first generic todo list (`/todo`, `db.todos`): add, toggle, delete, clear done
- [x] Cloud sync via `src/lib/todoSync.ts` on the generic engine (2026-07-04)

## Project 5 — climbing (progress tracker)

- [x] Sessions (date, location, boulder/lead, notes) + climbs with French/Font grades, sent/attempted (`db.climbSessions`, `db.climbs`)
- [x] Progress: hardest send per month as grade-scaled bars, session/send totals
- [x] Cloud sync via `src/lib/climbSync.ts` on the generic engine (2026-07-04)

## Project 6 — habits (daily tracker)

- [x] Habits with emoji, daily check-off, streak + 14-day dot row, archive/restore/delete (`db.habits`, `db.habitChecks`)
- [x] Cloud sync via `src/lib/habitSync.ts` on the generic engine (2026-07-04)

## Project 7 — book-ideas · Project 8 — boardgame-ideas (idea capture)

Both added 2026-07-05 via the NEW_PROJECT.md kit + generator (first real use):

- [x] `book-ideas` 📖 and `boardgame-ideas` 🎲: title + optional notes per
      idea (tap row to expand, textarea saves on blur), swipe-left delete
      with undo, skeletons, guest-aware empty states, theme-aware. Dexie v6
      (`bookIdeas`) + v7 (`boardgameIdeas`); wrappers
      `bookIdeasSync.ts`/`boardgameIdeasSync.ts` on the generic engine.
- [x] Migrations `20260705100000_book_ideas.sql`,
      `20260705110000_boardgame_ideas.sql` (RLS `is_member()` with
      WITH CHECK, realtime). *Applied 2026-07-05.*
- [x] Generator hardening found by dogfooding: `npm run new-project`
      requires `--` before args (npm swallows flags otherwise — usage +
      docs now say so); double-pluralization of already-plural ids fixed
      (`book_ideass` → `book_ideas`); wrapper filenames now camelCase
      (`bookIdeasSync.ts`, not `book-ideasSync.ts`).
- [x] Owner applied backend 2026-07-05: `npx supabase db push` — verified via
      `migration list`, all seven migrations live on the hosted project.

## Project 9 — yt-declutter — built, then removed (2026-08-08)

Built as a bookmarklet (opus wrote the DOM-hiding script, sonnet wired a
dashboard page around it) to hide YouTube mobile web's Home tab. Abandoned
same day: recent iOS Safari/Chrome silently strip `javascript:`-scheme text
pasted into a bookmark's URL field, so the bookmarklet couldn't actually be
installed on-device. A mature, actively-maintained Safari Web Extension
("UnTrap for YouTube", App Store) already does this properly — persistent,
no re-tapping, 177+ options — for a few dollars. Never worth re-fighting the
iOS bookmark-field restriction to rebuild a worse version of that. Chrome on
iOS has no extension mechanism at all (Apple platform restriction, not a gap
in the build) — no solution, ours or a paid App Store one, covers it.
Registry entry, route, and `src/projects/yt-declutter/` deleted; nothing was
ever pushed to `main`, so GitHub Pages never served it.

## UI & UX improvements

- [x] **Visible sync state** — done 2026-07-04: engine exposes observable
      `SyncStatus` (`getStatus`/`subscribe` + `useSyncStatus` hook; each
      `*Sync.ts` exports `sync` and `useStatus`). SyncCard shows pending
      pill, "Synced Nm ago", and a persistent rose error line derived from
      the dead-letter count (a rejected change can't be un-rejected, so the
      message stays until the tombstone count drops). Wired into shop-list,
      todo, climbing, habits. Nit for later: "Nm ago" doesn't tick on a
      timer, it refreshes on status changes.
- [x] **Guest-aware empty states** — done: signed-in non-owner with an empty
      list sees "ask Francesco to invite you" copy (shop-list: only on the
      no-areas state — an empty shared area is legitimately empty).
- [x] **Undo snackbar** — done 2026-07-04: `Snackbar.tsx` + `useUndoSnackbar`
      (delete runs immediately, in-memory snapshot, Undo re-upserts the same
      ids through the engine — sync flow untouched, works offline). Wired:
      todo delete/clear-done, shop item delete (new — swipe is the only
      per-item delete), clear bought, area delete (area + items), local file
      delete (re-enters upload path). Deliberate exceptions: Settings wipe
      keeps its confirm (no sane snapshot); cloud-only file delete has no
      undo. Known gap: undo is lost if the deleted area was the last one
      (AreaManager unmounts with its snackbar).
- [x] **Swipe-to-delete / swipe-to-complete** — done: `SwipeableRow.tsx`
      (pointer events, 10px horizontal-intent gate, 72px threshold,
      touch-action pan-y so scrolling wins) on shop + todo rows; right =
      toggle, left = delete with undo; buttons kept.
- [x] **OTP sign-in polish** — done: autofocus on email and (on stage flip)
      code inputs, `maxLength`/`pattern` on the code, pasted codes stripped
      of non-digits; `inputmode` + `one-time-code` were already in.
- [x] **SW update toast** — done: `UpdateToast.tsx` hooks `onNeedReload`
      (real API in this vite-plugin-pwa version — verified in
      node_modules), sets a localStorage breadcrumb before the auto-reload,
      shows a passive "App updated ✓" toast after it. Mounted in Layout.
- [x] **Home grid live badges** — done: pill counts on Shop List (unchecked
      items), Todo (open todos), Habits (unchecked today); hidden at zero.
- [x] **iOS install hint** — done: `IosInstallHint.tsx` on Home, iOS-Safari
      + not-standalone detection, dismissal persisted in localStorage.
- [x] **Dark mode** — done 2026-07-05 (really: added a light theme — the
      old dark look is now the `dark:` variant, pixel-identical for dark-
      scheme users; light users get white/slate-50 surfaces, darkened
      accents for AA contrast). Media-query only, no toggle. `color-scheme:
      light dark` + pre-paint background in index.css, dual `theme-color`
      metas. Known accepted gap: PWA manifest splash stays dark (manifests
      can't do media queries).
- [x] **Skeleton loading + consistent offline banner** — done:
      `Skeleton.tsx`/`SkeletonList` on todo, shop-list, habits, climbing,
      local-transfer load states (row-height matched, no layout shift);
      `OfflineBanner.tsx` mounted once in Layout — amber "Offline — changes
      are saved on this device and sync when you're back."

## Infrastructure maintenance

- [x] **CI actions target the deprecated Node 20 runtime** [sonnet] — bumped 2026-09-30 to checkout@v7, setup-node@v7, configure-pages@v6, upload-pages-artifact@v5, deploy-pages@v5; confirm the first run is green and the warning is gone. Original: — every
      deploy since 2026-09-10 emits: "Node.js 20 is deprecated. The following
      actions target Node.js 20 but are being forced to run on Node.js 24:
      actions/checkout@v4, actions/configure-pages@v5, actions/deploy-pages@v4,
      actions/setup-node@v4, actions/upload-artifact@v4." Deploys still
      SUCCEED — GitHub is force-running them on Node 24 — so this is a
      warning, not a breakage, and there is no rush. It becomes a real
      failure whenever GitHub drops the compatibility shim. Fix: bump the
      five action majors in `.github/workflows/deploy.yml` (currently
      `checkout@v4`, `setup-node@v4`, `configure-pages@v5`,
      `upload-pages-artifact@v3`, `deploy-pages@v4`) to their current
      releases, then push and confirm the run stays green — the workflow is
      the only thing standing between a commit and the live site, so verify
      the deploy rather than just the diff. `node-version: 22` in the
      workflow is unrelated and already fine. Effort XS.
      Ref: https://github.blog/changelog/2025-09-19-deprecation-of-node-20-on-github-actions-runners/


## Ideas regrouped or dropped (owner, 2026-11-18)

Dropped: journal and weight (Life and meal diary cover them), habit insights (Life month view), plant care (habits model "every N days"), info vault, voice memos, warranties (low value for the effort). Folded: reading list into Links, packing into shop-list areas, subscriptions + vehicle into one recurring-due engine. Original entries:

- [ ] **📔 Daily journal** [sonnet] — mood + free text per day; pairs with
      habits. Local-only (private). Effort S.
- [ ] **⚖️ Weight / body metrics** [sonnet] — daily weight log + line chart;
      synergy with climbing. Effort S.
- [ ] **📈 Habit insights** [sonnet] — read-only cross-project charts
      (habits × climbing × metrics); no new tables. Effort M.
- [ ] **🌱 Plant care** [sonnet] — per-plant watering/feeding interval,
      "due today" list, streak-style dot row copied from habits. Effort S–M.
- [ ] **🔐 Info vault** [opus if encrypted] — local-only private store
      (documents, emergency contacts); never sync in cleartext. Effort S–M.
- [ ] **🎙️ Voice memos / camera capture** [opus] — capture media straight
      into `db.files`, reusing `transferSync`. iOS media APIs are fiddly.
      Effort M.

Second batch (brainstormed 2026-07-04, later the same day):
- [ ] **🧾 Warranties & receipts** [sonnet] — snap the receipt (Blob into
      `db.files`, reusing `transferSync`), purchase + warranty-end dates,
      "expiring soon" view. Effort M.
- [ ] **🔁 Subscriptions tracker** [sonnet] — recurring bills with next-due
      and monthly-total rollup. Effort S.
- [ ] **🚗 Vehicle log** [sonnet] — fuel fill-ups, maintenance, Italian
      paperwork deadlines (bollo, revisione, insurance) with next-due
      rollup — the subscriptions tracker idea, but for the car. Effort S–M.
- [ ] **📚 Reading / watch list** [sonnet] — `todos`-shaped table with a
      status field + "pick something random" button; couple-shareable.
      Effort S. *Top pick, best value/effort.*
- [ ] **🧳 Packing list templates** [sonnet] — reusable trip checklists,
      shareable. Effort S–M.

## Project 12 — events 📍: done items (moved from ROADMAP.md 2026-11-30, F1)

- [x] **Phase 1: crawler** [opus] — done 2026-09-29, not yet pushed.
      `scripts/events/` (zero deps, run by Node's type stripping:
      `npm run events:crawl`), schema + how to add a source/category in
      **`docs/EVENTS.md`** (schemaVersion 1, additive changes only: a local
      tool outside this repo reads it). Categories/keywords: one file,
      `scripts/events/tags.ts`. Deploy workflow: daily cron `23 4 * * *`
      plus a crawl step with `continue-on-error`. `public/events.json` is
      gitignored (built in CI, about 1 MB raw, 215 KB gzipped, not precached by the SW).
      A failing source keeps its events from the deployed `events.json`.
      Each event has `image` (a URL or null), a full `description` and a short `summary`.
      First run: 861 events after dedup, 62 requests, about 90 s.
      Per source (first run):
      - ludimus: 67, all board games. Detail pages (time, venue,
        image) fetched only for the next 30 days.
      - bibcom-trento: 94 (61 after dedup with comune-trento).
        OpenPA `/opendata/api/content/search`. No images (the API
        gives only an object id). Branch prefix stripped from titles.
      - trentogiovani: 3. OpenPA `/opendata/api/calendar`, the only
        opendata path its robots.txt allows (`/api/` and `/opendata`
        are disallowed). The brief's `/api/opendata/v2` is off-limits
        here and on comune-trento and Verona.
      - volkan: 0, stale. Whole-site iCal `?ical=1`, flagged `mayBeEmpty`.
      - rovereto (eventi.comune.rovereto.tn.it): 11, content/search
        filtered to future dates (the archive of about 1,900 is never paged).
      - comune-trento: 213, OpenPA calendar, 30-day chunks.
      - mart: 71 (exhibitions and events). Umbraco JSON API on
        media.mart.tn.it, found via `__NEXT_DATA__`.
      - bolzano: 292 from Open Data Hub. Mostly no text, venue or
        image; URL `mysuedtirol.info/it/eventi?eventid=…`.
      - verona: 152 from `www.comune.verona.it/opendata/api/calendar`,
        which robots.txt explicitly allows (unlike `/api/` and
        `/content/search`). No images. Heavy: about 5 MB per 30-day chunk,
        about 30 MB per run.
      - **Skipped: visitrovereto.it.** Events Manager REST
        `wp-json/events-manager/v1/events` returns 401, `/events.ics` is
        empty, there is no event type in `wp/v2`, and no JSON-LD. Only
        scraping rendered markup is left.
      Known data quirks: a few sources publish end < start (the pipeline
      drops that end); series with more than 8 dates are folded into one
      all-day record (`occurrences`); keyword noise ("mostra" also means
      "shows"); fuzzy near-duplicates across sources not merged.
- [x] **Watch the first scheduled Actions run** [orchestrator] — DONE 2026-10-09: scheduled runs succeed daily (~15 min), `events.json` served (200). Warnings seen in the 2026-10-08 crawl: `trentinospettacoli` HTTP 400 on page 3 (FIXED 2026-10-09: a WordPress page past the end is now the normal end); `rovereto` is disallowed by robots.txt (respected, keeps its 17 old events); `infinityboulder` and `santachiara` answer the Actions runner with a SiteGround captcha instead of JSON (not worked around on purpose; the first has never produced an event); TriO Desenzano 2026-10-10 still unverified (the official site lists no date; only aggregators do). — after
      push: check the crawl step's summary table in the log and that
      `https://fora00.github.io/dashboard/events.json` is served.
- [x] **Phase 2: `/events` page** [sonnet] — done 2026-09-29, local-only
      (no sync). `src/projects/events/` (`Events.tsx`, `EventCard.tsx`,
      pure `model.ts`, `types.ts` mirroring docs/EVENTS.md). Dexie v12:
      `eventsCache` (last events.json, renders offline), `eventMarks`
      (saved/hidden with an event snapshot, so saved events outlive the
      file), `eventPrefs` (favourite categories, ☆ chip to edit, listed
      first and used as the default filter). Views: All (with an "Open now"
      group for events that started before today) · Open now · Saved; category + city
      chips; show hidden; 60 cards, then "Show more". Card: image, range, venue ·
      city, summary; tap for the full description, the event page, Save/Hide, and
      "To Things" (`things:///add`, `when` = event day or today).
      Scraped `url`/`image` are rendered only if http(s) (`safeHttpUrl`).
      Verified in headless Chrome at 390 px: no horizontal overflow, no
      console errors, filter → save → reload keeps the save.
- [x] **Creative + theatre, no kids, more sources** [opus] — done
      2026-09-29. `tags.ts`: new categories `creative` (hands-on adult
      workshops; art media count only next to laboratorio/corso/workshop)
      and `theatre` (opera included), chosen in tiers (title first, then
      typology, summary, full text); fixed `comic*` matching "comicità".
      New `kids` tag (conservative; the long description can only veto).
      The page NEVER shows kids events (owner: "no kids and family stuff";
      no toggle), but the tag stays in events.json for other consumers.
      Category chips match the primary category OR a tag (`inCategory`).
      `http.ts` honours robots `Crawl-delay` (capped at 30 s).
      Six new sources, all ok on the first run (1,401 events, 86 requests, about 170 s):
      - cultura-trentino (cultura.trentino.it, OpenPA search, Crawl-delay
        10): 467, the whole province. Images are object-id only.
      - rovereto-comune (ViviRovereto, OpenPA calendar): 9. Carries the
        **RAM film festival** (7–11 Oct 2026, category Cinema).
      - zandonai (teatro-zandonai.it, OpenPA class `spettacolo`): 1 for now,
        `mayBeEmpty`. The existing `rovereto` source is really the library
        agenda on the same install; rename its label some day.
      - buonconsiglio (Events Manager `/events.ics`): 12; its
        Adulti/Famiglie categories feed the kids tag.
      - trentinospettacoli (schema.org microdata on the listing): 97, no
        descriptions.
      - tebe (apstebe.org, Teatro comunale di Bedollo; static HTML of a
        Next.js page): 8. Confirmed by the owner as the association they meant.
      Skipped, with reasons in docs/EVENTS.md: visittrentino.info (paging and
      iCal disallowed by robots), muse.it, fondazionemcr.it,
      centrosantachiara.it, artesella.it, museion.it, eventi.unitn.it
      (empty RSS), fablab.unitn.it (Eventbrite), small ceramics studios (no
      feed, or Wix, or robots 500). Facebook and Instagram are never scraped
      (ToS and robots); the alternatives are organisers' own feeds or a manual "add event".
- [x] **Filter modal on /events** [sonnet] — done 2026-09-29. Category and
      city chips and "Show hidden" moved into a bottom sheet
      (`src/projects/events/FilterSheet.tsx`). Page shows only the "Filters · N"
      button plus removable pills. ★ per category sets favourites (the old edit
      mode is gone). New shared **`src/components/Sheet.tsx`**, the repo's
      first modal: native `<dialog>`, bottom sheet on phones, centred from
      `sm:`, closes on Esc, backdrop or ✕, safe-area padded. Reuse it for any future modal.
      Verified in headless Chrome at 390 px.
- [x] Events page polish [sonnet, XS] — done 2026-09-30: sparse folded series (occurrences/span < 0.5, threshold in `isSparseSeries`) leave "Open now" and are listed under an estimated next date ("N dates · next ≈ ven 2 ott"; events.json has no per-date data, exact dates would need a schema change); 80px thumbnail in the collapsed card, big image only when expanded; day headings capitalise only the first letter ("Mer 30 set"). Verified at 390px light+dark. Original: folded
      series (`occurrences > 1`, e.g. weekly game nights) show in "Open
      now" next to real exhibitions; consider listing them per next date
      instead. Full-width 16:9 images make the list long on iPhone, so
      consider a thumbnail layout. `capitalize` on the day headings also
      capitalizes month names ("Mer 30 Set").

<!-- Moved from ROADMAP.md 2026-11-30 (F1): sections with no open tasks. -->

## Adaptive layout: phone / iPad / Mac (analysis 2026-10-08)

Analysis only, nothing built. Rule of thumb: **capture on the phone stays
simple; planning and reading on iPad/Mac earns complexity.**

State today: every page lives in one centred column (`max-w-3xl`, 768 px) on
every device; only five `sm:` breakpoints exist (Home 2-col grid, Sheet turns
from bottom sheet to centred panel); no `md`/`lg`/`xl`; keyboard handling in 4
files; no hover/pointer-specific styling. On a Mac window or iPad landscape
(1180 px+) that is a narrow strip with dead space, and every project is a
round trip through Home.

Principles: layout driven by **width, not device** (iPad Stage Manager and Mac
windows resize; breakpoints md 768 / lg 1024 / xl 1280, container queries for
components); one component adapts, no per-device forks; `hover: hover` /
`pointer: fine` for hover and shortcuts; touch targets stay 40 px; local-first
and offline unaffected; test at 375 / 820 / 1180 / 1440 px. Layout prefs
(sidebar collapsed, view mode) persist per device like `dashboard:home-order`.

### Worth it, in order of value per effort

- [x] **UI1 App shell** [sonnet, M] — from `lg`: persistent left sidebar
      → done 2026-10-08: sidebar from lg (1024px), collapsible rail (`dashboard:sidebar-collapsed`), narrow/wide content per project, skip link, nav landmark; seen in screenshots at 375/820/1180/1440. Owner choices still open: sidebar keeps the fixed registry order (not "most used"), and a hidden project you open shows no sidebar entry. Not built: phone bottom tab bar (not requested). Follow-ups: `new-project` should emit `layout`/`--layout`; sidebar sync-pending indicator.
      (starred projects first, then the rest, plus sync/online status), wider
      content area; below `lg` the current header. Per-page max width: read /
      capture pages (todo, shop-list, habits, climbing) stay narrow; dense
      pages (events, life, meal-diary, sharing) use the full width. Phone: a
      bottom tab bar with the starred projects so you stop going via Home
      (decide with the owner). Benefits every project at once.
- [x] **UI2 Events master-detail** [sonnet, M-L] — the densest, most-used
      → done 2026-10-08: lg+ filter rail | list | sticky detail panel, keyboard Arrow/Home/End/Esc, shared FilterPanel/EventActions/EventBadges; below lg unchanged. Screenshot-checked with a real crawl fixture at 375/820/1180/1440 + dark; not tested on a real iPad/Safari. Open: week/month grid view, `/` to focus search and shift-click multi-select (UI5), some rail labels truncate at 1180.
      list. `lg`+: filters as a permanent left rail (no sheet), list in the
      middle, selected event detail (image, map link, add-to-calendar, marks)
      on the right; optional week/month grid view. Phone: unchanged (list +
      filter sheet). Reuse `EventsList`/`FilterSheet` content.
- [x] **UI3 Life week dashboard** [sonnet, M] — the owner's weekly ritual and
      → done 2026-10-08: week 2 cols at lg / 3 at xl, chart aside, import side by side, History chart beside list. Not seen: the Food section with meals, narrow widths of Import/History at 820/1440 only generated. No separate recap card (WeekRecap stays in Sunday/History).
      the richest data. `lg`+: 2-3 columns (focus + trackers | tasks + check-ins
      | recap + History chart with hover readout); import screen shows plan
      JSON and preview side by side. Phone stays one column (daily taps).
- [x] **UI4 Home "Today" panel** [sonnet, M] — a live summary above the grid:
      → done 2026-10-08: `TodayPanel` (habits, todos, next 3 cached events, Life for the owner, pending sync from `db.outbox`), toggle `dashboard:home-today`, grid 2/3/4 columns. Not seen on screen: the owner-only Life card and the Sync card (no session).
      habits due, next events, Life focus of the day (owner only), pending
      sync state; from `lg` the project grid goes to 3-4 columns. Pure Dexie
      reads, works offline.
- [x] **UI5 Mac pointer + keyboard** [sonnet, M] — `⌘K` jump to project /
      → done 2026-10-08: `useHotkey` + one list `shortcuts.ts`; `⌘K`/`Ctrl K` command palette (fuzzy, accent-aware, also a header button below lg), `?` help sheet, `[` collapses the sidebar, a hidden project you open shows in the sidebar; `/` focuses search and `n` adds on Events/Links/Todo/Shop List/Habits; Events `j`/`k` and shift-click range select; Local Transfer drops files anywhere on the page. Scripted browser checks at 1440 passed. Not done: drag-to-reorder Life tasks (they come from the imported plan: reordering would rewrite the plan, needs a decision), dark-mode shots of the page hints. Known nit: on `/todo` signed-out the email input autofocuses, so plain `?`/`[` are ignored there (`⌘K` still works); consider not autofocusing it. Follow-up: component tests need a render setup (UI palette, sidebar, Today panel).
      search events, `/` focus search, `n` new item, `j`/`k` list navigation,
      `Esc` closes (native `<dialog>` already does), hover affordances behind
      `hover: hover`; drag-and-drop files onto Local Transfer; shift-click
      multi-select in Events; drag to reorder Life tasks.
- [x] **UI6 Cheap grids** [sonnet, S] — Links, Trips, Book/Boardgame ideas:
      → done 2026-10-08: Links/Trips/ideas 2-3 columns, Meal Diary sticky trends beside the list, Sharing two columns. Not seen: the Sharing owner layout (needs a session), an expanded row inside a grid cell, ragged idea-card heights.
      `grid-cols-2/3` on `md`/`lg`; Sharing: guests | projects two columns;
      Meal diary: day list beside the trends chart.

### Not worth it

shop-list, todo, habits, climbing logging and local-transfer are used one-
handed on the phone, in a shop or at a crag: keep them single-column with big
targets; at most centre them in the wider shell. No per-device code paths, no
iPad-only gestures, no separate "desktop app".

### Device view

- **Phone:** capture and check, one hand, bottom sheets, FAB, safe areas.
  Only change worth making: bottom tab bar (UI1).
- **iPad:** portrait ≈ phone with more width (2-col grids), landscape = the
  Mac layout. Keep 40 px touch targets because it is often touch-only; allow
  Stage Manager window resizing (width-driven layout covers it).
- **Mac:** installed from Safari (Add to Dock) or a browser tab; sidebar,
  master-detail, keyboard, hover, drag and drop. Highest ceiling, lowest risk
  to phone use because it sits behind `lg:`.

Risk: more states to test and no React component-test setup exists. Add a
Playwright/screenshot smoke at the four widths with UI1, or verify manually
with the browser tooling. Order: UI1 -> UI2 -> UI4 -> UI3 -> UI5 -> UI6.
Needs an owner answer first: which devices do you really use for Events
and Life (desk Mac, iPad on the sofa)? That decides UI2/UI3 priority.

## Life Engines (owner, 2026-11-01, handoff from ~/life)

Monthly audit of seven life areas (physical-health, emotions, mind,
relationships, career, money, environment), scored 1-10, one lead engine per
month, iceberg sheet per engine. Lives in Life → Month only; Habits, Today,
Week, Board and the habit model are NOT touched. Defaults for the open
questions (owner may override): (a) Month view only; (b) scores stay editable
after the month ends; (c) whys show in the sheet only, never in the export.

- [x] **EN1 Engines audit in Life → Month** [opus, M] DONE 2026-11-01 (migration
  pushed, types regenerated) — Dexie table
  `lifeEngines` keyed `${month}:${engineKey}` (version bump + upgrade test),
  synced via `lifeSync.ts` + owner-only `life_engines` migration, seven cards
  (score stepper, previous score + trend, lead toggle), iceberg sheet, `##
  Engines` in the month export (counts + lever only), documented in
  `.claude/commands/month.md`. Unit tests + one e2e smoke. No personal text.
- [x] **EN2 Engine tag on habits** DONE 2026-11-01 (single tag = one of the 7
  engines; migration pushed, types regenerated) —
  (owner, 2026-11-01) every habit, existing and new, can carry one engine key
  (optional field `engine` on `habits`, nullable column + migration, picker in
  HabitForm, existing habits untagged until he tags them). Engines audit shows
  the habits of each engine; export gets per-engine habit counts. Questions for
  the owner first: one tag or several? tag = the 7 engines or free labels?

- [x] **EN3 Board: two lifeboards** DONE 2026-11-01 (forever + experiments by
  `kind`, lifetime, legend grouped by engine) — (owner,
  2026-11-01) in Board, two categories of view: a "lifetime board" with squares
  (one square per period, per habit/engine) and the same for experiments.
  Open questions for the owner when we reach it: what is one square (day, week,
  month)? lifetime = from first log, or a fixed span? experiments = the habit
  cycles, or a new thing? grouped by engine?

- [x] **EN4 Habits import link** DONE 2026-11-01 [opus, M] — (owner, 2026-11-01; freeze of
  30/10 on Habits features lifted by the owner for THIS feature only) a script
  reads `~/life/_sync/habits-plan.json`, prints a `#/habits/import?d=…` link;
  the page previews creates (`+ new`) and updates (before → after, merged onto
  the existing habit by name), applies only on tap via `addHabit`/`updateHabit`,
  idempotent, never archives/deletes, never touches checks. Copy the streaks
  link (`scripts/life-streaks-link.ts`, `streaksLink.ts`, `LifeStreaks`). Spec:
  `~/life/_sync/handoff-dashboard-habits-import.md`. No schema change.

## From Things: project "Dashboard roadmap" (imported 2026-11-18)

Owner's capture list in Things. Things is the inbox; once a to-do
is here it is tracked here. Re-read Things before the next import (owner reorganizes it often).

- [x] TH1 **Daily habits: every past day shows its state** [sonnet, S] (Things: "Abitudini **DONE 2026-11-18** inside HB2 (`displayCell`; missed = light rose ✕; legend row "Missed, not marked").
      automaticamente skippate se non fatte e sono giornaliere"; decided 2026-11-18).
      Owner: a past day of a daily (`target` 7, direction `do`) habit is never blank: missed
      shows as missed (✗), skip shows as skip; **blank only for today**. Stats do NOT change
      (`habitStats.ts` already counts an empty past day as a miss, skip as neutral): this is
      display only, derived, no schema/sync change. Not before the habit started (`createdAt` /
      `cycleStart`) nor after `cycleEnd`/archive. Apply everywhere day cells are drawn: Habits
      page week view + calendar, Life → Habits (`HabitsLiveSection`, `HabitRecap`), Life month
      view. Accept: a test on the derived state (empty past day → 'fail'-looking, today → blank),
      screenshots iPhone width light/dark, `npm run check` + build green.
- [x] HB1 **Vacation for one habit** DONE 2026-11-18. Owner: from day X to day Y
      the habit is always a rest day ('skip') with a reason (default 🏖 Vacation, any rest reason),
      whatever the days held before (confirm if some had a state). Future days allowed; "Clear
      these days" empties the range. `setRestRange` / `daysInRange` in `src/lib/habitSync.ts`
      (max 92 days, one upsertMany, synced like any check), `VacationForm` in `HabitDetail.tsx`,
      reason `vacation` in `REST_REASONS`, 4 tests in `habitSync.test.ts`. Audit fixes: planned future
      rest days don't lower the current period yet (`habitRecapData.ts`), the overwrite warning
      counts stored checks only, the calendar browses up to 3 months ahead.
- [x] HB2 **Life → Habits identical to the Habits page** [opus, M] (owner, 2026-11-18). Plan (audit **DONE 2026-11-18** (useHabitDays/deriveHabitDays, HabitsPanel + HabitSheets, Habits.tsx 570→105 lines; Life shows the same panel, defaults to the week tab; reasons kept on re-pick; e2e `habits-panel.spec.ts`). End day = archive day, or cycleEnd only when the verdict is closed.
      2026-11-18, habits + life agents agree), in order:
      a. `habits/useHabitDays(today)` hook: habits, checks, states/notes/counts/slips, boardData,
         wins. Replaces 6 copies of the derivation (Habits.tsx:56-79, HabitsLiveSection:25-36,
         MonthView:163-189 and 259-261, liveHabitRatios x2) and the extra live queries. [sonnet, S]
      b. `HabitsPanel` (tabs today/week/month/board, tiles, legend, archived) + `HabitSheets`
         (slip, pick-reason, reset, detail; one `useHabitSheets` reducer) moved out of Habits.tsx.
         Habits.tsx keeps header, SyncCard, New/Rules, hotkeys (~120 lines). Life =
         `<CollapsibleSection><HabitsPanel viewKey="life:habits-view"/></CollapsibleSection>`.
         Week/month tabs interactive on BOTH pages (today the Habits page week tab shows no counts
         or slips). No more `navigate('/habits')` from Life (a slip tapped in Life is lost today).
         `useToday()` on both (Habits.tsx:51 goes stale after midnight).
      c. `onSetDay` carries a reason; re-picking a day keeps its note (today `setDayState` wipes
         it: a 🏖 Vacation day changed from the picker loses "vacation").
      d. TH1 inside it: pure `displayCell` in habitDayStates.ts (stored state / future / today
         blank / before start / after end / daily `do` habit past empty → `missed`), one
         `habitStartDay`/`habitEndDay` (3 versions disagree today), `missed` in STATE_CELL,
         CELL_STROKE, HabitLegend; used by buildRecap, HabitRecap, tile weekCells, HabitDetail.
      e. MonthView's habits card reuses the panel read-only. Accept: same e2e flow on `#/habits`
         and `#/life` (tap, hold → reason, open detail); check + build; iPhone screenshots.
- [x] TH2 **Refactor: general audit** DONE 2026-11-18 (7 read-only agents). Result: the section
      "Audit 2026-11-18" below. Step 2 (owner picks, one at a time) lives there.

## Measured habits 📏 (owner, 2026-11-22)

"Non estendere telefono" (avoid habit) reads as kept whenever the owner forgets to mark a slip,
which is exactly the days they scroll. Owner wants the habit **verified from data**: the screen
time entered in the Sunday check (Life week, `screen-avg` / `screen-total`, `model/screenTime.ts`)
gives a daily average for the week; over the limit = the week failed. Phone only for now (steps,
weight later, same field). Unentered = **unverified**, never counted as a success.

- [x] M1 App-limits-verified habit [opus, M], done 2026-11-22 (migration 20261122120000_habit_measure pushed + db:types; 1558 tests, build green; UI not browser-checked; Lifeboard and tile streak stay ticks-only on purpose; limits plan in ~/life/_sync/habits-plan-app-limits.json, apply by link after deploy) (redesigned 2026-11-22: the habit is "don't press
      extend 15 min" on iOS app limits — Tinder 10, YouTube 40, Reddit 20, Instagram 15, Hinge 10,
      Baba Is You 30 min/day): `Habit.measure?: 'app-limits'` + `measureLimits?: {app, minutes}[]`;
      migration `measure text` + `measure_limits jsonb`, `habitSync.ts` mapping. From the Sunday
      top-apps answer (`parseApps`, weekly minutes): per limited app, min extensions =
      max(0, ceil((weekly - 7×limit) / 15)); week slips = max(manual ticks, verified sum), then the
      normal grace rule. No top-apps answer = unverified (never a success). Manual ticks stay.
      HabitForm: "Verifica: a mano / limiti app" + app/minutes rows. Recap, tile, week + month
      exports show manual vs verified and which apps went over. Offline/signed out (Dexie only).
      Also: the Sunday top-apps question always shows a locked row per limited app (minutes
      required, 0 ok; apps cap 7 + limited apps), and the habits plan import accepts `measure` +
      `measureLimits` so the orchestrator can set limits by link (owner added Bumble 10 min).
      Habits with `measure` carry a "complessa" tag (tile, list, detail, export bracket) and
      HabitDetail gets a per-app view (limit, weekly minutes vs 7×limit, min extensions, recent weeks).
- [x] M2 Habit detail route [opus, M], done 2026-11-22 (1571 tests, build, e2e habits/offline 10/10 desktop+iPhone, dev demo driven headlessly: chips ✓ ≥3✕ ✓ ?; demo has a complex habit + Sunday apps weeks; owner review round: shared HabitOverview block = tiles + week bars + calendar in BOTH sheet and page, measured habits use verified weeks only, week chip per row for every habit, Vacanza in the sheet, experiment recap in the sheet, limits view collapsible; 1582 tests, e2e 12/12) (after M1; owner 2026-11-22): every habit, simple or
      complex, gets a page `/habits/:id` (route in App.tsx, HashRouter, works offline/signed out,
      unknown id → back to /habits). The page = overview (stats, month calendar with day states,
      suggestions, recap) + granular management (rest ranges, archive/delete, per-measure view and
      editors such as M1's AppLimitsView / limits editor, keyed on `measure`). The sheet opened
      from a tile shrinks to the basics (name, emoji, target/grace, quick day state) plus an
      "Apri dettaglio" link. Today's `HabitDetail` sheet (via `HabitSheets.tsx`) is the source to
      split. Back button returns to /habits; 40px targets, safe areas.
      Owner 2026-11-22: the sheet has too much, the month calendar above all → calendar moves to
      the page. For a measured habit the calendar must reflect the data: unticked days of a week
      are not auto-"kept" (neutral "da verificare" until the week has a Sunday apps answer), and
      each week row carries a week chip (✓ / "≥N estensioni" ✕ / ?) from `habitMeasure.ts`,
      since proven extensions can't be placed on a specific day.
- [x] M3 Habit page polish [sonnet, S], done 2026-11-22 (1582 tests, build, habits e2e 5 specs desktop+iPhone; page/sheet/form/calendar/legend in Italian incl. shared rest/miss reason labels, so Life exports now carry Italian reasons; legend shows "da verificare" + week chips via shared classes in habitStates.ts; HabitsPanel `recapOpens` prop, /habits recap opens the page; kept English: Engine, New habit dialog, Close, error toasts, week/month recap strings, slip/reset sheets, HabitRules) (from M2): Italian for the remaining English on the page
      (Numbers, calendar state picker, Vacation, form labels); ⋯ aria-label "Scheda rapida per X"
      (update `e2e/habits-panel.spec.ts`); `HabitLegend` gets the "da verificare" cell and week
      chips; optional: HabitRecap "Open" on /habits goes straight to the page (sheet stays in Life).

## Habits views 🗂️ (owner, 2026-11-25)

"Ci serve una vista per le habits che stanno per scadere. Una vista recap diviso per categorie
delle habits presenti, passate e future." One at a time: V1 first, then V2's questions.

- [x] V1 Scadenze tab [orchestrator, S], done 2026-11-25 (1610 tests, build, e2e
      `habit-expiring.spec.ts` + habits specs 6/6 desktop+iPhone): fifth tab "Scadenze" in
      `HabitsPanel` (so /habits AND Life → Habits) with an amber count; lists active habits whose
      `cycleEnd` is within 14 days (`EXPIRING_WINDOW`) or past it with no verdict, overdue first.
      Row: engine · giorno N/M · weeks hit in the cycle (not for measured habits), "finisce tra N
      giorni" + date or "scaduta da N giorni · dai il verdetto"; tap opens the habit (page on
      /habits, sheet in Life). Pure logic `habits/habitExpiry.ts` (+ test), UI `HabitExpiring.tsx`.
      Tabs now scroll (flex track) instead of a 4-column grid.
- [x] V2 Categorie tab [orchestrator, M], done 2026-11-25 (1614 tests, build, e2e habits +
      offline 14/14 desktop+iPhone; owner answers: new tab, all four row details, past =
      archived or verdict 'closed'): sixth tab "Categorie" in `HabitsPanel`, every habit (archived
      and planned too) grouped by engine in ENGINES order, then "Senza engine"; header counts
      "N in corso · N future · N passate"; per phase rows with dates (start → end, or "dal …"),
      present = giorno N/M + weeks hit in the cycle + verdict if set, future = "inizia tra N
      giorni", past = verdict or "archiviata" + weeks hit up to the end. A cycle past its end with
      no verdict stays "in corso" (and shows in Scadenze). Pure logic `habitCategoryGroups.ts`
      (+ test, `cycleWeeks` shared with Scadenze), UI `HabitCategories.tsx`. Measured habits skip
      the weeks figure (ticks only). Not eyeballed in a browser beyond e2e.

<!-- Moved 2026-12-14 (F1): fully-done sections. Two owner device checks inside were never confirmed: per-project home-screen icons (Icons) and turning sync off for Life (Sync opt-in). -->

## Project 10 — links (shared link stash)

Added 2026-09-10 via the NEW_PROJECT.md kit (hand-written from the
`book-ideas` reference rather than the generator — the read flag and the URL
helpers made a copy cleaner than a stamp-and-edit).

- [x] `links` 🔗 (`/links`): paste a URL, it saves with an editable title
      (defaulted to hostname + path) and optional notes; tap a row to expand
      (title input + notes textarea, save-on-blur-if-changed, 🔗 Copy and
      ✕ Delete), ↗ opens in a new tab, ○/● toggles read. Swipe right =
      toggle read, swipe left = delete with undo. Unread sorts first,
      newest-first within each group. Home grid shows an unread badge.
      Dexie v8 (`links`), wrapper `src/lib/linksSync.ts` on the generic
      engine; shared with guests through /sharing + `project_members`.
- [x] URL handling is deliberately offline-only: `normalizeUrl()` in
      `linksSync.ts` trims, prepends `https://` when there's no scheme, and
      validates via `new URL()` + an http(s)-only protocol check — it never
      fetches the page for a real title (must work offline, and cross-origin
      fetches are CORS-blocked anyway). The protocol check is load-bearing:
      the URL is rendered straight into an `<a href>`, and it rejects
      `javascript:` (all casings, with and without `//`), `data:`, `file:`
      and `ftp:` — verified against those cases 2026-09-10.
- [x] First project to ship the roadmap's parked "no length limits on
      user-entered text" fix as a *new-project default* rather than a
      retrofit: `maxLength` on url/title/notes (2000/300/2000) mirrored as
      `check (char_length(...) <= N)` constraints in the migration, so a
      client bypass can't blow past it server-side. Worth copying into
      `docs/NEW_PROJECT.md`'s SQL template — see the follow-up below.
- [x] Migration `20260910120000_links.sql` (RLS `is_member('links')` with
      WITH CHECK, realtime publication, length checks). *Applied by the
      owner 2026-09-10* — verified via `migration list` (local+remote) and
      by reading the hosted schema back, which returns the `links` table
      with all seven columns.
- [x] `src/lib/database.types.ts` hand-edited with the `links` block (the
      typed client won't compile without it), then replaced 2026-09-10 by
      the real generated file via `npm run db:types` after the push — the
      generated `links` block matched the hand-written one exactly. The
      same run also picked up a codegen change from a newer CLI (added
      parentheses in the `Tables<>`/`TablesInsert<>` helper generics),
      unrelated to this project. Build + lint green after.

### Tags (added 2026-09-10, same day)

- [x] Per-link tags + a tag filter bar. `LinkItem.tags: string[]`, Dexie v9
      with `links: 'id, read, createdAt, *tags'` — the **first multiEntry
      index in this db** — plus a backfill `.upgrade()` setting `tags = []`
      on the v8 rows that already existed. Tags normalize to lowercase,
      whitespace-collapsed, deduped via `normalizeTag()` in `linksSync.ts`
      (single source of truth for UI and mutations); caps are 10 tags x 30
      chars, mirrored in SQL.
- [x] UI: tag chips with a 40px ✕ in the expanded panel, an add-tag input
      committing on Enter *and* blur backed by a `<datalist>` of tags
      already in use (kills near-duplicate drift), up to 3 dim chips + `+N`
      on collapsed rows, and a frequency-sorted horizontal filter bar.
      **Filter semantics are AND** (a link needs every selected tag) — a
      one-line change to OR if that turns out wrong in use. Selected chips
      are distinguished by fill *and* a ✓ glyph, never colour alone;
      `border-2` on both states so toggling causes no layout shift.
      "✕ Clear" sits FIRST in the scroll row so it can't scroll out of
      reach on a phone, and the bar renders while a selection exists even
      if its tags are gone — otherwise the filter could get stuck on with
      no way out. Filter state is component-only, never persisted.
- [x] Two data-loss guards worth keeping (both in `linksSync.ts`):
      `toRow` sends `l.tags ?? []` because a row queued in the outbox under
      v8 has no `tags` — the Dexie upgrade rewrites the `links` table, not
      queued outbox payloads, so the first flush after upgrading would
      otherwise push `undefined` into a NOT NULL column and dead-letter the
      entry. `fromRow` uses `r.tags ?? []` so a null from the server never
      reaches the multiEntry index.
- [x] The v9 backfill was **executed, not assumed**: the builder drove the
      real `db.ts` against `fake-indexeddb` (installed `--no-save`, removed
      after; `package.json` untouched), created a genuine v8 database with
      an untagged row, reopened at v9 and asserted the backfill, the
      normalizer cases, the caps, the `*tags` index and the AND filter.
- [x] Migration `20260910140000_links_tags.sql` — *applied 2026-09-10*
      (owner explicitly authorised the orchestrator to run `db push` +
      `npm run db:types` for this one; the CLAUDE.md rule still stands as
      the default). `migration list` shows all nine local+remote, and the
      regenerated types carry `tags: string[]`. Adds the column
      plus `links_tags_max_count` and `links_tags_max_length`. The
      per-element check calls an IMMUTABLE helper
      (`public.links_tags_within_length`) because a CHECK can't contain the
      `unnest` subquery it needs. The orchestrator briefly replaced this
      with `char_length(array_to_string(tags, ','))` to avoid the extra
      schema object, then reverted: **array_to_string is only STABLE**
      (it calls the element type's output function), which is exactly why
      indexing it errors, so it has no business inside a CHECK. Known minor
      wrinkle, accepted: a CHECK calling a user-defined function is a
      `pg_dump`/`pg_restore` ordering hazard if data is restored before the
      function exists — not a concern on Supabase's schema-then-data path.
- [x] **Tag rename/merge** [sonnet] — done 2026-09-30: `renameTag` in `linksSync.ts` (one Dexie transaction, `upsertMany`, merge by dedupe), `ManageTagsSheet.tsx`, Undo, the selected filter follows the rename; 21 headless checks + browser at 390px. Original: — `normalizeTag` + the datalist prevent
      most drift, but there's no way to fix `readng` → `reading` once it's
      on several links. Effort S.

Follow-ups this project surfaced:

- [x] **Bake length caps into the new-project templates** [sonnet] — already done (found 2026-10-07): `scripts/new-project.mjs` and `docs/NEW_PROJECT.md` carry `maxLength` + `char_length <= 300`. Original: — the
      `links` migration and page carry `maxLength` + `char_length` checks,
      but `docs/NEW_PROJECT.md`'s SQL template and
      `scripts/new-project.mjs` still stamp uncapped `text` columns and
      uncapped inputs, so project 11 will start unprotected again. Copy the
      pattern from `20260910120000_links.sql` + `src/projects/links/Links.tsx`
      into both. Effort XS. Partially retires the parked "No length limits
      on user-entered text" item for *future* projects; existing projects
      still need the retrofit.
- [x] **IDN links display as punycode** [sonnet] — DONE 2026-10-09 (`src/lib/idn.ts`, display only; stored URL unchanged). — `defaultTitle()` and the
      page's `hostname()` helper both show `new URL().hostname`, which is
      punycode for non-ASCII domains (`https://例え.jp/パス` titles as
      `xn--r8jz45g.jp/%E3%83%91%E3%82%B9`). Cosmetic only, and the title is
      user-editable, so it's a papercut not a bug. Fix would be
      `decodeURIComponent` on the path plus an IDN-aware host display.
      Effort XS. Low priority.

## ▶ Resume here (session paused 2026-09-30, usage limit)

State: everything up to the "Come" filter is committed; the last push to
`main` was `229d77b` (error boundary, events polish). Commits after it are
LOCAL until the owner pushes: quick actions on the card, template caps,
`.ics`, links tag rename, filters/search, format tags, "Come" section.
Then, in order:

1. **Categories done 2026-09-30** [opus]: `food` (Cibo e vino, 196), `tours`
   (Visite, 112), `outdoor` (47); `other` 537 -> 173; crawl-time drops
   (professional training 26, civic notices 6, spectator sport 7, listed in
   the crawl summary); concerts/theatre keyword gaps; the `kids` false
   positive on garda-veneto typologies fixed. Follow-ups [sonnet]: rename
   "Festivals & food" (now confusing next to "Cibo e vino"); pick one label
   language (new labels Italian, old English); title-beats-typology for
   concerts typed "Teatro" (Michielin); wellness/community courses in
   `other` could get social tags; page not re-checked in a browser after the
   category change.
2. **Push** (owner asked for one push at the end of the batch) — done at the
   end of 2026-09-30 if the next line says so; then watch the Deploy run.
3. **Spot pass + visitrovereto** — queue item 10 in Project 12. Festa della
   Castagna, Castione di Brentonico is DONE (Sun 18 Oct 2026, in spot.json,
   area trentino, Spot badge; only one day verified). Still to do: other
   autumn festivals,
   Bologna/Torino/Milano/Ferrara big events, Milan Games Week / Miart if
   the dates can be verified, then a visitrovereto.it adapter only if the
   markup is reliable.
4. **After ~10 Oct 2026:** check the Zandonai and Filarmonica seasons
   arrived (Project 12, "Watch after ~10 Oct").
5. **Owner on the iPhone:** "Send to Things" from the installed PWA, the
   `.ics` share sheet, the collapsed-card Save/Hide/Share, error boundary in
   dark mode.
6. Rest of the events queue (Project 12): "new since last visit" badge, group
   repeats with the same title, sorting inside a day, travel time, owner-only
   sync of saved/hidden, saved events in the Sunday Life plan.
7. Unchanged backlog: canceled to-dos in Things, sync of `starred`, code
   splitting, `cloudSync` tests, dead-letter recovery UI, IDN links,
   accessibility pass.

Session conventions worth keeping:
- The owner works **one thing at a time**: ask one question per turn,
  about the current feature only.
- `~/life` never leaves the Mac. Life data may sync owner-only.
- `.claude/` is gitignored. `/settimana` lives only on the owner's Mac.
- The Supabase free tier auto-pauses after about a week idle
  (`status: INACTIVE`). The owner restores it, then runs `db push`.

## Icons: app icon and per-project icons (proposal 2026-10-08)

The owner uses the app on iPhone, iPad and Mac for every project, wants a
better app icon and a small custom icon per project (projects get created
over time, so it must be part of the registry, not hand work). Preview page
with the options was built locally (not published).

- [x] **IC1 Per-project icon + colour in the registry** [sonnet, S] — add
      → done 2026-10-08 from the owner's picker choice (`scripts/icons/choice.json`): 5 areas with a base colour (utility grey, casa red, organizzazione green, sport sky, svago amber), per-project Lucide icon + sub-colour, `ProjectIcon` solid tile with the sub-colour dot, Home grouped by area (toggle `dashboard:home-grouped`, default on; starred in their own section on top), `new-project --area --icon --color`. Not yet looked at in a browser.
      `icon` (Lucide name, inlined SVG, ISC licence, no CDN, works offline) and
      `color` to `ProjectMeta`; `emoji` stays as the fallback and for shared
      text. A small `ProjectIcon` component (tinted tile) used by Home,
      Settings, Sharing; `scripts/new-project.mjs` + `docs/NEW_PROJECT.md` ask
      for the icon and colour so new projects get one. Recommended style:
      coloured icon on a light tile (b); solid tile with a white icon (c) for
      per-project install icons. Mapping proposed: local-transfer folder-sync,
      shop-list shopping-cart, todo list-checks, climbing mountain-snow, habits
      circle-check, book-ideas book-open, boardgame-ideas dice-5, links link,
      trips plane, events map-pin, meal-diary utensils, life compass, settings
      settings, sharing users.
- [x] **IC2 New app icon** [owner decision, then sonnet XS] — pick one of the
      → done 2026-10-08: owner picked B (Hub). SVG favicon, 192/512, dedicated maskable 512, full-bleed apple-touch-icon, 14 project tiles, manifest shortcuts (Events, Life, Todo, Shop List). Regenerate with `scripts/icons/build-icons.mjs` (README there).
      four drawn directions (A bento, B hub, C 3x3 grid with one lit tile, D
      tile monogram "D") or keep the current 2x2; export 192/512, maskable
      (dedicated safe-zone version), 180 apple-touch-icon, add to the manifest.
- [x] **IC3 Project colour as accent** [sonnet, M] — the project colour tints
      → done 2026-10-08: `--accent` (area) / `--accent-2` (project) from Layout per route; header line, title marker, primary Button, selected Chip, focus rings; AA text colour per area colour (tested). Open follow-ups: inputs and Life/Events selected states still hardcode indigo; `--accent-soft` unused; sidebar tint waits for UI1.
      the header, primary buttons and the sidebar/tab entry (ties into UI1).
- [x] **IC4 Experiment** DONE 2026-12-02 in code (per-project manifests `dist/manifests/<id>.webmanifest`, start_url
  `#/<id>`, link swapped by `homeScreenMeta`; +23 precache entries / +9 KiB; e2e home-screen-icon). Owner test
  on iPhone/iPad pending (steps + removal list in docs/ARCHITECTURE.md); caveat: each home-screen app likely gets its
  own storage. Follow-ups if it works: 192/512 tiles, `.ts` extensions in vite config imports. Original: iOS lets
      → code done 2026-10-08, STILL AN EXPERIMENT until tested on a device: apple-touch-icon and app title follow the current project. Test on iPhone/iPad Safari: open `#/climbing`, Share > Add to Home Screen, check (1) icon = Climbing tile, (2) name = Climbing, (3) it opens Climbing not Home; repeat with `#/todo`; Home must still add as Dashboard. Record each result separately (icon, name and start page can fail independently). If Safari ignores it, delete `homeScreenMeta.ts` and its hook call (see ARCHITECTURE).
      a single page be added to the Home Screen; set `apple-touch-icon` per
      route and test with HashRouter (Safari may ignore it). Manifest
      `shortcuts` for Mac Chrome/Android long-press (iOS does not support them).

## Engineering quality (audit 2026-07-05)

Not new features — gaps found while auditing the current codebase against
what's already shipped. Ranked by how cheap + how load-bearing.

> **Parked — not being worked on right now.** Logged so the findings aren't
> lost, not dispatched to any builder. Pick items up explicitly when ready.

- [x] **Stale "local-only" copy on todo/habits** [sonnet] — already done (found 2026-10-05): no such copy left in `src/lib/projects.ts`. Original: — `src/lib/projects.ts`
      still describes `todo` as "Local-only on this device for now" and
      `habits` as "Local-only on this device," but both have synced via the
      generic engine since 2026-07-04 (Projects 5/6, `App.tsx` starts
      `startTodoSync()`/`startHabitSync()`). The home grid is telling users
      the wrong thing about their own data. Effort XS — one-line copy fix
      each, no code paths touched.
- [x] **No automated tests for `cloudSync.ts`** [opus] — already done (found 2026-10-05, roadmap was stale): `src/lib/cloudSync.test.ts` (406 lines, commit 312ad46) covers offline edits never dead-lettered, server-answered failures (RLS 42501, 500 dead at try 8, expired JWT), pull racing local writes, retryDead/discardDead, pull shield, nested transactions and realtime last-writer-wins. Original: — this one file is the
      shared engine behind every synced project, and its entire content is a
      list of manually-audited-and-fixed concurrency/data-loss bugs (dead-
      letter classification via `classify()`, last-writer-wins by
      `updatedAt`, the `running` reentrancy guard, ordered flush that stops
      on first transient failure). None of it has regression coverage — a
      future refactor could silently reintroduce the guest-sign-in-wipes-
      data bug this engine exists to prevent. Needs a test harness that can
      fake the Supabase client + Dexie (or run against a local Supabase);
      scope that decision to the brief. Effort M.
- [x] **CI never runs `npm run lint`** [sonnet] — done 2026-09-30 (step before build; the old warning in new-project.mjs does not fail it). Original: — `.github/workflows/*.yml`
      only runs `npm run build` (tsc + vite build); the `lint` script
      (`oxlint`) exists but nothing invokes it in CI, so lint regressions on
      `main` go unnoticed until someone runs it locally. Add a step (or fold
      into the existing build step) before `npm run build`. Effort XS.
- [x] **No top-level React error boundary** [sonnet] — done 2026-09-30: `ErrorBoundary.tsx` around the `<Outlet />` in `Layout.tsx` (header stays), Reload + Back to home, resets on route change; browser-verified at 375px, dark mode not eyeballed. Original: — no `ErrorBoundary`
      exists in `src/components/`. An uncaught render error in any one
      subproject page currently white-screens the whole PWA with no
      recovery affordance, worse on an installed home-screen app than a
      browser tab (no obvious "reload" chrome). Wrap the routed `<Layout />`
      content with a small boundary that shows an EmptyState-style fallback
      + a reload button. Effort S.
- [x] **No route-level code splitting — confirmed 617 KB single JS bundle**
      [sonnet] — done 2026-10-05: every page except Home is `React.lazy` in `App.tsx` (`page()` helper), `Suspense` + `SkeletonList` inside Layout's ErrorBoundary; PWA precaches all chunks so pages work offline. Entry chunk 796 → 259 KB; a shared ~359 KB vendor chunk (supabase/dexie, named `Card-*.js`) still loads up front, so the saving is the page code, not the libraries. Not eyeballed in a browser (offline cold load, chunk-failure fallback). Original: — `src/App.tsx` eagerly imports all nine project pages; a
      throwaway `npm run build` on 2026-07-05 shipped one
      `index-*.js` at 617 KB (176 KB gzip), and Vite's own build output
      flags it ("Some chunks are larger than 500 kB"). Every visitor
      downloads climbing, habits, book-ideas, etc. even if they only ever
      open shop-list. Fix: `React.lazy()` + `<Suspense>` per `<Route>` in
      `App.tsx`, one shared loading fallback (reuse `Skeleton`-style UI).
      Effort S–M.
- [x] **Whitelist-rejection detection is a message-text regex** [sonnet] — DONE 2026-10-09: `isWhitelistRejection` also accepts 500 + `unexpected_failure`, pinned by `sync.test.ts`. —
      `requestLoginCode` in `src/lib/sync.ts` detects "this email isn't
      invited" by matching `/database error/i` against the raw Supabase
      error message string. This is exactly the kind of check that breaks
      silently after a Supabase SDK/API wording change — the whitelist
      rejection would then fall through to a generic error and the nice
      "This email isn't invited to this dashboard" UX would quietly regress
      to something less clear. Prefer a structured check (error code/status,
      or a custom SQLSTATE raised by the trigger) over message matching.
      Effort XS–S.
      **Analysis 2026-10-05:** not fixable client-side with a real gain. GoTrue
      wraps any trigger exception in the same opaque "Database error saving new
      user" (HTTP 500, code `unexpected_failure`), so even a custom SQLSTATE in
      the whitelist trigger would not reach the client. Options: keep the regex
      (add a test that pins it) or move the check server-side (an RPC
      `is_email_invited(email)` called before `signInWithOtp`: needs a migration
      and exposes whitelist membership to anyone, so probably not worth it).
- [x] **`database.types.ts` regeneration is undocumented** [sonnet] — DONE
      2026-09-10 while adding `links`: `npm run db:types` added to
      package.json (writes to a temp file first, so a failed/offline run
      can't truncate the real one), and `docs/NEW_PROJECT.md` step 7 now
      documents it as an explicit owner step. The doc calls out the ordering
      trap the `links` build hit: the generator reads the **hosted** schema,
      so running it *before* `db push` silently deletes the new table's block
      and breaks `tsc`. Original finding follows.

      Original: the
      typed Supabase client (`src/lib/database.types.ts`, added in "ts:
      strict mode + typed supabase client") is currently up to date, but
      nothing in `docs/NEW_PROJECT.md`'s 7-step recipe, `package.json`
      scripts, or CI mentions regenerating it. The next new synced
      subproject can easily add a migration (step 5) and forget the types
      never got refreshed, since nothing points at that step or fails
      loudly if it's skipped. Add an `npm run db:types` script wrapping
      `npx supabase gen types typescript --linked > src/lib/database.types.ts`
      and reference it as an explicit step in `docs/NEW_PROJECT.md`. Effort
      XS.
- [x] **No automated dependency/security-update tooling** [sonnet] — done 2026-09-30 (`.github/dependabot.yml`, weekly npm + github-actions, limit 3; no `npm audit` step). Original: — no
      Dependabot or Renovate config exists in the repo, and CI never runs
      `npm audit`. `npm audit` is clean today (0 vulnerabilities, checked
      2026-07-05), but nothing keeps that true — a future CVE in
      `@supabase/supabase-js` or a transitive dep would go unnoticed until
      someone happens to run it locally. Add a `.github/dependabot.yml`
      (weekly, npm ecosystem) and/or an `npm audit --audit-level=high` CI
      step. Effort XS.
- [x] **Dead-lettered outbox entries have no recovery path except a full
      device wipe** [sonnet] — already done (found 2026-10-05): `SyncCard` has Retry/Discard buttons backed by `engine.retryDead()` / `discardDead()` (tested in `cloudSync.test.ts`). Original: — a permanently-rejected sync entry is (by
      design, see `cloudSync.ts`) never deleted, so it keeps shielding its
      local row from `pull()` forever — see `SyncCard`'s persistent "⚠️ N
      changes were rejected" line. Right now the *only* way to clear that
      state is Settings' nuclear "Wipe device data" (deletes every local
      table). If access is later restored (guest re-invited, RLS bug fixed)
      there's no way to retry or discard just the stuck entries — the row
      stays shielded indefinitely. Settings could list dead-lettered entries
      per project with per-entry "Discard" (drop the tombstone, let the next
      pull take the remote version) and/or "Retry" (clear `dead`, requeue).
      Effort S.
- [x] **No length limits on user-entered text** [sonnet] — already done (found 2026-10-05): per-field caps in the `*Sync.ts` add functions mirrored by `supabase/migrations/20260930160100_text_caps.sql`, inputs use `maxLength`, `src/lib/textCaps.test.ts` pins client/server parity. Original: — todo text, shop
      item names, book-idea/boardgame-idea title + notes, etc. have no
      `maxLength` on their inputs (checked all `src/projects/*` — the only
      `maxLength` in the codebase is the 6-digit OTP code field in
      `SyncCard.tsx`). A pathologically long paste can bloat an IndexedDB
      row, a synced Postgres row, and break list-row layout on mobile.
      Add a sane cap (e.g. 500-2000 chars depending on field) at the input
      level, mirrored as a `check` constraint in the matching migration so
      a client bypass can't blow past it server-side either. Effort XS–S
      per field; do it once as a shared pattern, not per project.

Low-confidence — flagged for completeness, not verified as real problems:

- [x] **`apple-touch-icon` uses the 192px icon, Apple recommends 180px**
      [sonnet] — done 2026-10-05: `public/icons/apple-touch-icon.png` (180px, downscaled from icon-512 with `sips`, fully opaque so iOS draws no black corners); the favicon still uses icon-192. Original: `index.html` links `icons/icon-192.png` for
      `apple-touch-icon`; iOS scales it down fine in practice, this is
      cosmetic at best. Only worth doing if a 180px asset is trivial to
      generate alongside the existing 192/512 set. Effort XS.
- [x] **Accessibility pass unverified** [sonnet] — static pass done 2026-10-05 (no screen reader or browser run): 10 fields without an accessible name got `aria-label` (placeholder is not a label: Sharing, SyncCard x2, Life import/check-in/focus/rules/Sunday questions/export), the two `✕` cancel buttons (ShopList, PeoplePicker) and the energy scale numbers got `aria-label`, the Local Transfer drop zone (`role=button`) now also opens on Space. Checked by script: no `<img>` without alt, no clickable div/span except that drop zone, no `outline-none` without a focus style. Still manual: real VoiceOver pass per screen, colour contrast, focus order in sheets. Original: 10 of 28 `.tsx` files use
      `aria-`/`role` attributes; that ratio alone doesn't establish a real
      gap (most files may not need any), so this isn't a confirmed finding.
      Would need an actual manual pass (keyboard-only nav, screen reader)
      per screen before treating it as a bug list. Effort to scope: S just
      to figure out if there's anything real here.

## Siti 🌐 (owner, 2026-11-26)

Owner wants one place listing every website they publish from GitHub (GitHub Pages today:
dashboard, amarti-preview, annina-preview, letizia-website). A **project**, not a Strumenti
tool: it holds the owner's own data (client previews, notes), so it is **owner-only**
(`is_owner()`, like the Soldi tables), area `utility`, home tile. Data comes from GitHub on the
Mac via `gh`, never from the browser (no token in the page, nothing new in the cloud): a script
makes an import link, the owner opens it in Chrome, previews and taps Importa, the same flow as
`life:money-balances-link`. Local-first: the page works offline and signed out on Dexie.

- [x] SI1 Siti project [opus, M], done 2026-11-26 (check + build + e2e 54/54 green; sites:link finds the 4 Pages repos; Actions-built Pages read from the github-pages deployment; no chunking, a split list would flag the rest as gone): registry `siti` (path `/siti`, area utility, owner-only, no
      `public`), Dexie v30 table `sites`, sync wrapper on `cloudSync.ts`, migration
      `20261126180000_sites.sql` (owner-only RLS with WITH CHECK, realtime, length checks).
      Row = `repo` (nullable, unique when set), `url`, GitHub fields (description, private,
      pushedAt, last Pages build status + time, fetchedAt) and owner fields (name override,
      notes, pinned, status live / preview / archived, `goneFromGithub`). Script
      `npm run sites:link -- [--open]` (`scripts/sites-link.ts`): `gh api` lists owned repos with
      Pages (has_pages) + their latest Pages build, encodes `#/siti/import?d=…`. Import merges by
      repo: refreshes GitHub fields, never touches owner fields, marks repos no longer listed
      `goneFromGithub` (never deletes). Page: cards (name, url, repo, last deploy + failed
      badge, ↗ open, copy link), pinned first then most recent deploy, status filter, add a
      manual site (no repo), edit/delete with undo, SyncCard. Unit tests for the payload + merge,
      one e2e with invented data (desktop + iPhone).
- [x] SI2 Push + types [orchestrator, XS], done 2026-11-26: dry-run showed only `20261126180000_sites.sql`, pushed, `db:types` regenerated, check green.
- [x] SI3 Changes and ideas per site, inside /siti [opus, M], done 2026-11-26 (check + build + e2e 56/56; site_notes pushed, db:types regenerated) (owner, 2026-11-26: notes live only
      in /siti for control; the original websites are never touched or loaded with anything, so
      no script on the sites): floating "+" on /siti (44px, safe-area aware) opens a sheet: site
      (defaults to the open one, else last used), Modifica / Idea, optional page path, text, Salva.
      Owner-only child table `site_notes` (site_id → sites on delete cascade, kind change|idea,
      text, path, done, timestamps), migration `20261126200000_site_notes.sql`, Dexie v31,
      two-table sync like habitSync. Card shows the open count; site detail lists them by kind,
      tick done, delete with undo.
- [x] SI4 Site preview with add-idea button, inside /siti [opus, M] **DONE 2026-11-30** (`SitePreview.tsx`, 👁 on each card, path read on load + 1 s poll, notes panel below/aside, offline notice; e2e site-preview; follow-ups [sonnet, XS]: remember notes panel open per device, open the preview at a note's path `?p=`, Esc/n shortcuts) (owner, 2026-11-26; the real
      websites stay untouched, no script on them): a "Anteprima" view per site (route
      `/siti/:id/anteprima`, opened from the card) showing the live site in a full-height iframe,
      with a floating "+" over it that opens the existing add-note sheet (SI3) prefilled with that
      site. The sites are on `fora00.github.io`, the dashboard's own origin, so the page can read
      the iframe's current path (`contentWindow.location.pathname`, in a try/catch) and prefill
      the note's page path as the owner browses; a manual site on another origin just leaves the
      path empty. Top bar: back, site name, current path, ↗ open in new tab, reload. Below or in a
      drawer: the site's open changes/ideas, tick done. Offline or iframe blocked: say so, keep
      the + and the notes list working (local-first). Mobile-first: iframe fills the safe area,
      44px controls. e2e: a fake site served on the test origin, browse to a sub-page, + →
      path prefilled → saved → listed.
- Later: thumbnails generated by the script; a public tool variant "any GitHub user's Pages".

## Sync opt-in per project (owner, 2026-11-29)

Generic, in the engine (not per project): cloud sync becomes a per-user, per-project choice so guests
don't fill the DB. Decided: default OFF for guests, ON for the owner (existing behaviour kept; the
owner can switch any project off); choice stored on the account (same on every device of that
user); turning it off asks "keep the cloud copy (frozen) or delete it", local data always stays.
Start AFTER L23 (Learning sharing): it touches the same engine and Learning is the first guest case.
- [x] SY1 Sync switch [opus, M]: `project_prefs` gains `sync boolean` (null = default by role:
      owner on, guest off), synced by `projectPrefsSync` (always on: it is the switch itself, one tiny
      row). `createCloudSync` per project gets a gate: off = no push, no pull, no realtime, outbox
      kept local (nothing dead-lettered); off -> on = full push of local rows then normal pull, with
      last-writer-wins as today. One registry of project -> engines (see C4 `lib/engines.ts`, do it
      here if still open, or a minimal map). UI: a toggle in each project's `SyncCard` ("Sincronizza
      tra dispositivi") + the list on /settings; status says "Solo su questo dispositivo" when off.
      Turning off: sheet "Mantieni copia nel cloud / Elimina dal cloud". Delete is offered ONLY for
      rows that belong to that user alone (per-user tables such as learning_* after L23, owner-only
      tables for the owner); for shared `project_members` / `shop_area_members` tables, off only
      stops this user's sync, never deletes others' data (the sheet says so). Delete via an RPC per
      project that removes `user_id = auth.uid()` (or the owner's) rows, not client loops.
      Local-first intact: signed out = local only as today. Unit tests (gate, off->on flush, delete
      scope), e2e: guest default off -> no network write; turn on -> rows pushed.
      BUILT 2026-11-30: `syncSwitch.ts` (gate waits for this session's project_prefs pull,
      falls back to the stored choice offline/after a failed pull, fails closed), `SyncSwitchRow` in SyncCard +
      /settings list, union resume only for learning + owner-only projects (shared ones resume with a normal
      pull, so others' deletes are never undone), `expectUnion()` before "Elimina dal cloud". Migration
      `20261129150000_sync_switch` PUSHED, types regenerated. Project -> engines map: `engines.ts`
      (C4, done 2026-11-30). Owner decisions 2026-11-30:
      existing guests NOT pre-seeded (they switch on themselves); joining by invite link turns sync on for
      that project unless already chosen. Check + build + e2e green.
      Follow-ups DONE 2026-11-30 (home badge, SyncCard in Italian, shared friendlyError). [owner] real-device test: Life off
      with "Elimina dal cloud" on one device, other device keeps local rows, back on -> rows return to cloud.

## Habits and Life, 1 December (owner, 2026-12-01)

- [x] **Money habits (M3)** DONE 2026-12-01 (`03ef2cb`): a measured "don't" habit checked against the
      Soldi monthly totals; migration `20261201120000_habit_measure_money.sql` applied, types regenerated.
- [x] **Weekly trackers retired from the UI** DONE 2026-12-01 (owner decided: the Habits page replaced
      them): no trackers in the plan editor, import preview, week page, Sunday "why not?", Month card,
      week/month exports (`## Trackers`, "(from tracker)", JSON tracker/why/idea rows). An old plan or
      link with `trackers` still imports: ignored, amber warning in the preview. No data dropped, no
      migration. Past weeks that had trackers show a read-only "🗃 Trackers (archivio)" block. The
      Habits progress line counts only the Habits page now. Handoff: `docs/HANDOFF-life.md` top section;
      `/settimana` and `/month` command docs updated.
- [x] **Habit detail "Zona pericolosa"** DONE 2026-12-01: archive/restore (one tap) and delete at the
      bottom of `/habits/:id`; delete arms only once the habit's name is typed. Closed habits show
      "Chiusa: archiviala a fine settimana" with the Sunday of the week their cycle ends.
- [x] **Meal-diary habit** DONE 2026-12-01 (code): `measure: 'meal-diary'` (+ `measureMealMin`, 1-10,
      default 1) on a habit to do with any weekly target. Days with enough meal-diary entries get an
      in-memory "done" tick (never stored; only counts read, never meal text); a stored mark always
      wins; no entries = unmarked. Plan link accepts it. `src/projects/habits/habitMealDiary.ts`.
- [x] **Apply the meal-diary migration, then deploy** [orchestrator, XS] DONE 2026-12-01 (migration applied, types regenerated, `main` pushed): `npx supabase db push --dry-run`
      must list only `20261201140000_habit_measure_meal_diary.sql`; push, `npm run db:types` (check the
      `measure_meal_min` column is kept), then push `main`. Until then habit sync selects a column the
      server lacks, so do NOT push `main` first.

## Import hub: one check page for every import (owner, 2026-12-02)

The owner asked for one page instead of one Chrome tab per import link: one
preview with a section per kind, one checkbox each, one Importa. Mac scripts
queue their parts (`--queue`), `npm run import:open` opens a single
`#/import?…` link. Old single-kind pages and links keep working. One kind at a
time after IM1.

- [x] IM1 `/import` hub with Siti, Soldi, Patrimonio + Mac queue (`scripts/importQueue.ts`,
  `--queue` on sites-link / life-money-link / life-money-balances-link, `npm run import:open`) [opus, M].
  DONE 2026-12-02: `src/projects/import/` (kinds in `hubLink.ts` + `importKinds.ts`; a new kind = one id
  + one entry), shared previews, queue in `~/Library/Caches/dashboard-import-queue/`. Test run: the Siti import.
- [x] IM2 GreenBooks: `~/life/_sync/greenbooks-sync.sh` queues (`--changed --queue`) and opens ONE page
  (`import:open`); `IMPORT_HOLD=1` queues only, so a caller opens at its end [orchestrator, XS]. DONE 2026-12-02.
- [x] IM3 Oggi, IM4 Habits, IM5 Life week into the hub (`--queue` on life:oggi-link, life:habits-link,
  life:link; one per kind, latest wins) [opus]. DONE 2026-12-02: shared previews, `dayFocusPlan.ts` is the one
  append rule for page and save; `/oggi` (GreenBooks with `IMPORT_HOLD=1`) and `/settimana` queue + `import:open`.

## Engine attention: where the weeks go, per Life Engine (owner, 2026-12-02)

The owner asked to see, per week and month, how much of the Life work goes to
each of the 7 engines (plus Me/System), next to the month's lead, and a
"lens" engine per week with its trends (first one: Physical Health, W50).
Life side is done (`~/life/_sync/engine-attention.py --json`: counts only,
from engine tags on the changelog lines; `/settimana` and `/month` compute it).
The dashboard only receives numbers, never text from `life`.

- [x] EA1 Week JSON `engines` (optional) [opus, S]: `{ attention: { <engineKey | 'me' | 'system'>: 0-100 },
  lens: <engineKey> | null, lensNote: string ≤ 300 }`. Validator + caps in `model/validate.ts` /
  `constants.ts`, stored with the plan like `playbook` (no migration if the plan JSON column holds it:
  check `life_weeks`), old plans without it still valid, diff line "engines changed". Unit tests.
  Owner 2026-12-02: keep `lensNote` (short text, like the playbook lines).
- [x] EA1b History backfill DONE 2026-12-02 (table `life_engine_weeks` pushed + types; Dexie v38
  `lifeEngineWeeks`, synced in the Life engine; import-hub kind `engines`; `npm run life:engines-link -- [--queue]`;
  plan `engines` win, else history `work` shares; `healthWeeks`/`talkWeeks` selectors for HB5d) [opus, S]: the owner's Mac has every past week since 2026-W27 in
  `~/life/_sync/dashboard/engines-history.json` (made by `~/life/_sync/engines-history.py`; never copy
  the file into this repo). Shape: `{ generated, note, weeks: [{ week: "2026-W48", work: { lines, share:
  {engineKey|'me'|'system': %} }, talk: { messages, share }, habitsDone: { engineKey: n }, health: {
  climbs, climbsUnticked, climbMin, climbVote|null, runs, runKm, mealDays|null } }] }`. Needs a Mac script
  (`npm run life:engines-link -- <file>`) that validates and prints an import link (or queues it in the
  import hub, IM-style), and a store for weekly engine rows that does not depend on a week plan existing
  (past weeks have none). `work` = what was done in ~/life, `talk` = what he talked about (from W45);
  `health` feeds the lens trend for Physical Health. Counts only.
- [x] EA2 Engines page strip [sonnet, S; reference: the Month card]: last 8 weeks as one stacked bar per
  week (7 engines + Me/Sys, palette per engine), the month's lead outlined, this week's lens named with
  its note. Week page: one line "Attenzione: Rel 55% · Env 8% (lead Env) · Lente: Health". Offline/Dexie only.
- [x] EA3 Export + docs [sonnet, XS]: the week export echoes `## Engines` (shares + lens) so `/settimana`
  can compare plan vs week; `.claude/commands/settimana.md` documents the field.
  EA1-EA3 DONE 2026-12-02: stored in `life_weeks.plan` (jsonb, no migration), `model/attention.ts` +
  `attentionView.ts`, Attenzione card on the Month page, line on the Week page, `## Engines` in the export.

## Project 13 — Learning 🎓 (courses engine; courses: Full Stack Interview Lab, Python, Database, API, Disegno, Spagnolo, Francese, Tedesco, Russo): done items (moved from ROADMAP.md 2026-12-31)

- [x] L1 Extract the prototype's 19 modules into
      `courses/backend-interview-lab/modules.ts` (generated by
      `scripts/learning/extract-bil.mjs`; the prototype HTML stays read-only).
- [x] L2 Dexie tables + v21; registry entry, route `/learning/*`, icon tile.
- [x] L3 Course page (grouped modules, per-module + overall progress, open
      vault note as plain text, GCP "da verificare").
- [x] L4b Hand-written modules from Farina's chat (2026-10-22): `langs` (Go, Rust, Python, Java) and `gaps` (what to say about Mongo/Fastify/RabbitMQ/Helm), in `courses/backend-interview-lab/extra.ts`.
- [x] L4 Module page: Lesson / Quiz / Flashcards / Practice tabs.
- [x] L5 Tests: progress, store (Dexie), HTML allowlist, course data counts;
      e2e `e2e/learning.spec.ts` (answer persists across reload).
- [x] L6 Sync progress through Supabase, owner-only (2026-10-22, needed for
      iPhone + iPad + Mac): migration `20261022120000_learning.sql` pushed,
      types regenerated, `SyncCard` on /learning, SyncHealth + privateData wired.
      Not yet exercised against the hosted DB from two real devices.
- [x] L10 Extension 2026-10-23 (course now "Full Stack Interview Lab", same id): 16 modules in
      groups `fe` (JS/TS, React, state, rendering, performance, browser security, CSS/a11y, tests,
      frontend system design, UI mini-project), `mob` (React Native/Expo, mobile concepts, Flutter),
      `lg` (live coding method, 20 coding exercises, full-stack story). Generated by the same
      extractor (now provides `esc` to the prototype); quiz options are permuted per question
      (fixed seed) in the prototype so answers are not always option 2; `col` has the 14-day plan.
      Test counts relaxed for the new ids only. Not committed.
- [x] L8 Verify the GCP module against what Open Move really uses, then drop — CANCELED in Things (2026-12-14 F1).
      its `verify` marker in `courses/backend-interview-lab/index.ts` [owner].
- [x] L9 Real-device pass (iPhone/iPad, dark mode) [owner]; not done in-session. — DONE: ticked in Things by the owner (F1 2026-12-14).
- [x] L11 **Python path** (2026-11-05, `courses/python-path/`, id `python-path`): 47 modules in
      6 groups (basics, objects/types, idiomatic, backend, expert, drills), Italian, for a JS/TS dev
      going to backend Python, readable offline in Milan. Covers language, data model, memory/GC,
      CPython internals, typing, async, testing, FastAPI/Django internals, SQL/Redis/security/
      observability, system design, architecture, deploy, 30 drills, 30 interview questions, 3
      capstones. Extra lesson text lives in `python-path.deep.ts` keyed by module id. Matching vault
      notes (all under `knowledge/programming/backend/`, never in this repo): `python/python-data-model`,
      `memory-model-and-gc`, `python-idioms`, `modern-python-syntax`, `cpython-internals`,
      `python-native-extensions`, `python-packaging-publishing`, `python-task-queue-patterns`,
      `python-learning-path`, `django/django-internals`.
- [x] L12 **Database course** (`courses/databases-path/`, id `databases-path`): 20 modules in 6
      groups (schema/SQL, SQL+performance, transactions/locks, Postgres ops incl. security/RLS,
      scaling, migrations, cache/outbox/CDC, NoSQL/workloads/ORM/testing, 15 SQL drills, 25
      interview questions). Vault: `databases_index` got a Learning Path section.
- [x] L13 **API course** (`courses/api-path/`, id `api-path`): 20 modules in 6 groups (HTTP, REST,
      formats, curl/HTTPie, Bruno, Postman, `.http` files, runner/CI, auth, API security, OpenAPI,
      GraphQL, gRPC/webhook/SSE, async APIs, testing, observability, debug, resilient clients, 12
      drills on public APIs, 20 interview questions). Vault: new `rest-api-design` and
      `tooling/testing/api-clients-bruno-postman-curl`, linked from `backend_index`.
- [x] L14 **Course review ("technical council")** (2026-11-05): four independent reviewers for the
      Python course, three for Database+API (accuracy by running the code on Python 3.14 / PGlite
      Postgres 18 / curl+jq, completeness against the goal, rendering/offline/pedagogy). Fixed: stale
      free-threading claims (supported since 3.14), ctypes on macOS, Bruno CLI (`-r`,
      `--reporter-junit`), `generate_series` cast, PgBouncer prepared statements, `<token>` lost by
      the HTML allowlist, quiz answers always in slot 1-2 (now `q()` shuffles options with a PRNG
      seeded by the question, `python-path.helpers.ts`), code blocks in practice answers unstyled
      (`PracticeTab.tsx`). Tests: `python-path.test.ts`, `new-courses.test.ts` (counts, answer
      spread, HTML scan of every field). Estimated coverage after the fixes: about 85-90% of the goal.
- [x] L15 Disegno course ("Disegno da zero", 19 modules, SVG figures, local photo diary, checklist
      progress) was added by a parallel session in commit `768ec56`; its notes belong to that session.
- [x] L17 **Learning refactor** (closed 2026-12-19: what is left is R4, R6, R7 below, each with its own to-do).
- [x] L18 **Language courses** (2026-11-06): `spagnolo` (29 modules), `francese` (31), `tedesco` (30), A1 -> B2
      for an Italian speaker, `courses/<lang>/*.ts`, groups a1/a2/b1/b2/voc/drill, text only, offline.
      Pronunciation is an Italian-based respelling in `[ ]` (no IPA, stressed syllable in CAPS) with one legend
      per language: `spagnolo.pron.ts`, `francese.b.pron.ts`, `tedesco.pron.ts` (also the `vsec` vocab-table
      helper). Test: `languages.test.ts` (module counts, content minimums, answer spread, HTML scan).
      Council round 1 reports, briefs and rubric are in `docs/learning-drafts/council/`.
      Round-1 scores (BEFORE the fix round): accuracy es 93/100, fr 8.5/10; phonetics es 6.5/10, fr 7/10 (two
      halves written by different authors used different notations, then unified); completeness es 70%, fr 78.8%.
      Fix round applied to es and fr (accuracy, phonetics, pedagogy findings); never re-verified.
      `tedesco` was only partly reviewed: accuracy 16/30 modules ~8.5/10, phonetics ~6.5/10 provisional.
- [x] L18b Lazy course content = R3 below (commit `adfa26b`): Learning chunk 1.7 MB -> one chunk per course.
- [x] L23 **Learning shareable, per course** [opus, L] (owner, 2026-11-29; decided: guest has their OWN
      progress, the owner does not see it; grant per course, a group is a shortcut that ticks its courses;
      invite = a link already bound to chosen courses, courses editable per guest on /sharing afterwards).
      Today: `ownerOnly`, `learning_*` single-tenant (no user_id), RLS `is_owner()`, one invite token per
      project. Build:
      a) Schema: every synced `learning_*` table (quiz, cards, practice, checks, position, reviews) gets
         `user_id uuid not null default auth.uid()`, PK `(user_id, id)`, owner's rows backfilled to the
         owner's uid; RLS `user_id = auth.uid()` AND the row's `course_id` granted to the caller (owner: all).
         Pattern: `project_prefs` (20261009120000). Mind realtime DELETEs reaching other users (see the
         project_prefs note in ARCHITECTURE.md): filter by user_id or equivalent, un-know/reset still work.
      b) Grants: `learning_course_grants (email, course_id)` (owner-only write, guest reads own), a helper
         `has_course(course_id)`; `learning` in `shareable_projects` + `project_members` row for the project.
         Invite links scoped to courses: several tokens for `learning`, each with its course list; redeem/join
         grant those courses (re-joining with another link adds courses). Revoke removes grants too.
      c) Client: registry no longer ownerOnly for Learning (isInvitable true); a guest sees only granted
         courses everywhere (home, groups, search, Ripasso, Oggi block, Vocabolario if granted as its own
         item `vocabolario`); grants cached in Dexie so it works offline after the first sign-in. Signed out
         and owner: unchanged, everything visible, local-first intact. Account switch on a device must not
         push the previous user's local rows as the new user's (clear or tag them).
      d) /sharing: Learning guest card with course checkboxes grouped by courseGroups (group = tick all);
         "new link" picks the courses first; list of live links with their courses, rotate/revoke each.
      e) Docs (ARCHITECTURE "Who can see a table": a third system, per-course grants), privateData, unit tests
         for RLS-shaped logic and the grant filter, e2e: guest with 1 course sees only it, answers persist.
      BUILT 2026-11-29: check + build + e2e green; migrations `20261129120000_learning_grants`,
      `20261129130000_learning_per_user` PUSHED, types regenerated, commit e9c9511, Dexie v32
      `learningAccess`. Known: removing a Learning guest rotates every Learning link; links' courses not
      editable (create/reset/delete only). Follow-ups [sonnet]: e2e of the /sharing Learning card,
      OfflineDownload filtered to visible courses, empty state for a guest with no grants.
### Learning tidy-up (owner, 2026-11-17: "un po' esplosa"; all three asked)
- [x] T1 Code layout: engine/ ui/ figures/ home/ course/ module/ review/, `Learning.tsx` routes only,
      `docs/COURSES.md` (commit `725021f`).
- [x] T2 Home: "Oggi" block (Continua = last module across courses and devices + Ripasso count), search,
      groups as compact rows (name, detail, %), Lingue first, sync box moved to the bottom (as in Life),
      Italian copy. SyncCard lost its email `autoFocus` (it scrolled the page to the bottom when signed out).
      Checked at 390px, light and dark.
- [x] T3 Module page: sticky tabs (under the phone header, measured; 2px on wide screens), "Lo so -> Ripasso"
      hint on Flashcard and on the finished deck, Ripasso link when the quiz has wrong answers. Checked 390px + 1280px.
- [x] T4 Two taps (owner, 2026-11-17): the home lists the AREAS (Lingue, Sviluppo, Creatività), each opens
      `/learning/<groupId>` with its courses (`home/GroupPage.tsx`); course page and Vocabolario go back to their
      area. Collapsible groups removed. Test: course ids never equal an area id, `ripasso` or `vocabolario`.
      Bug caught on the way: relative links from the area page (`/learning/lingue/tedesco`); all home links
      are absolute now.
- Left as is: shared app chrome in English ("All projects", SyncCard texts) is used by every project.

### Learning refactor (proposal 2026-11-05; R3 done 2026-11-06, the rest not built)

- [x] R0 **Courses in one folder each + progress on every device** (2026-11-07): `courses/<id>/` per
      course (shared helpers in `courses/kit.ts`); checklist ticks (`learning_checks`) now sync
      owner-only, and `learning_position` remembers the last module/tab per course, shown as
      "Riprendi da…" on the course page and list. Migration `20261107120000_learning_checks_position`
      (pushed). The photo diary stays local on purpose. To check on a device [owner]: tick on one
      device, see it on another.
- [x] R1 **Neutral course kit** [sonnet, XS] (DONE 2026-11-17: `kit.test.ts`, shuffle deterministic + answer remapped): move `q`/`card`/`prac`/`mod` and the seeded shuffle from
      `courses/python-path.helpers.ts` to `courses/kit.ts` (file move done 2026-11-07, shuffle test still open); keep the exports, update imports; unit
      test that the shuffle is deterministic and remaps `answer`.
- [x] R2 **One lint suite for all courses** [sonnet, S] (DONE 2026-11-17: `courses.test.ts` = universal
      invariants + a PROFILES table per course; `languages`, `new-courses`, `python-path` tests folded in and
      removed; a new course fails until it gets a profile. FINDING: the right quiz option is the longest in
      71-92% of the tech/disegno questions (guessable by length; languages 25-47%); ratchets set at today's
      values; follow-up: rework those distractors, one course per task, then tighten `maxLongest` to 0.6).
      Original brief: fold `python-path.test.ts` and
      `new-courses.test.ts` into `courses.test.ts` as invariants over every course: ids contain no
      `:` and fit the SQL checks (`course_id` ≤ 60, `courseId:moduleId:itemId` ≤ 200, see
      `learning_*` migration), HTML scan of every field (no dropped tag, no unescaped `<` in `<pre>`),
      4 options and no duplicates, answer slots spread (< 45%), correct option the longest in
      ≤ 70%, minimum cards/practice per module, explanation length (warning level).
- [x] R3 **Registry meta + lazy content** (2026-11-06, commit `adfa26b`; `courses/registry.ts`,
      `useCourse.ts`, `CourseLoading.tsx`; each course is its own chunk 55-327 KB, precache 3.29 MiB, no chunk
      over 500 KB; the home lists metas and fills the % as chunks load, one per idle tick; `index.ts` stays the
      eager list for tests only; test `lazy registry` keeps metas equal to the content. Offline open of a
      not-yet-visited course after an update still to be checked on a device [owner]). Original brief: `courses/registry.ts` holds `{id, title, emoji,
      summary, moduleCount}` and a `load()` doing `import('./<course>')`; the Learning home lists
      metas, Course/Module pages load content with a skeleton. Acceptance: first Learning load drops
      from one 645 KB chunk to the page code only; every course chunk still matches the workbox
      precache (`vite.config.ts` globPatterns, 5 MiB cap) and a course opens offline after the
      update prompt (check with Playwright `setOffline`). Risk: a course not yet precached when
      offline; mitigate by listing the course chunks in the precache manifest.
- [x] R5 **Engine features** (all of a-e DONE by 2026-11-17; closed 2026-11-30 F1) (owner, 2026-11-17: do R5 a/c/d, then R1+R2 (+R6 asked when reached),
      then R5e search, then R5b Ripasso; one at a time). a/c/d DONE 2026-11-17:
      `resetWrongQuiz` ("Rifai le sbagliate (n)" + "Rifai tutto"), prev/next module nav under every tab
      (scroll to top on open), "In questa lezione" jump list from the `<h3>`s (`headingsOf`, anchors via
      `HtmlText anchorPrefix`, buttons not #hash because of HashRouter), checked at 390px:
      - a [sonnet, S] "Rifai" resets only the wrong answers (keep correct ones);
      - b DONE 2026-11-17 **Ripasso** (owner choices: course cards + Vocabolario words + wrong quiz answers;
        3 grades Di nuovo/Difficile/Facile = tomorrow / same interval / next step of 1-3-7-21-60-120 days;
        existing known items spread over 18-24 Nov; 15 a day). `review.ts` (pure, tested), `ReviewPage.tsx`
        (`/learning/ripasso` + home card), table `learning_reviews` (migration `20261117120000`, PUSHED, types
        regenerated, Dexie v25). Rows are written only on grading; ungraded items get a computed due date, so a
        fresh device never overwrites another device's schedule. A wrong quiz answered right in Ripasso becomes
        right in the module. Checked at 390px with a faked clock (course cards + quiz); Vocabolario words in
        Ripasso not yet seen in a browser [owner: check on the phone].
        Original brief: [opus, M] **review queue** ("Ripasso") across courses: intervals 1/3/7/21 days with
        again/good grades per card; needs a `dueAt` + `ease` column on `learning_cards` (migration,
        Dexie version, sync) and a Today-style entry on the Learning home;
      - c [sonnet, S] "Modulo successivo" link at the end of a lesson and "continua da dove eri"
        (last module per course, guarded localStorage);
      - d [sonnet, S] in-lesson jump list built from the `<h3>`s;
      - e [sonnet, M] search across module titles, lessons and cards. DONE 2026-11-17: `courseSearch.ts` (+ test),
        box on the Learning home (loads every course at once while searching), accent-insensitive, ranked title >
        section heading > lesson text > quiz/cards/practice, 60 shown with a highlighted snippet; lesson hits open
        `?tab=lesson&sec=n` and scroll to that `<h3>`. Checked at 390px.
- [x] R8 **Docs** [sonnet, S] (DONE 2026-11-17: `docs/COURSES.md`, with the new folder map: engine/ ui/ figures/ course/ module/ review/ home/; `Learning.tsx` = routes only): `docs/COURSES.md` (how to write a course, authoring rules, the review
      checklist used by the council) and a Learning section in `docs/ARCHITECTURE.md`.

## Home grid — stars, usage ordering, sort selector: done items (moved from ROADMAP.md 2026-12-31)

- [x] `ProjectStat` in `db.ts` (`id`, `opens`, `starred`, `lastOpenedAt`),
      Dexie v10 `projectStats: 'id, starred, opens'` — new empty table, no
      backfill needed. Deliberately absent from `OutboxTable`/`OutboxPayload`.
      Writes live only in `src/lib/projectStats.ts` (`recordOpen`,
      `toggleStar`), both transactional read-then-put upserts so two fast
      navigations can't lose a count, and `toggleStar` works with no
      pre-existing row (starring a never-opened project).
- [x] Opens are counted in `Layout.tsx` on `location.pathname` change, not on
      card tap — so deep links, back/forward and the PWA start URL all count.
      A `useRef` guards StrictMode's dev double-invoke without blocking a real
      re-visit.
- [x] ★ toggle per card, rendered as a SIBLING of the `<Link>`, never nested
      inside it: a `<button>` inside an `<a>` is invalid HTML and the tap
      would navigate instead of starring. Card header got `pr-10` so the live
      badge never sits under the star.
- [x] Sort selector (native `<select>`, four modes: Most used / Recently
      opened / Name / Default order) + a reverse toggle, both persisted in
      `localStorage` (`dashboard:home-order`, `dashboard:home-order-reversed`)
      rather than Dexie — a per-device UI preference doesn't warrant a schema
      version. Starred projects stay pinned on top in every mode and in both
      directions.
- [x] **Reversal reverses the OUTPUT, not the comparator's sign.** The two
      groups (starred, unstarred) are sorted independently, then each is
      `.reverse()`d. Negating the comparator would have been a silent no-op
      for 'Default order' (its comparator returns 0 for every pair and lets
      the stable sort do the work — and `-0 === 0`) and would also have left
      tied entries unmoved, e.g. the all-zero fresh-device case. If anyone
      "simplifies" this back to a sign flip, that's the regression.
- [x] Verified by driving the real dev server headlessly with a `localStorage`
      whose `getItem`/`setItem`/`removeItem` all throw, plus fixture scripts
      over all four modes x reversed, ties, never-opened rows, and
      starred-stays-on-top.
- [x] **Sync the starred flag across devices** [opus] — DONE 2026-10-09: `project_prefs` (per user, starred + hidden; opens stay local), migration `20261009120000` pushed. TO CHECK on a device: star while signed in, confirm the upsert works and the row has your `user_id`; two devices with old stars merge. Follow-up [sonnet]: map pre-v17 backups' starred/hidden into `projectPrefs` on restore. Original note: — stars are currently
      per-device because `projectStats` is local-only. Open counts should
      stay local (they're per-device by nature), so this is NOT a
      straight "add it to the engine" job: it needs a split between a synced
      `starred` and a local `opens`/`lastOpenedAt`, or a synced
      preferences table keyed by user. Decide the shape before building.
      Effort M.

### Show / hide per project (added 2026-09-28)

- [x] **Hide projects from the home grid** — done 2026-09-28 (build + lint
      green; not yet spot-checked on a phone). A code-level `disabled` flag
      that also removes the route was considered and rejected: it adds no
      privacy (repo and bundle are public, data is behind RLS or on-device)
      and would be a second, deploy-only hide mechanism. A project that stays
      hidden for months and isn't missed gets deleted instead, like
      yt-declutter. Original spec: [sonnet, pattern: `toggleStar` in
      `src/lib/projectStats.ts` + the star button in `Home.tsx`] —
      `ProjectStat.hidden?: 0 | 1`, **not indexed, so no Dexie bump**.
      Unset means "use the default": `DEFAULT_HIDDEN` = todo, habits,
      climbing, shop-list, boardgame-ideas, book-ideas (the owner's choice
      2026-09-28). Everything else, including future projects, defaults to
      visible. Nothing is written until the owner toggles, so an explicit
      choice is never overwritten. Never hideable: `settings`, `sharing`.
      **Defaults apply only to the owner and to signed-out users.** A
      signed-in guest gets no default hides, so a guest's phone never loses
      Shop List. `recordOpen`/`toggleStar` must preserve `hidden` (both
      currently `put` a fresh object, which would drop it). UI: a "Projects"
      section in Settings with one 40px switch per hideable project; Home
      filters hidden projects after `ownerOnly`, with a "N hidden · manage"
      link to `/settings` at the bottom. Effort S.
- [x] **Engine flush race** [opus], done 2026-09-30. `flush()` in
      `cloudSync.ts` now takes the lock before its first await (released in
      `finally`), and a `rerun` flag makes a running flush do one more ordered
      pass for entries queued mid-flush. Verified with a throwaway harness
      (bundled real `db.ts` + `cloudSync.ts`, fake Supabase client,
      fake-indexeddb): concurrent flushes, upsert-then-delete order,
      mid-flush entry, getSession throw, transient stop, dead-letter — 3 of 6
      failed before the fix, all pass after. Unverified: real Supabase and iOS
      timing. Turning the harness into a real test needs a test runner.
### Pre-existing bug found while verifying the above (2026-09-10)

- [x] **Unguarded `localStorage` white-screened the whole app under Safari
      private mode / "block all cookies"** — in those modes `localStorage`
      access THROWS rather than returning null. `IosInstallHint.tsx` called
      `getItem` inside a `useState` initializer (killing the home page) and
      `UpdateToast.tsx` called `getItem`/`setItem`/`removeItem` unguarded
      while being mounted in `Layout` on EVERY route (killing every page).
      With no error boundary in the tree (see the parked "No top-level React
      error boundary" item, still open — it would have contained this), the
      result was a blank screen with no recovery affordance on an installed
      PWA. Both wrapped in try/catch; caught by headless verification, not by
      review or by `tsc`. **Any future `localStorage` use must be guarded** —
      the three call sites in the codebase now all follow the same
      read-guarded / write-guarded helper pattern.

## Project 12 — events 📍 (Trentino event collector): done items (moved from ROADMAP.md 2026-12-31)

- [x] Events tagging/source follow-ups DONE 2026-12-02 (cultura-trentino images already in OG_SOURCES; Trentino
      Spettacoli descriptions from detail pages, 30/run; Spazio PierA and Hortus Artieri: no feed, SKIP in
      EVENTS_CENSUS, use spot.json) [sonnet, each XS–S]: images for
      cultura-trentino (capped object reads, like bibcom); Trentino Spettacoli
      descriptions via detail-page JSON-LD for the next 30 days (the Ludimus
      pattern); creative recall is limited by the sources, so check Spazio
      Piera and Hortus Artieri for feeds; "Halloween al Castello"
      (a family Halloween at the castle, Bondone) is tagged creative but not kids, a known miss.
- [x] **Events improvement queue** CLOSED 2026-12-31 (owner, 2026-09-30, all wanted; do ONE at a
      time, in this order). Save/Hide/Share on the collapsed card is done.
      1. [x] DONE 2026-09-30 (tags `social-friend` 199, `social-girl` 164, `solo-ok` 1,108 of 2,081; Come section in the filter sheet, OR between the social chips, AND for solo-ok) — Tagging: cluster "other" (536 of 2,199) and pick
         categories with the owner; new tags `social-friend` ("Nuovi amici"),
         `social-girl` ("Conoscere ragazze", a format proxy, never a claim
         about who attends) and `solo-ok` ("Da solo va bene", must exclude
         family/couple/booking events); fix `fantasy`/opera/titleCase. Then a
         "Come" section in FilterSheet [sonnet].
      2. [x] DONE 2026-09-30 (date chips, search, collapsible sheet, city checklist, remembered filters in `dashboard:events-filters`; caveat: a remembered "Oggi" chip survives across days, consider not persisting the date chip) — Filter and search UX, one pass over `FilterSheet.tsx` /
         `Events.tsx` (before the "Come" section, so that lands on the new
         structure): quick date chips (Oggi / Domani / Weekend) and a text
         search above the list; in the sheet a live "Show N events" button,
         a Reset always visible, collapsible sections with a summary
         ("Area · 2"), zero-count chips last, the last selection remembered
         per device (guarded localStorage); the cities list becomes a
         checklist with a search box (chips stay for Area/Category/Come:
         native `<select multiple>` is worse on iPhone).
      3. [x] DONE 2026-10-09 (`firstSeen` stamped by the crawler, `visit.ts` baseline with a 30-minute same-visit window, "New" chip + filter; no badge shows until the first crawl with this change has run; unverified on a phone) — "New since last visit" badge (last-visit timestamp in
         guarded localStorage or Dexie).
      4. [x] DONE 2026-10-09 (`groups.ts`: 3+ records with the same title and city collapse in the All view, group = next occurrence's card + expandable dates; saved/hidden/hand-added never join; unverified on a phone) — Group repeats with the same title across records into one
         expandable row ("17 serate, next ≈ …"); optional venue filter.
      5. [x] DONE 2026-10-09 (in a day: ring home/near/spot, then favourite categories, start, title; Saved by date, finished ones last in one "Past" group, most recent first) — Sorting inside a day: ring proximity, then favourite
         categories; Saved view by date, past last.
      6. [x] DONE 2026-10-09 (`travel.ts`, nearer origin only, hidden for Trento/Rovereto/online; the Trento column is the agent's own estimate, check it by eye; far spot cities left out) — Travel time from Trento/Rovereto per city (from rings).
      7. [x] DONE 2026-09-30 (`ics.ts`, "📅 Calendar" in the expanded card, TZID Europe/Rome; iOS share-sheet path and a real Apple/Google Calendar import unverified) — Export an event as .ics.
      8. [x] DONE 2026-10-01: saved/hidden (`eventMarks`) and favourite
         categories (`eventPrefs`) sync, owner-only. `src/lib/eventMarksSync.ts`,
         `src/projects/events/marks.ts`, Dexie v15 (queues existing marks once).
         **Owner must apply `supabase/migrations/20261001130000_event_marks.sql`
         BEFORE shipping the client, then `npm run db:types`.** Known gap: an
         un-save is a hard delete, so an offline device pushing an older save
         later brings it back. Marks of past events are auto-deleted (`pruneEventMarks`, local + server). /events SyncCard shows only the custom-events engine.
      9. [x] DONE 2026-10-09 (`## Saved events next week` + `savedEvents` in the Life export, `/settimana` proposes where they fit; unverified on a device) — Saved/favourite events in the Sunday Life plan.
      10. [~] PARTLY DONE 2026-10-09: 14 hand-verified spot entries added (3 flagged unverified: Avio date conflict, Luci d'Artista, Artigiano in Fiera). Open: add Vallarsa/Villa Lagarina/Besenello to the trentino list in `areas.ts` then add Fiera di San Luca (17-18 Oct), Foliage Lago di Cei (18 Oct), Autunno DiVino Besenello (9-11 Oct); re-check Luci d'Artista + Avio in late October; Miart 2027 and Milan Games Week unverifiable (Incapsula); owner decides on `verified:false` for Milan Games Week; visitrovereto adapter not started. Original brief: Spot pass (after the categories/food builder finishes; owner
         OK'd 2026-09-30): hand-verified `spot.json` entries for Festa della
         Castagna, Castione di Brentonico (18 Oct 2026, from visitrovereto.it)
         and other autumn festivals around Rovereto/Vallagarina; more
         interesting big events for Bologna, Torino, Milano, plus Ferrara
         (spot ring, roughly 2.5-3 h, distance not verified); check whether
         Milan Games Week / Miart dates can be verified. Then try a
         visitrovereto.it adapter (WordPress, no feed; robots + structure
         first, skip if only fragile markup is left).
      11. [~] Interest signal (owner, 2026-10-09). Step 1 DONE: 👍/👎 on each card
         (👎 also hides; `event_interest` owner-only, features snapshot, migration
         `20261009150000` pushed). Subcategories (theatre/concerts/exhibitions/talks)
         assigned by the crawler, coverage about half. Open: UI for subcategories
         (second chip row, favourites at subcategory level, add `subcategory` to the
         feature snapshot); step 2 scoring + "your interests" page (reorder off until
         ~30 signals); seed from `~/life` only through a local path; check the card
         footer at 375 px; hand-added events as implicit 👍.
      12. [x] Interest signal step 2 DONE 2026-10-09: scoring (`interestScore.ts`), `/events/interests` page with pins, owner-only `event_interest_profile` (migration `20261009170000`), seed import (paste or `scripts/events-seed-link.ts` link), opt-in "Ordina per te" (off, needs 30 signals). Follow-ups [sonnet]: mark snapshots drop `subcategory` (sanitizeSnapshot) so saves/hides never teach `sub:*`; saved/hidden marks are pruned a day after the event so implicit evidence vanishes (keep a snapshot when pruning); zod to `dependencies`; npm alias for the seed script; pins on seed-only rows; check the filter-sheet switch on a phone.
      13. [x] DONE 2026-10-09: `supercinema` adapter (one event per film/day/time, 28 screenings of 7 films on the first dry run; one of the 8 films on the home gave none, not investigated: probably a rassegna entry), 4 ghost venue records of `cultura-trentino` dropped, cinema never collapsed in the list. Owner: Minicami October workshops added to spot.json by hand (the spot adapter gives every entry ring `spot`, so local Rovereto entries sort last in a day and show the Spot badge: a per-entry ring would need a schema + pipeline change). Cineworld Trento, Nuovo Astra, Harpo Lab: no source checked yet.
      Closing pass 2026-12-31: favourites at subcategory level too (`favourite_categories` holds ids of both levels), snapshots keep
      `subcategory`, pins on seed-only rows, zod in `dependencies`, Vallarsa among the towns, Spettacoli's kind, day and zone in the
      URL. Not done on purpose: autumn 2026 entries (past), visitrovereto adapter and Miart (no reliable dates); Luci d'Artista still
      "da confermare" until 10 Jan 2027.
      Parked: map view (only events with a venue), price/free filter (needs a
      crawler field per source), real `organizer` field.

## Full audit (2026-10-07: opus security/sync, sonnet quality, haiku docs) (moved from ROADMAP.md 2026-12-31)

Baseline: `npm run check` green (464 tests), `npm run build` green. Findings
verified by reading code; C1 re-verified by the orchestrator. Ranked; do in
order. Tag = who implements. `db push` stays orchestrator-only.

### Critical / High (data loss, security)

- [x] **C1 Pull deletes local rows once a table passes 1000 rows** [opus, S] — done 2026-10-08: `selectAll()` pages every table (`.order('id').range()`), any page error aborts the pull; 4 engine tests + fake supabase honours order/range/maxRows. Original:
      `cloudSync.ts` `pull()` selects with no `.range()`/order; PostgREST caps
      at `max_rows = 1000` and `bulkDelete` then removes every local id the
      server "didn't return". Hits `habit_checks` (~1800/yr), `life_entries`,
      `meal_entries` (~1000 in 200 days) first. Fix: page each table with
      `.order('id').range(i, i+999)` until a short page; abort pull on any page
      error; test with >1000 rows. Do this first.
- [x] **C1b Pull paging by offset can skip a row if another row is deleted between pages** [sonnet, XS] — switch `selectAll` to keyset paging (`.gt('id', lastId).order('id').limit(1000)`) + a test that deletes a row between pages; also make `flush()` use `sessionUserId()` and drop `signedIn()`. Low risk: a skipped row is re-pulled next time.
      → done 2026-10-08: keyset paging (`.gt(id).order.limit`), flush uses `sessionUserId()`.
- [x] **H1 Shop-area guests can read `shop_areas.share_token`** [opus, M] —
      → done 2026-10-08: `shop_area_tokens` owner-only table, RPCs rewritten, column dropped; migration `20261008100000_area_tokens.sql` pushed. Owner reads the token via `area_share_token`; areas created after have no link until first Share/Reset.
      column-level revoke is ineffective while table SELECT is granted, and
      realtime broadcasts the full row. A guest can re-share the invite.
      Fix: move token to an owner-only table (like `project_invites`).
      First confirm on the hosted project. Needs migration + `db push`.
- [x] **H2 Same habit checked offline on two devices → stuck error + duplicates** [opus, S] —
      → done 2026-10-08: deterministic UUIDv5 ids (`uuidV5.ts`), `uniqueViolationIsDone` + `afterPull` engine options, `dedupeChecks()`.
      random uuid vs `unique (habit_id, day)` → 23505 dead-letter, then
      duplicate local rows. Fix: deterministic id from habitId+day; treat 23505
      as already done.
- [x] **H3 Offline, the owner is treated as a guest** [sonnet, S] —
      → done 2026-10-08: `ownerCache.ts` + `useOwner.ts` (cache per user id, never on error). Not exercised offline in a browser.
      `useOwner.ts` `Boolean(null)`; Life/Meal/Sharing tiles vanish offline.
      Fix: cache last `is_owner` per user id in `safeStorage`, use on error.
      Violates local-first.

### Medium

- [x] **M1 Removing a guest from a shop area doesn't rotate the area token** [sonnet, S] —
      → done 2026-10-08: `revoke_area_guest` RPC per area.
      `Sharing.tsx` `toggleArea`/`revokeAllShop` delete rows directly; call
      `revoke_area_guest` RPC instead.
- [x] **M2 Removed guests can still sign in and rejoin** [opus, S] — join RPCs
      → done 2026-10-08: join RPCs require an `allowed_emails` row; pushed (`20261008110000`).
      (`join_project`, `join_area`) don't require an `allowed_emails` row.
- [x] **M3 Sign-out mid-pull can wipe local data** [opus, XS] — done 2026-10-08 together with C1 (`sessionUserId()` re-checked after the selects). Original: re-check
      session user id after the selects, abort if changed.
- [x] **M4 Sign-out leaves owner-only data readable on device** [opus, S] —
      → done 2026-10-08: `privateData.ts` + SyncCard offer after sign-out (manual, warns on unsynced).
      offer "remove private data from this device" (warn on unsynced outbox).
- [x] **M5 Unhandled rejections in fire-and-forget handlers** [sonnet, S] —
      → done 2026-10-08: `runSafe.ts` + `ErrorFlash` toast applied to the listed handlers.
      `void fn()` without catch: `Sharing.tsx` 400-524, `Settings.tsx` (incl.
      destructive `wipeLocal`), `Habits.tsx`, `Home.tsx:216`, life/week/*,
      `JoinProject.tsx:161`. Add a shared `runSafe()` helper → Snackbar error.
- [x] **M6 Test gaps on risky code** — [opus, M] `db.ts` upgrade-path tests
      → partly done 2026-10-08: db upgrade-path tests (v2/v4/v14), tests for todo/climb/shop/life sync, projectInvites, format, safeStorage, habit, uuidV5, privateData. Still no tests for Sharing actions (needs mocked supabase) [opus, M] and component-level tests.
      (fake-indexeddb); [opus, M] Sharing actions with mocked supabase;
      [sonnet, S] `dates.ts`, `projectInvites.ts`, `shopSync.ts`, `lifeSync.ts`,
      pure logic of climbing grades / habit streaks. Zero-test projects:
      sharing, shop-list, trips, links, climbing, habits, todo, home, settings.
- [x] **M7 Duplicated share/copy logic** [sonnet, S] — move
      → done 2026-10-08 except `shop-list/AreaManager.tsx` (two copies of share/clipboard left): new small [sonnet] task below.
      `projectInvites.shareOrCopy` to `lib/share.ts`; replace the copies in
      `AreaManager.tsx` (swallows errors), `LocalTransfer.tsx`, `EventCard.tsx`,
      `events/ics.ts`, `life/week/ExportSection.tsx`.
- [x] **M8 Split oversized files** [sonnet, M each] — `Sharing.tsx` (530, one
      → done 2026-10-08 for Sharing, Events, Links, Trips, MealDiary, `events/custom.ts` (towns split). Not split: `events/model.ts`, `db.ts` (no clean seam).
      component), `Events.tsx` (535), `Links.tsx`, `Trips.tsx`, `MealDiary.tsx`,
      `db.ts` (776: row types vs schema versions), `events/custom.ts`.
- [x] **M9 Contrast: ~138 `text-slate-400`** [sonnet, S] — fails AA for
      → done 2026-10-08: ~25 weak `text-slate-400` fixed (the rest were already 500/dark:400), bar legends, grade label no longer clips. SVG axis labels in NutritionTrends have no dark variant (open, XS).
      informative text; bump to slate-500/600. Add legend text to colour-only
      bars (`NutritionTrends.tsx:150`, `Climbing.tsx:181`).

- [x] **M7b AreaManager still has its own share/clipboard code** [sonnet, XS] — use `lib/share.ts` (`shareOrCopy`); the current `.catch(() => {})` swallows failed shares.
      → done 2026-10-08 (also fixed JoinArea showing "[object Object]" for Supabase errors).
- [x] **F1 Follow-ups from the 2026-10-08 fixes** [sonnet, S] — SyncCard render test (no React test setup yet); "Remove private data" entry in Settings while signed out; show the new "not invited any more" error clearly in JoinArea/JoinProject; reword the `cloudSync.ts` `share_token` comment; `docs/NEW_PROJECT.md` mention `uniqueViolationIsDone` / `afterPull`.
      → mostly done 2026-10-08: not-invited message, comment, NEW_PROJECT docs, Settings "Remove private data". Still open: SyncCard render test (no React test setup).
- [x] **F2 Verify on the hosted project** [orchestrator] — OBSOLETE 2026-12-18: KS5 (`20261216120000_remove_unused_projects.sql`, applied on the hosted project) dropped `shop_areas`, `shop_area_tokens` and the `/join/<token>` route, so the checks below have nothing left to test; guest offline behaviour is covered by e2e `learning-guest` / `sync-switch`. Original — as a guest: `select share_token from shop_areas` fails, `shop_area_tokens` returns 0 rows; an old `#/join/<token>` link still resolves; phone check offline (owner tiles stay, habit toggles sync). L9 stays open (typing the two `any` in `cloudSync.ts` breaks ~18 `TableSync` declarations because Dexie `Table` is invariant).

### Low

- [x] **L1 Un-retryable errors retried 8×** [sonnet, XS] — classify 22xxx and
      → done 2026-10-08.
      42703/PGRST204 as poison (`cloudSync.ts:158`).
- [x] **L2 Realtime handler doesn't take the engine lock** [opus, XS].
      → done 2026-10-08.
- [x] **L3 Guest's first sign-in pushes pre-sign-in local rows into the
      → done 2026-10-08: documented in ARCHITECTURE "Known behaviours".
      owner's shared table** [haiku, XS] — document, or confirm before push.
- [x] **L4 Date columns lack format check** [sonnet, XS] — `climb_sessions.date`,
      → done 2026-10-08 (pushed).
      `climbs.date`, `habit_checks.day`; `NOT VALID` regex, new migration.
- [x] **L5 `jwt_email()` search_path not pinned** [haiku, XS] — new migration.
      → done 2026-10-08 (pushed).
- [x] **L6 `join_area` adds owner as member; stale `db.ts:744` comment** [haiku, XS].
      → done 2026-10-08 (db.ts comment + join_area owner skip).
- [x] **L7 Bundle: `Card-*.js` 359 KB is supabase+dexie vendor chunk** [sonnet, S] —
      → done 2026-10-08: `vendor-supabase` 204 KB + `vendor-dexie` 104 KB; lazy supabase import not done.
      `manualChunks` for supabase/dexie; lazy supabase import [opus, M] optional.
- [x] **L8 Date formatting duplicated** (`toLocaleDateString('it-IT')` in
      → done 2026-10-08.
      Climbing/SessionCard/Events) [haiku, XS] → helper in `lib/dates.ts`.
- [x] **L9 `cloudSync.ts:48,66` `no-explicit-any`** [opus, S, optional]. DONE 2026-12-02.
- [x] **L10 Spot-checks** [haiku, XS] — PARTLY DONE 2026-10-09: `npx knip` run (88 unused exports, nearly all deliberate: the `*Sync.ts` wrapper surface and constants the tests use; only `scripts/icons/build-icons.mjs` is unreferenced; nothing removed). The empty/loading-state and `w-8` checks still need a look on a phone. Original: — empty/loading states in `LifeImport`,
      `TrackersSection`; `w-8` grade label clipping; try `npx knip` for dead exports.
- [x] **L11 Docs hygiene** [haiku, XS] — README (19 lines) lacks Supabase
      → mostly done 2026-10-08: README + scripts table + NEW_PROJECT placeholder; `.claude/` tracking is still an owner decision.
      setup + events crawler; document `format`, `preview`, `prepare`,
      `life:*`, `db:types`; `.claude/` is git-ignored (agents/commands exist
      only on the owner's Mac): decide whether to track `.claude/agents` and
      `.claude/commands` so a fresh clone works (owner decision).

Done in this audit: `docs/ARCHITECTURE.md` brought in sync (meal-diary,
`projectInvites`, `trip_*`/`habit_checks` tables, owner-only list, db-push policy).

## Full audit, round 2 (2026-10-08: events crawler + CI, Life, config/deps): done items (moved from ROADMAP.md 2026-12-31)

### Crawler / CI

- [x] **E1 Good events lost for good when the previous file can't be fetched** [opus, S] —
      → done 2026-10-08: `scripts/events/previous.ts` (3 tries with backoff, 404 = first run), exit 1 without writing when the previous file is unreadable and a source has nothing to fall back on, or the total falls under 50% (`EVENTS_FORCE=1` / workflow `force` input overrides); `_site.yml` gate rejects invalid or 0-event files. E2 can reuse `unprotectedSources`.
      `crawl.ts` `loadPrevious` is one 20 s fetch, null on any error; a failing
      source then publishes 0 events and the next run accepts 0 (`prevCount` 0).
      Only gate is `test -s` (`_site.yml:67`). Fix: retry `loadPrevious`; exit 1
      (no deploy) when no previous file AND a non-`mayBeEmpty` source failed;
      refuse to publish below ~50% of the previous total unless `EVENTS_FORCE=1`.
- [x] **E2 A broken source can publish 0 and look healthy** [sonnet S + opus S] —
      → done 2026-10-08: markup checks throw in tcvi/padova/muse/filarmonica; `zeroSince`/`lastNonZero` in source status and a `suspiciousZeros` warning for sources that drop from >=5 events to 0.
      ~18 adapters are `mayBeEmpty`; `tcvi.ts:99`/`padova.ts:135` claim a markup
      throw that doesn't exist; `muse.ts:153` and `filarmonica.ts:142` return
      `[]` on a bad response. Add markup checks like `teatrogrande.ts:77` [sonnet];
      health warning when an ok source drops from >=5 events to 0 (persist
      `zeroSince`) [opus].
- [x] **E3 Dedup merges different showings on the same day** [opus, S] —
      → done 2026-10-08: timed events dedupe on title + exact start + city; an all-day record joins a timed one only when that day has exactly one showing. Follow-up: compare event counts after the next crawl (showings that used to merge are now separate).
      key = title + date + city (`pipeline.ts:148`); 17:00 and 21:00 collapse.
      Key timed events on the instant, keep the day key for all-day; add test.
- [x] **E4 Offset-less times depend on the runner's time zone** [sonnet, XS] —
      → done 2026-10-08: offset-less times read as Europe/Rome via `localToIso`; tests pass under TZ=UTC and TZ=Europe/Rome.
      `time.ts:86` `normalizeIso` uses `Date.parse` (UTC in CI, 2 h shift) for
      openpa, trentinospettacoli, padova. Use `localToIso`; set `TZ` in the script; test.
- [x] **E5 Deploy job holds Pages-write for the whole job** [opus, S] — split
      → done 2026-10-08, FIRST REAL RUN OK (push 07f65ad, run 37771240842: build 46 s, deploy 10 s; deploy found the artifact, `configure-pages` worked with only pages/id-token, the reuse path and the events.json gate passed, live site/manifest/icons verified). Still to observe: the next scheduled crawl (04:23 UTC) or a manual `crawl.yml` run, which exercises the new crawler guards and the `health` job (summary only, no issues). Original: `_site.yml` split into `build` (contents: read) and `deploy` (pages/id-token), actions pinned by SHA (setup-node v7.1.0 is from today). First-run watch list in docs/CI.md: deploy finds the artifact, `configure-pages` permissions, `github-pages` environment rules, health job still gets `crawl_health`.
      build (`contents: read`) from deploy; pin actions by SHA; Dependabot is on.
- [x] **E6 One bad carried-over record blocks every crawl** [sonnet, S] —
      → done 2026-10-08: `validPreviousEvents()` drops bad carried-over records with one warning.
      previous records aren't schema-checked (`schemas.ts:33`); a record without
      a title throws in `dedup` outside the per-source try. Validate and drop.
- [x] **E7 Degraded crawls are silent** [sonnet, S] — more than 1/3 sources failing
      → done 2026-10-08, changed the same day on the owner's rule that everything stays local: the `health` job in `crawl.yml` only writes a `::warning::` and a run summary (no permissions, no GitHub issues). Per-job permissions.
      only prints `::error::`; open an issue or fail a separate step; also on
      sources stale for over 7 days.
- [x] **E8 Hardening, low** [sonnet, S each] — response size cap (~5 MB) in
      → client part done 2026-10-08: `isValidEvent` drops malformed events, a 0-event file never overwrites the Dexie cache.
      → PARTLY done 2026-10-08: 5 MB body cap, refusal of non-http(s) and private/loopback/link-local hosts on every redirect hop (literal host only, no DNS), `absUrl` on url/image. Still open: client-side `model.ts:140` / `Events.tsx:80` (drop malformed events, never replace the offline cache with an empty file) [sonnet, S].
      `http.ts`; block private/link-local redirect targets and non-https in
      fetched URLs (`ogimage.ts:99`, filarmonica, muse); `absUrl` on url/image
      in `toEvents` (`pipeline.ts:132`); client: drop malformed events and don't
      overwrite the offline cache with an empty file (`model.ts:140`,
      `Events.tsx:80`).
- [x] **E9 Small** [haiku, XS] — retry image fetch network errors next run
      → all done 2026-10-08: reused `events.json` older than 3 days emits a warning (never fails the deploy).
      → PARTLY done 2026-10-08: image network errors retried next run, `timeout-minutes: 30`, spot.json unique ids + known categories. Still open: warn when the reused `events.json` is over 3 days old [haiku, XS].
      (`ogimage.ts:107`); `timeout-minutes: 30` on workflows; warn when reused
      `events.json` is over 3 days old; `spot.json` unique ids + known categories
      (`pipeline.ts:101`, `spot.ts:39`).
- [x] **E10 Adapter tests** [sonnet, M] — fixtures for openpa, filarmonica,
      → done 2026-10-08: fixture tests for openpa, filarmonica, arteven, padova, ical (30 tests, pass under TZ=UTC and Europe/Rome); no adapter bugs found.
      arteven, padova, `adapters/ical.ts` (only muse/trentinospettacoli tested).

### Life

- [x] **LF1 Import link leaves the whole plan in browser history** [sonnet, XS] —
      → done 2026-10-08: `?d=` stripped with a replace navigation after decoding, save uses replace, 200 KB input cap, `settimana.md` says to use a non-syncing browser or paste. Limit: a syncing browser may have recorded the URL at first load, so the settimana instruction is the real protection.
      `LifeImport.tsx:27-54` reads `?d=` and never strips it; `/settimana` opens
      it in the default browser, and a syncing browser carries the plan off the
      Mac, against the owner's rule. Strip with `replace: true` after decoding;
      `settimana.md`: use a non-syncing browser or a paste-only fallback.
- [x] **LF2 Stale day after midnight** [sonnet, S] — `weekKey()`, tracker
      → done 2026-10-08: `useToday()` (visibility/focus + midnight timer).
      `today`, `isMonday` computed at render only; an app left open overnight
      logs onto yesterday. `useToday()` hook (visibility + midnight timer).
- [x] **LF3 Re-import hides logged history silently** [sonnet, S] — warn "N
      → done 2026-10-08: preview lists "N logged entries will be hidden" per removed tracker.
      logged entries will be hidden" per removed tracker id in the preview.
- [x] **LF4 History chart misreads future/missing weeks** [sonnet, S] —
      → done 2026-10-08: `chartPoints.ts` (weeks <= current, x by elapsed weeks).
      `ProgressChart.tsx:38-60`: filter `week <= current`, x by weeks elapsed.
- [x] **LF5 Sunday answers can't be given late** [opus, S] — previous week is
      → done 2026-10-08: last week takes Sunday answers/check-ins until Tuesday 23:59 or until exported. "Exported" is a per-device mark in localStorage (`dashboard:life-exported`) set by Export/Share; it does not sync (other device uses the Tuesday cutoff). Follow-ups: label History "until Tuesday", `docs/HANDOFF-life.md` §2.2.
      read-only; allow Sunday/check-in edits until exported or Tuesday.
- [x] **LF6 Parsing/export robustness** [sonnet, XS] — triple backticks in text
      → done 2026-10-08: longer export fence + robust parser, control characters rejected, over-cap arrays short-circuit, 200 KB input cap.
      break the export fence/status script (`export.ts:152`,
      `life-things-status.ts:51`; use a longer fence); over-cap arrays still map
      every item (`validate.ts:218`, freeze); cap input before `JSON.parse`.
- [x] **LF7 Small** [haiku, XS] — Share button hands the food-included week to
      → done 2026-10-08.
      any share target (warn or remove, `ExportSection.tsx:46`); unknown
      `meal` value gives a NaN sort (`meals.ts:33`).
- [x] **LF8 Life tests** [sonnet, S] — export round-trip incl. backticks,
      → done 2026-10-08: `life-things-match.ts` extracted, `matchBatch` pure, 10 tests; export round-trip, chart and midnight tests were added earlier.
      `life-things-*` matchers (extract pure fns), `ProgressChart` point
      builder, midnight rollover.

### Dependencies / config

- [x] **D1 `npm audit`: 9 vulns (8 high)** [sonnet, XS] — transitive build-time
      → done 2026-10-08: `npm update` + `npm audit fix` (0 vulnerabilities, 960 KiB precache, 557 tests). `oxlint` is pinned to 1.72.0: 1.87 adds React-compiler rules (`set-state-in-effect`, `purity`) that fail in ~15 existing places (see D4).
      (postcss, source-map-js, browserslist, nanoid, brace-expansion, fast-uri)
      plus `react-router-dom` (RSC-mode CSRF; this SPA doesn't use RSC mode).
      `npm audit fix` + `npm outdated` bumps (supabase-js 2.117, react 19.3,
      vite 8.3, dexie 4.4.6); run check/build; no majors (ts 7, pwa 2).
- [x] **D4 Adopt the newer oxlint React rules** [sonnet, M] — bump oxlint past 1.72 and fix the ~15 `react/set-state-in-effect` and `react/purity` (Date during render) findings in UpdateToast, useOwner, InstallHint, LifeEditor, JoinProject, LocalTransfer, AreaManager, Sharing, Events, TrackersSection, MealDiary, useSections, Habits, TrackerRow; then unpin. Combine with LF2 (`useToday()`), which removes several `Date` calls from render.
      → done 2026-10-08: oxlint 1.87.0 pinned exact. 3 findings fixed properly (InstallHint, useOwner, AreaManager), 8 suppressed with a reason each (false positives for fetch-on-mount and wall-clock effects, or risky rewrites). `useOwner` and `AreaManager` changed logic and have no tests: add a render-test setup (UI1 smoke) when possible.
- [x] **D3 PWA polish** [haiku, XS] — add apple-touch-icon to the manifest,
      → done 2026-10-08 except a dedicated maskable icon (needs a designed asset): apple-touch-icon in the manifest, `engines` node >=22, `.nvmrc`.
      a dedicated maskable icon, `engines`/`.nvmrc` (CI uses Node 22, Mac 24).

## Phone-first week and home (owner, 2026-11-05): done items (moved from ROADMAP.md 2026-12-31)

- [x] Life: add lines from the phone, done 2026-11-05 (`1babba1`). `AddLine` under Daily focus
      (`!` prefix = Urgenze, appends via `addDayFocus`) and under Weekly focus (`addFocus`, max 3);
      the weekly block shows on an empty week; on a week with no plan the button **Inizia la
      settimana** (`startQuickWeek`) builds a plan from last week's rules and Sunday questions
      (no trackers, tasks or check-ins: habits are live from the Habits page).
- [x] Home: **Riordina** mode, done 2026-11-05 (`6dae66b`, `f6aede9`). ▲▼ moves a section,
      ◀▶ moves a card inside its section, sort option "Mio ordine"; per device in localStorage
      (`dashboard:home-area-order`, `dashboard:home-project-order`).
- [x] ~~Milan 9-13 Nov~~ PAST (trip over, closed 2026-11-30) [owner]: no verified board-game/creative event found; Milan is a spot area
      (hand-curated). If the owner finds one, add it with `/add-spot-event`. Frecciarossa times
      were not confirmed (no November timetable found); check Trenitalia.
- [x] ~~Learning offline before leaving~~ PAST (closed 2026-11-30; the real-device pass is L9) [owner]: after the deploy open the app online on iPhone and
      iPad, accept the update prompt, open one module of each course, test one in airplane mode.
      iOS keeps the Home Screen icon from install time: a new icon needs remove + re-add (sync first).

## Audit 2026-11-18 — overlaps, bugs, refactors (from TH2) (moved from ROADMAP.md 2026-12-31)

Seven read-only audits (Learning, Life, Events, Habits+Meal diary, list projects, app shell,
src/lib+sync). Order: data-correctness bugs first, then the shared foundations the projects keep
re-implementing, then per-project refactors. Do ONE at a time; owner picks.

### A. Bugs that lose or corrupt data
- [x] A1 **Saved quiz answers can point at the wrong option** [opus, S–M]: `learning/courses/kit.ts:29` **DONE 2026-11-18** (author-order index +10 in `selected`, no migration; `engine/quizAnswer.ts`; old rows read safely, not rewritten).
      seeds the shuffle with `id|text`, rows store `selected` as a shuffled index, so any wording
      edit (L16/L22 do this constantly) moves old answers; QuizTab shows ✗ next to "Esatto.".
      Seed by id or store the author-order index; guard old rows; test.
- [x] A2 **Vocabolario progress keyed by theme** [opus, M]: `vocab/progress.ts`, `vocab/store.ts:15` **DONE 2026-11-18** (key `vocabolario:_words:<wordId>.<lang>`; rewrite of old rows through the engine whenever found, idempotent; batched writes; WS0 word moves are now safe).
      key `vocabolario:<themeId>:<wordId>.<lang>`; WS0 word moves orphan known-marks and Ripasso
      drops them. Key by word id + one-time rewrite through the engine. Before more WS0 moves.
- [x] A3 **Outbox shield not scoped to the table** [opus, S]: `cloudSync.ts:536` (and pull shield **DONE 2026-11-18** (`shieldKey(table,rowId)` in pull + realtime; 2 regression tests).
      :473) match `rowId` across tables; `event_marks`/`event_interest` share the event id, learning
      ids repeat across 4 tables. Key by `table\0rowId`.
- [x] A4 **Backup restore bypasses the outbox** [opus, M]: `backup.ts:78-85` bulkPuts without **DONE 2026-11-18** (restore through each engine's `upsertMany` in one transaction; `rowShapeUpgrades` shared with db.ts upgrades; newer local row wins; guests queued too — dead-letter keeps the row, a local-only restore would be wiped by the pull; `files` Blobs left out of backups like sketches).
      queueing → signed in, the next pull deletes restored rows; old backups skip shape upgrades
      (db.ts v3/v5/v9/v15). Route synced tables through `upsertMany`, normalise old shapes.
- [x] A5 **Home habit counts wrong** [sonnet, S]: `homeToday.ts:16-23`, `Home.tsx:188-195` count **DONE 2026-11-18** (`habitProgress` on `deriveHabitDays`, one helper for Home badge + TodayPanel; 12 tests).
      any check as done (rest/missed/partial) and "don't" habits / ended cycles as remaining;
      TodayPanel disagrees. Use the HB2a hook.
- [x] A6 **Wipe device data** [sonnet, S]: `Settings.tsx:151-159` no unsynced warning, unguarded **DONE 2026-11-18** (outbox warning, Dexie first then `clearKeysExcept` keeping the Supabase session, armed resets after 5 s/blur).
      `localStorage.clear()` (signs out, half wipe if storage blocked), armed state never resets.

### B. Small bugs, one batch per project [sonnet, S each]
- [x] B1 Events: date chip remembered across days (`useEventFilters.ts:100,124`, don't store **DONE 2026-11-18** (chip not stored, Rome day in marks, Shows merges custom events, comments).
      `chip`); `marks.ts:140` isPastEvent uses device day not Rome; Spettacoli ignores hand-added
      events (`Shows.tsx:76`); stale comments Events.tsx:61,125.
- [x] B2 Learning: Ripasso count home vs page (`TodayBlock.tsx:68` no `keep` filter); Today frozen **DONE 2026-11-18** (`review/content.tsx` useReviewQueue shared by home and page; useToday; resets remove Ripasso rows; `resetWrongQuiz` still leaves them — follow-up).
      (`TodayBlock.tsx:67`, `ReviewPage.tsx:186`); Vocab deck end links to Ripasso; `setWordKnown`
      writes per language outside a transaction; per-module resets leave `learning_reviews` rows.
- [x] B3 Shell: page opens of sub-pages not counted (`Layout.tsx:40` exact match); sidebar **DONE 2026-11-18** (`activeProjectId` in Layout, `useAreaOrder` shared by Home + Sidebar, `PRIVATE_DATA_LABEL`, shared Chip in Sharing, `downloadBlob`, accent tokens on Home).
      ignores Home area order (`navModel.ts:23`); reverse no-op in "Mio ordine" (`Home.tsx:154`);
      private-data texts omit Learning (Settings.tsx:91,103, SyncCard.tsx:138); Sharing chips
      without aria-pressed/✓; downloads revoke the URL right after click (Safari) →
      `downloadBlob()`; Home dead `planned` branch + hard-coded indigo.
- [x] B4 Lists: shop items deletable only by swipe (`ShopList.tsx:97`); climbing delete without **DONE 2026-11-18** (shop ✕ button, climbing Undo + `restoreSession`, hotkeys, idea titles editable via `updateText`, subtitles).
      Undo / with confirm (`SessionCard.tsx:56,134`); hotkeys missing on IdeaList/Trips/Climbing;
      idea titles not editable (`IdeaList.tsx:111`); "Saved on this device" copy on synced pages.
- [x] B5 Habits: experiments past `cycleEnd` but not archived still count misses; `habitStats` **DONE 2026-11-18** (tile "Cycle ended Nd ago: judge it"; habitStats already once per tile; MealDiary on useToday).
      twice per tile (Habits.tsx:184,188). Meal diary: `new Date()` in render (MealDiary.tsx:28).

### C. Shared foundations (each removes N copies)
- [x] C1 **`src/lib/dates.ts` is the one date module** [sonnet, S–M]: move `life/model/dates.ts` **DONE 2026-11-18** (`adb8bf5`; relativeTime x2 kept: different wording; backup filename keeps UTC date).
      in (re-export), add `monthKey`, keep events' Rome/UTC variants as named exports; replace
      addDays x7, weekStart x4, daysBetween x3, inline YYYY-MM-DD x5 (incl. `habitSync.ts` daysInRange),
      the two `formatDate` (rename `format.ts` one to `formatDateTime`), relativeTime x2. Move
      `useToday` to `src/lib`. Reference: `life/model/dates.ts` + its tests.
- [x] C2 **UI kit** [sonnet, S each]: `SegmentedTabs` (roving focus; 7 copies: Habits, ModulePage, **DONE 2026-11-18** (`35c1575`, `e07d8a7`, last commit: SegmentedTabs on 5 of 7 (Home and WeighedToggle are not single-choice), CollapsibleSection, BackLink, field.ts, SectionTitle, Switch, Stat, useLongPress, useModalDialog, Learning FlipCard (not Ripasso); events FilterPanel keeps its own Section; inputs now 16px on phones).
      VocabPage, Events, PeoplePicker, MealParts, Home), `CollapsibleSection` (Life + events
      FilterPanel), `field.ts` input/select/date classes (10 constants, 48 inline), `SectionTitle`
      (18), `Switch` (4), `Stat` (2), `useLongPress` (2), `FlipDeck` (3, learning), `PageHeader`
      `back` prop (6 learning pages), `useModalDialog` (Sheet + CommandPalette).
- [x] C3 **`useConfirm()` dialog** [sonnet, M]: replaces 13 `window.confirm` + 3 two-tap buttons; **DONE 2026-11-18** (`289c667`, `confirm()` + ConfirmHost).
      duplicated confirm texts move to `privateData.ts` / `syncHealth.ts`.
- [x] C4 **One engine registry `lib/engines.ts`** [opus, M] **DONE 2026-11-30**: App.tsx start list, `syncHealth`
      watchedEngines, `privateData` local/remote lists derive from it; test vs registry `ownerOnly`;
      NEW_PROJECT gains the step. Trim the unused `flush`/`useStatus` exports of the 16 wrappers.
      BUILT 2026-11-30: `engines.ts` (label, path, sync, privateScope owner/user, start) feeds App.tsx
      `startAllSync`, syncHealth, DataView/SystemStatus, backup, privateData, SY1 `enginesFor`, invite-join kick;
      `engines.test.ts` checks it against projects.ts, every `*Sync.ts` engine, delete_my_cloud_copy and
      privateData. transferSync now starts after the engines. Follow-ups [sonnet, XS]: drop unused wrapper
      `syncNow` exports; derive `PRIVATE_DATA_LABEL` from engines; new-project.mjs "1 manual edit left" text.
- [x] C5 Text helpers [sonnet, XS]: accent fold (10 copies → `fuzzy.normalize`), FNV hash (3), **DONE 2026-11-18** (`4102c60`).
      `useLazyChunk`, image downscale (learning `photo.ts` = events `image.ts`), Things URL (2),
      `useLinkImport` for the 4 "?d= link → preview → Save" screens (caps differ).
- [x] C6 Shared auth/owner store [opus, M] **DONE 2026-11-30** (`lib/authStore.ts`, one listener, one `is_owner` per user change): 26 `useAuth` subscriptions; `useOwner` refires the
      `is_owner` RPC on every token refresh per mounted user. One `useSyncExternalStore`.
- [x] C7 Shared OTP login form + `friendlyError` [opus, M] **DONE 2026-11-30** (`OtpLoginForm`, `lib/email.ts`, `lib/friendlyError.ts`; SyncCard + join pages in Italian; fixed paste of "123 456" truncated by maxLength): JoinProject, JoinArea, SyncCard;
      email normalised differently (SyncCard trims only).
      Follow-ups DONE 2026-11-30 (Italian confirms/health/dead message, `relativeTimeIt`, friendlyError in
      Sharing/AreaManager, JoinArea joining ref, EventsWideLayout). Were: translate `removePrivateDataConfirm`, `discardDeadConfirm`,
      `PRIVATE_DATA_LABEL` "and", engine `lastError` strings; Italian `format.relativeTime` (replaces the
      local one in SyncCard); `friendlyError` in Sharing/AreaManager & co.; JoinArea join effect `joining` ref guard.

### D. Per-project refactors
- [x] D1 **`ListPage<T>`** [opus API, sonnet ports, M] — 2026-12-02: all tags on collapsed rows, synchronous TagEditor clear,
      rename/merge-tag sheet (`tags.manage`, ListTagSheet) DONE; Shop list port WON'T DO (area selector, per-area
      queries and sharing don't fit ListPage's static query). Earlier: API + Todo/Book/Boardgame ports + scaffolder DONE 2026-11-30 (`components/ListPage/`, IdeaList deleted, Todo 170 → 30 lines, e2e list-page); ShopList empty state, Links/Trips onto `ChipFilterBar`/`TagEditor`/`PeopleEditor` DONE 2026-11-30; `flag` option (gift ideas). `labels` option DONE 2026-11-30 (English defaults); places + climb-wishlist configs DONE 2026-11-30. Open [sonnet]: show all tags on collapsed rows (only the first few now); TagEditor clears the input after the
      async save, so a tag typed right after Enter can be wiped (e2e waits for it; make the clear synchronous); rename-tag sheet in ListPage; Shop list port. Original:: generalise `IdeaList` with optional done
      sections, notes, editable title, tags (from links), people (from trips), groups, random pick;
      `useGuestViewer()` + list empty state (7 copies). Then Todo, book/boardgame, later Shop.
      Makes gift ideas / places / climbing wishlist config-only. Then update the scaffolder
      (`scripts/new-project.mjs:135+`, dark-only classes).
- [x] D2 **Events vocabulary single source** [opus, M] **DONE 2026-11-30** (`events/shared/vocabulary.ts` + `places.ts` 200 rows replace 5 town tables; all 1762 events same area/ring; `model/` folder; Events.tsx 688 → 390; `filecheck.ts` replaces the inline workflow validator; e2e events.spec): categories, areas, subcategories and one
      `places.ts` row per town in `src/projects/events/shared/`, imported by `scripts/events/*`
      (5 town tables today). Then split `model.ts` (513) and slim `Events.tsx` (700; reuse
      `useInterestRows`); move the `_site.yml:86-98` inline validator to a script.
      Follow-ups [sonnet, XS]: ~~wide-layout grid out of Events.tsx~~ DONE; fill `rovereto` minutes for
      Lana, Chiusa, Valpolicella and Emilia towns in places.ts.
- [x] D3 **Life** [sonnet]: split `lifeSync.ts` DONE 2026-12-02 (tables/weeks/entries/lists/dayFocus/engines parts,
      same exports); ~~lazy the `courses` import in `WeekBody.tsx:5`~~ DONE 2026-11-18 (registry +
      `useLoadCourses`; precache 3825 → 1684 KiB, 13 course chunks runtime-cached; e2e Life offline); ~~delete unused `week/ChoresSection.tsx`~~ DONE 2026-11-30; split `lifeSync.ts` (906) after C4 [M].
- [x] D4 **db.ts version blocks** [opus, S] **DONE 2026-11-30** (2033 → 1346 lines, schema per version proven identical v1–v32, `CURRENT_STORES` + on-disk layout test from v1/v17/v32): 690 lines repeat every table per version; keep only
      changed tables, `db.upgrade.test.ts` as net.
- [x] D5 `transferSync` [opus, S–M] **DONE 2026-11-30** (Dexie v33 `transferDeletes` removal queue, status in sync health via `healthSources`, errors on the page; follow-ups [sonnet, XS]: back-off timer, per-file error, health says "file(s)"): offline delete leaves Storage objects, errors swallowed,
      not in sync health.
- [x] D6 DX [sonnet, S]: ~~vitest `include` without `*.test.tsx`~~ DONE 2026-11-30; pre-commit `vitest related` DONE
      2026-12-02; lazy supabase client = L7 (39 files, not contained, optional); e2e in CI won't do (stays local);
      pre-commit could run `vitest related`; lazy supabase client (L7 half); e2e not in CI.

### E. Owner decisions (asked one at a time when reached)
- [x] E1 Streaks app import → **owner 2026-11-18: retire it.** Task E1a below.
- [x] E1a **Retire the Streaks import** [sonnet, S, after HB2]: drop streaks from the `/oggi` link **DONE 2026-11-18** (route, skill, `/oggi` part, "Old habits" removed; parser kept for `/settimana` import + History; Sunday "why" no longer counts Streaks misses). Then (owner, same day) removed from `/settimana` round trip, Month view and `/month` too; old week JSON with `streaks` still imports (field ignored); stored rows kept, no longer rendered (History chart fallback dropped).
      (`scripts/life-oggi-link.ts`, `LifeToday.tsx`), the `/streaks` skill and route, "Old habits"
      on the live week (`WeekBody.tsx` ~189-213: TrackerRow live branch, StreakRow,
      useStreakList); History keeps its read-only branch; update HANDOFF-life + docs.
- [x] E2 Learning L7/L8 tied to the Open Move interview → **owner 2026-11-18: keep both.**
- [x] E3 "Ideas / later" → **owner 2026-11-18: regroup as proposed** (done: keep as list configs,
      folded, real projects; dropped ones archived).
- [x] E4 PWA precache of course chunks → **owner 2026-11-18: opened courses + a button.**
- [x] E4a **Courses cached when opened, plus "Scarica per offline"** [opus, S–M, after A2]: in **DONE 2026-11-18** (`learn-course-*`/`learn-vocab-*` chunks runtime-cached CacheFirst unless statically imported; `home/OfflineDownload.tsx`; 2 e2e). Saving only lands with D3 (WeekBody static `courses` import pins 10 chunks): 3.8 MB → ~1.7 MB.
      `vite.config.ts` (vite-plugin-pwa/workbox) keep course content chunks out of the precache
      (globIgnores by chunk name) and serve them CacheFirst via runtimeCaching; a course opened
      online once works offline. Learning home gets a "Scarica per offline" button that loads
      every course chunk (call each registry loader) so the runtime cache fills, with a done
      state. App shell, engine and Ripasso stay precached. Note: deliberate exception to "every
      page fully offline" for courses never opened (owner choice). Verify with a build: precache
      count/size before vs after; offline test of an opened vs unopened course.

### F. Roadmap/doc hygiene [orchestrator, S]
- [x] F1 Tick/compact stale items, done 2026-12-14: 9 fully done sections archived (Links, the
      September "Resume here", Icons, Engineering quality, Siti, Sync opt-in, Habits and Life 1
      Dec, Import hub, Engine attention; 2673 → ~2200 lines); L8 canceled, L9/T4/MO5 ticked as in
      Things; Subscriptions idea noted against MO22. The Learning tidy (L17 → R4/R6/R7, L19 a–f)
      stays with L17; the Events open items with the Events queue.
- [x] F2 Docs, done 2026-12-14: HANDOFF-life.md §2.2 rewritten for today's week screen (Oggi
      on top, movable blocks, Habits panel instead of trackers, attention line, Life Engines in
      the month review); Learning `engine/store.ts` header (checklist ticks are synced, only the
      sketches stay local). Earlier: CLAUDE.md, ARCHITECTURE.md, COURSES.md, db.ts.
- [x] F3 Evaluate branch `worktree-ts-strict-audit`, done 2026-12-14: nothing left to port (main
      already has `exactOptionalPropertyTypes` in tsconfig.app/node). Worktree and branch removed,
      with the stale `worktree-roadmap-new-ideas` (July ROADMAP edit, superseded; owner OK).
- [x] F4 Sync: split a refused batch in halves [opus] (Things "F4 Sync: blocco rifiutato diviso a
      metà"). MO29 replays a refused run one row at a time (up to 500 requests); bisect instead, keeping
      the per-row dead-letter rules. Only worth it if refused batches show up (guests, RLS).
      DONE 2026-12-18: `bisectRun` in `cloudSync.ts`, only for poison refusals (RLS, 22xxx/23xxx, unknown
      column): halves in order down to single rows, which take `flushEntry` (23505-as-done, dead-letter);
      5xx/429 keep the old path (one counted try on the first row), unreachable/auth stop. One bad row in
      64 = 13 requests instead of 65. Tests in `cloudSync.test.ts` (batched push).

## Strumenti 🧰 (owner, 2026-11-20) (moved from ROADMAP.md 2026-12-31)

Owner wants small self-contained tools in their own section: one home tile **Strumenti** opens
`/strumenti`, a picker listing the tools (Local Transfer, Zine, future ones). Hard requirements:
every tool works **offline** and **signed out**, and is **shareable with friends by plain link**
(no login, no invite, like Events `public: true`). Tools keep their own paths (`/local-transfer`,
`/zine`); a tool is a registry entry with `tool: true`, hidden from the home grid and sidebar,
listed in the picker. Local Transfer keeps id, path and its cloud sharing (project_members): its
local part already works for anyone with the link; the cloud part still needs an invite.

- [x] T1 Strumenti section [sonnet, S], done 2026-11-20 (build + 1507 tests green; tool routes
      highlight Strumenti and count its opens; Strumenti also listed as public on /sharing): `tool?: boolean` in `ProjectMeta`; registry entry
      `strumenti` (area utility, path `/strumenti`, `public: true`); `local-transfer` gets
      `tool: true`; Home and sidebar skip tools; picker page `src/projects/strumenti/` with one
      card per tool (Local Transfer card shows the file stats Home showed) and a **Condividi
      link** button (Web Share, copy fallback) giving the plain `#/<path>` link.
- [x] T2 Zine in the dashboard [opus, M], done 2026-11-20 (Playwright: 8-page booklet = 4 A4 PDF
      pages 8|1 2|7 6|3 4|5, works offline from the SW; own ~70-line PDF writer instead of jsPDF;
      modern-screenshot at 250 dpi; @fontsource woff2; fixed white-as-transparent over paper and
      tape handles; Chromium only, Safari unverified): port `public/tools/zine/` (vanilla editor, untracked)
      to `src/projects/zine/` as a module mounted by a React page `Zine.tsx` (no iframe); fonts
      self-hosted (no Google Fonts) so it works offline; keep its own IndexedDB store; **Scarica
      PDF** button: imposed sheets rendered client-side to a PDF file (iOS: share sheet with the
      file, else download); keeps the print path too. `public/tools/` deleted 2026-11-20 (owner OK).
- [x] T3 Wire Zine [orchestrator, XS], done 2026-11-20 (also restored the /strumenti route lost
      when T2 reverted its temp route; tile PNGs for strumenti + zine via choice.json): registry entry `zine` (`tool: true`, `public: true`,
      path `/zine`), route in `App.tsx`, build, offline check.
- [x] T4 Real-device pass [owner]: iPhone/iPad open a tool link signed out, airplane mode, — DONE: ticked in Things by the owner (F1 2026-12-14).
      Scarica PDF.
- [x] T7 Zine on iPhone/iPad [opus, M] (owner, 2026-11-20), done 2026-11-20 (WebKit iPhone 13/15 +
      iPad 11 portrait/landscape flows green, PDF in WebKit 4 A4 pages; iOS keyboard untested -> T4): phone = compact top bar +
      bottom toolbar, one page fitted with swipe, properties and pages as bottom sheets; iPad portrait
      roomy, landscape three columns; pinch/rotate on the selected element; verified in WebKit.
- [x] T8 Zine touch follow-ups DONE 2026-12-02 (phone thumbnail drag via grip, landscape header hidden, "Elimina";
  iPad spread drag left out: Sposta buttons stay) [sonnet, each XS-S, optional]: drag-to-reorder thumbnails in the
      pages sheet; bigger page in iPhone landscape (hide the dashboard header on /zine there);
      text glyph instead of the trash emoji in the sheet header.
- [x] T9 Zine images, every format (owner, 2026-11-20) [orchestrator], done 2026-11-20: native decode, then
      HEIC via heic-to (3 MB chunk `zine-heic`, runtime-cached, not precached), TIFF via utif2, PSD composite
      (own decoder), camera RAW via embedded JPEG preview; drop anywhere in the editor, window swallows near
      misses; error alert by file name. Not supported: JPEG 2000.
- [x] T10 Zine draggable margins [opus, M] (owner, 2026-11-20), done 2026-11-20 (`margins.ts`, Chromium +
      WebKit iPhone/iPad flows; follow-ups: reset button, page numbers follow margins): four margins (top, bottom,
      outer, spine) dragged on the page guides, mirrored per side, four inputs in settings.
- [x] T11 Zine text manipulation (owner, 2026-11-20, all four wanted; ONE builder at a time, in order,
      after T10 since all touch editor.ts):
  - [x] a [opus, S] Spacing and lines: letter spacing, line height, uppercase, outline, shadow. **DONE 2026-11-30**
        (`zine/textStyle.ts`, panel "Spaziatura e linee", ransom keeps its letters, e2e zine-text-style; PDF via the
        same CSS, not pixel-checked). Follow-ups [sonnet, XS]: values next to slider labels; Titolone saves
        uppercased while typing (same edit-time fix); PDF e2e with a styled text (with T5).
  - [x] b [opus, M] Deform by hand: stretch/squash (scaleX/scaleY) and skew with handles and fingers. **DONE 2026-11-30**
        (`zine/deform.ts`; box follows the text: height via font size, width via scaleX with the element width;
        "Deforma" panel + "Maniglie per deformare", two-finger stretch, e2e zine-text-deform). Follow-ups [sonnet, XS]:
        slider values; width handle away from rotate on short texts; on-canvas deform toggle; phone stage keeps the
        selected element below the header after the sheet closes; real-device check of two-finger stretch [owner].
  - [x] c [opus, L] **DONE 2026-11-30** (`zine/runs.ts` + `richEdit.ts`, "Stile parole" bar over the page while
        writing, a cursor styles its word, ransom ignores run font only, e2e zine-word-style). Follow-ups [sonnet, XS]:
        hint when a button does nothing; fade/arrows on narrow bar rows; [owner] real iPhone check of selection
        handles + bar. Was: Per-word style: select part of the text and change font, colour, size, bold,
        underline (rich runs in the doc; ransom mode, print and PDF must still work).
  - [x] d [opus, M] Zine effects: text on a curve/circle, vertical text, smudged/crooked photocopy letters. **DONE 2026-11-30**
        (`zine/effects.ts`; panel "Effetti": Curva -360..360 as per-letter translate+rotate measured from the straight
        layout, Testo verticale via writing-mode upright, Fotocopia sbavata seeded per letter; curve and vertical exclusive;
        plain while editing; e2e zine-text-effects incl. PDF). Follow-ups [sonnet, XS]: slider values; "Nessun effetto"
        shows during drag; vertical resize = font size; box ignores scaleX in vertical; multi-codepoint emoji split into
        letters; T5 PDF e2e with a curved text; [owner] real iPhone check of vertical text and smudge blur in the PDF.
- [x] T5 Zine e2e DONE 2026-12-02 (`e2e/zine-pdf.spec.ts`) [sonnet, S]: test in `e2e/` that clicks Scarica PDF and checks page count and
      MediaBox; adapt the T2 Playwright scripts (session scratchpad, may be gone: rewrite).
- [x] T6 Zine "Qualità" option DONE 2026-12-02 (200/250/300 dpi, per-zine `dpi`) [sonnet, XS, optional]: 200 / 300 dpi in the PDF dialog.

**Zine, two kinds + phone (owner, 2026-12-10).** Two versions: the bindable booklet we have (A5 saddle
stitch, plus single A5 pages for the print shop) and a simple **mini zine** like mydirtyzine (one A4
sheet, 8 small pages, one cut, folds). Then the phone pass: owner says touching/moving, writing text,
panels/menus and PDF are all uncomfortable on the iPhone. One task at a time; T13–T16 get their
questions when we reach them.

- [x] T12 Zine mini (1 A4 sheet, 8 pages) [opus, M] **DONE 2026-12-10** (`zine/kind.ts`, `miniImposition()`,
      Nuova dialog, mini margins 4/4/4/5 scaled limits, e2e `zine-mini.spec.ts` incl. the whole flow offline and an EXIF-sideways photo landing upright (fixture `e2e/fixtures/sideways-exif6.jpg`); e2e "iphone" is Chromium emulation,
      no WebKit). Follow-ups: [owner] print at 100%, fold and cut on paper; [owner] real iPhone/iPad fit and pinch on
      the small page; [sonnet, optional] switch an existing zine's kind. Decision (owner): a **kind of zine** chosen at
      creation, pages at **real size** in the editor (so text sizes are what gets printed).
  - Doc: `kind?: 'booklet' | 'mini'` on `ZineDoc` (absent = booklet, old docs and .json load as before).
    Page size per kind instead of the `PW`/`PH` constants: booklet 148×210, mini 74.25×105 (A4/8, the
    same √2 ratio). Every PW/PH use in `editor.ts` (stage size, thumbs, image placement, margins box,
    pinch clamp) and the print/PDF sizes read it.
  - Mini: always 8 pages (no +4/−4, no page drag beyond reordering the 8); default margins, page
    numbers and starter content scaled to the small page (own `blankMini()`); fonts default smaller.
  - **Nuova** (both toolbar and ⋯ menu) asks which kind: "Libretto da rilegare (A5, fogli A4
    fronte/retro)" or "Mini zine (1 foglio A4, 8 pagine)", in a small dialog with the design-system
    buttons (`zine/ui.ts`), keeping the replace warning. Settings show the kind read-only.
  - Imposition (pure, in `imposition.ts`, unit-tested): one landscape A4, 4 columns × 2 rows. Bottom
    row left→right pages **6, 7, 8 (back), 1 (cover)** upright; top row left→right **5, 4, 3, 2 rotated
    180°**. (Check: fold top row behind, the back of the strip reads 2 3 4 5; slit the middle two
    columns on the horizontal fold; spreads 2|3, 4|5, 6|7, back 8 behind cover 1.)
  - Print + Scarica PDF: mini outputs that single sheet (1 PDF page, A4 landscape, same dpi option);
    "Lati", creep and single-pages mode hidden for mini; marks = dashed fold lines + a solid **cut**
    line across the middle two columns (scissors glyph ok). Info text in Italian: stampa solo fronte,
    orizzontale, scala 100%, margini nessuno; then the fold/cut steps in 4 short lines.
  - Phone and iPad layouts from T7 keep working with the smaller page (fit to screen, spreads on iPad).
  - Tests: unit for the mini imposition and the kind default; e2e `zine-mini.spec.ts` (new mini, 8
    pages, Scarica PDF = 1 page with A4-landscape MediaBox), existing zine e2e stay green.
- [x] T13 Zine phone: touching and moving elements [opus, M-L] **DONE 2026-12-10** (`zine/snap.ts`, `zine/layers.ts`,
      e2e `zine-snap-layers.spec.ts`; handles moved to a selection frame over the page (were clipped at the page
      edge and covered by higher elements), nearest-handle hit within 24 px, rotate on a stem (flips below near the
      top), min 44 px hit box, first touch selects / swipe turns pages, tap again cycles, `overflow: clip`; 15° steps
      snap within 2° only so crooked tilts stay possible; Alt = no snap on desktop; Livelli = 7th tab ☰ + Modifica
      button + side panel section). Follow-ups: [owner] real iPhone/iPad, mini page, 7-tab bar on an SE; [sonnet,
      XS each] image thumbnails in Livelli rows, snap while pinch-scaling, snap the deform handles, e2e snap on mini. Owner (2026-12-10): not tried on the phone yet,
      "se hai dubbi migliora"; wants **Calamita** and **Lista livelli**. Phone first (iPhone SE and 15 sizes), desktop and
      iPad keep working; both kinds (booklet, mini: the mini page is small, so this matters most there).
  - Touch audit and fixes: every handle has an invisible hit area of at least 44 px (the dot can stay small) and is not
    hidden under the finger; tiny elements get a minimum hit box; a tap on the same spot again selects the element
    underneath (cycle through the stack); on touch an unselected element is only selected by the first touch, it moves
    only once selected (no accidental moves while swiping pages); keep the existing pinch/rotate.
  - **Calamita** (snap), default on, toggle in the zine settings: while moving and resizing, edges and centre snap to
    the page edges, page centre lines, the margin guides and other elements' edges/centres within ~8 screen px; thin
    pink guide lines show what snapped; rotation snaps to 0/90/180/270 and 15° steps within ~4°. Pure snap maths in
    its own file with unit tests.
  - **Livelli**: a list of the current page's elements, top first (icon + text snippet or Immagine/Nastro/Blocco):
    tap selects, reorder by drag grip and by Su/Giù buttons (z order), **Blocca** per element (`locked?: boolean` on
    the element; locked = not selectable or movable by touching the page, only from the list). Phone: a "Livelli"
    bottom sheet reachable from the bottom toolbar or the Modifica sheet; desktop/iPad: a section in the side panel.
    Undo covers reorder and lock.
  - Tests: unit (snap, z reorder, lock default); e2e on the iphone project: snap while dragging, tap-again cycles,
    Livelli reorder + lock; existing zine e2e green.
- [x] T14 Zine phone: writing text (keyboard over the page, word selection, style bar) [opus] **DONE 2026-12-11** (`zine/writeZoom.ts`,
      `caretOffsetAt()` in richEdit, `stopWriting()`, Testo lungo dialog `openBig`, e2e `zine-phone-text.spec.ts`; tap outside ends
      writing on touch/pen only, desktop clicks behave as before; zoom only goes in). Follow-ups: [owner] real iPhone (SE too) and iPad,
      checklist in the T14 report: double tap zoom + caret, follow on new lines, Fatto glide, tap outside, Testo lungo scroll/copy-paste,
      iPad keyboard-hide key; [sonnet, XS] e2e writing on a mini zine; [sonnet, XS] rebuild the style bar only when its state changes
      (a Fatto tap mid-typing could be lost); [sonnet, XS] ransom in Testo lungo shows plain font (maybe typewriter). Owner (2026-12-11):
      not tried yet, "se vedi problemi di base implementa pure"; wants **both**: writing on the page with zoom, and a
      big text box for long texts. Today: double tap (or Modifica → Scrivi) edits in place, `editText()` selects all,
      no zoom, ending = blur only, style bar (`renderWordBar`) at the bottom of the stage, `ensureVisible` reserves 48 px.
  - **Zoom while writing** (compact only): on entering, zoom the view so the text's font is ~17 screen px (at least
    the current zoom, cap ~6×) and pan so the caret line sits in the free area between the top of the stage and the
    style bar above the keyboard; follow the caret while typing (new lines) and when the keyboard opens/resizes; on
    ending, return to the zoom/pan from before. Desktop unchanged.
  - **Caret, not select-all**: existing text gets the caret at the tapped spot (double tap) or at the end
    (Scrivi button); select-all only when the text is still the untouched starter text of a new element.
  - **Fatto**: a clear "Fatto" button on the style bar ends writing (same as blur, one undo step); a tap outside the
    text while writing only ends writing, never selects/moves another element.
  - **Style bar never covers the text**: `ensureVisible` uses the real bar height; bar buttons ≥ 40 px, safe areas.
  - **Casella grande** ("Testo lungo" / ⤢ on the bar): a sheet over the editor with the same runs rendered large
    (readable ~17 px, real line breaks, the element's font), same style bar acting on it; closing (Fatto) writes the
    runs back to the element as one undo step; the page updates. Works offline, both kinds, iPad too.
  - Tests: unit for any pure maths (zoom target); e2e on the iphone project: double tap zooms and places the caret
    (not select-all), Fatto restores the view, tap outside ends without selecting, casella grande edits and keeps a
    bold word; existing zine e2e green.
- [x] T15 Zine phone: panels and menus [opus] **DONE 2026-12-11** (`syncQuick`, `PANEL_TABS`/`showSecs`, `setPeek`, e2e
      `zine-phone-panels.spec.ts`; decisions: in compact a tap selects + shows the quick bar, the sheet opens only from
      Altro / Modifica; peek fades the sheet except the active slider row instead of moving it; compact sheet head lost ⬆,
      still in Posizione/Livelli/image quick bar). Follow-ups: [owner] real iPhone SE/15 + iPad: quick bar placement on
      booklet and mini, A−/A+/Colore undo one step each, slider peek on iOS Safari (pointer events), + Aggiungi on SE;
      [sonnet, XS each] remember last tab across reloads; peek for colour/number inputs too; Contrasto slider rebuilds the
      panel mid-drag (peek row lost, pre-existing rebuild); skip paper-matching colour in Colore cycle; e2e quick bar on
      image/box and iPad portrait. Owner
      (2026-12-11) chose: **quick bar + tabbed sheet**, **one "+ Aggiungi"**, **sheet lowers itself while changing a
      value**. Compact modes only (phone + iPad portrait); desktop side panel unchanged.
  - **Bottom bar = 4 big tabs**: `+ Aggiungi` (small popover/menu above it: Testo, Immagine, Nastro, Blocco, same
    acts as today), Modifica, Livelli, Pagine. Fits an iPhone SE (320 px) with ≥44 px targets and labels.
  - **Quick bar on the selected element** (compact): a small floating bar just above the selection frame (below it
    when there is no room; never off-screen, never under the sheet), hidden while dragging/pinching and while
    writing. Per type, 4-5 most used actions + `Altro` (opens Modifica): text → Scrivi, size −/+ (or A−/A+),
    colour swatch cycling the palette, Duplica, Elimina; image → Duplica, Primo piano, Elimina; tape/box →
    Colore, Duplica, Elimina. Each action is one undo step.
  - **Modifica sheet with tabs**: a segmented row under the sheet head splitting today's long list (`elementPanel`)
    into short tabs, e.g. text: **Stile** (font, size, colour, align, Stile parole) · **Testo** (Spaziatura e linee,
    Deforma) · **Effetti** · **Posizione**; image/tape/box get the tabs that make sense (Stile · Effetti ·
    Posizione). No selection: the zine/page panel gets tabs **Pagina** · **Zine**. Remembers the last tab per element
    type. Use the shared design-system tabs component if it fits (`src/components/SegmentedTabs.tsx` is React; the
    zine is DOM: copy its look via zine/ui.ts classes).
  - **Sheet lowers itself**: while a slider/colour/number in the sheet is being changed (pointerdown→up on a range,
    or `input` events), the sheet drops to a low "peek" (only the active control row visible, or ~30% opacity
    backdrop) and comes back on release; on opening, the page pans so the selected element sits above the sheet
    (`ensureSelVisible` already exists; check it with the new heights).
  - Sheet head buttons ≥ 44 px; ⋯ menu items ≥ 44 px.
  - Tests: e2e iphone (`e2e/zine-phone-panels.spec.ts`): + Aggiungi adds a text; quick bar Duplica/Elimina/size;
    Modifica tabs switch and remember; slider drag lowers the sheet; existing zine e2e green (update selectors
    that relied on the 7 tabs).
- [x] T16 Zine phone: PDF and print from the iPhone [opus] **DONE 2026-12-11** (`deliverPdf` rewrite, `isStandalone()`,
      `pdfRetry.ts`, e2e `zine-phone-pdf.spec.ts`; decisions: Safari tab without Web Share keeps a Scarica button (no auto
      download); home-screen fallback "Salva .json" still uses a download link (iOS < 15 only); 150 dpi retry also on
      desktop; desktop dialog now has the summary line + an open-by-default "Come stampare e piegare"). Follow-ups: [owner]
      real iPhone/iPad, Safari tab and home-screen app: Crea PDF → Stampa o salva… → Stampa at 100% A4 landscape, duplex lato
      corto, Salva su File, AirDrop, cancel and repeat, mini, 24+ pages at 300 dpi; [sonnet, XS] e2e hook for the 150 dpi
      retry; focus the dialog title, not the Formato select; `zine-touch` "drag a thumbnail" flaky under full parallel load
      (15/15 alone). Owner (2026-12-11): "vai avanti fino alla conclusione
      dei lavori, poi provo tutto": no questions, sensible defaults below. Today: one `<dialog>` with selects (Formato,
      Lati, Creep, segni, Qualità, carta), Stampa = `window.print()` (unreliable in an iOS home-screen PWA, and AirPrint
      from a web page may scale), Scarica PDF = render (`pdf.ts`, one canvas per sheet) → share button / `a[download]`
      (in an iOS standalone PWA a download opens the PDF full-screen with no way back).
  - **Touch devices: one path through the PDF.** The dialog's main button becomes "Crea PDF" (primary); on the ready
    screen: "Stampa o salva…" (Web Share with the file: the iOS sheet has Stampa, Salva su File, AirDrop) as primary,
    "Apri" (object URL in a new tab, only when not standalone) as secondary. The `window.print()` button is hidden on
    touch devices (kept on desktop). Never use `a[download]` in standalone iOS; if share is unavailable, show the
    message to update iOS / use the Mac, plus "Salva .json".
  - **Dialog as a phone sheet** (compact): full width, safe-area padding, scrolls, actions sticky at the bottom,
    controls ≥ 44 px; the long info text becomes a short line + a "Come stampare e piegare" disclosure.
  - **iPhone instructions** (touch only, per kind): booklet → "Stampa o salva… → Stampa: Fronte/retro ON (lato corto)
    if the printer offers it; otherwise Lati = Solo fronti, then Solo retri"; mini → "solo fronte, carta A4"; both
    note that the PDF is already the right size so AirPrint prints it at 100%.
  - **Memory:** touch devices default to 200 dpi when the zine has no saved dpi and warn under the 300 dpi option
    ("può bloccare l'iPhone con molte pagine"); if rendering throws (canvas too large / out of memory) retry the
    sheet once at 150 dpi and say so in the ready message. Progress text and Annulla stay.
  - **Resume**: the ready screen stays until closed; the share can be repeated (fresh tap each time); after a
    successful share the dialog closes.
  - Tests: e2e iphone (`e2e/zine-phone-pdf.spec.ts`, stub `navigator.share`/`canShare`): Crea PDF → ready → share
    called with one application/pdf File named like the zine; the Stampa (window.print) button is hidden; dialog fits
    320 px with sticky actions; booklet and mini. Desktop zine-pdf/zine-mini e2e stay green.

- [x] T17 Zine phone follow-ups batch [sonnet] **DONE 2026-12-11**: style bar rebuilt only when its state changes (Fatto
      tap no longer lost); ransom shows typewriter in Testo lungo; last Modifica tab per type kept across reloads
      (`zine:lastTab`); peek also for colour/number inputs (1.5 s timer, untested on device); Contrasto drag no longer
      rebuilds the panel (one undo step per drag); Colore cycle skips the paper colour for text; print dialog focuses its
      title; zine-touch thumbnail drag e2e made robust; e2e for mini writing and quick bar on image/box. Still open:
      [owner] the real-device pass for T12-T17 (Things to-do); 150 dpi retry e2e done 2026-12-11 (`zine-phone-pdf.spec.ts`, canvas >2000 px gets no context, no app hook).
- [x] T18 Zine: clean white paper by default [owner request, 2026-12-11] **DONE 2026-12-11**: new zines (booklet and
      mini) start with paper #ffffff, Sporcizia 0, copia storta off; "Carta bianca pulita" toggle in Zine settings sets
      all three (one undo step); saved zines and loaded .json keep their own paper (owner chose new ones only). e2e
      `zine-white-paper.spec.ts`.

## Soldi 💶 (owner, 2026-11-24): done items (moved from ROADMAP.md 2026-12-31)

- [x] MO1 Bridge + page [orchestrator, M], done 2026-11-24 (not pushed; check + build green; dev demo,
      import flow and table view driven headlessly in Chromium, desktop light + phone dark):
      `npm run life:money-link -- [csv] [--since YYYY-MM]` (`scripts/life-money-link.ts`) parses and
      validates the CSV (`src/projects/money/moneyCsv.ts`, amounts as integer cents) and prints
      `#/soldi/import?d=<base64url(deflate-raw JSON)>`. Compressed because category names repeat:
      the whole history usually fits one link; past the 20,000-char cap it splits by whole years, one link per chunk, contiguous year-aligned ranges
      (`moneyLink.ts` `chunkPayloads`). Default = full history (idempotent, so resending unchanged
      months costs nothing). Each payload carries `from..to`: importing replaces exactly those months
      (`moneyDiff.ts` `planMoneyImport`; categories or months gone from the CSV are deleted, months
      outside the range untouched, re-import plans nothing). `/soldi/import` previews nuovo /
      cambiato / invariato / da svuotare with messo da parte before → after and writes only on
      "Importa" (`applyMoneyImport` in `src/lib/moneySync.ts`, one Dexie transaction). `/soldi`: year +
      "confronta con" selectors (newest year = year to date, compare cut at the same month), tiles
      (entrate, uscite, messo da parte + rate, senza una tantum, una tantum), messo da parte per month
      as diverging bars (sky above / orange below, compare year outlined; pair validated for CVD in
      light and dark) with a tap/hover tooltip, spent vs budget per category (budget tick, ▲ over,
      "senza budget", compare value), one-offs on their own scale, pass rows (loans/refunds) in their
      own block, "Vedi come tabella". Owner-only table `money_totals` (migration
      `20261124120000_money_totals.sql`, id `${month}:${category}`), Dexie v26 `moneyTotals`,
      privateData, syncHealth, backup via the engine list. `database.types.ts` block hand-written.
      Fix 2026-11-24 (before going online): a budget set or dropped mid-year only counts its own
      months towards ▲ over (`categoryRows` `budgetMonths`/`rowMonths`), and the bar/table say which
      months it covered ("budget ott–nov"); compared against the months the category has rows in
      (`money-totals.py` writes a 0 row for a budgeted month with no spending). Demo: "Caffè" with a
      budget from October.
- [x] MO2 Apply the backend [orchestrator], done 2026-11-24: dry-run showed only
      `20261124120000_money_totals.sql`; pushed; `npm run db:types` left the hand-written block
      unchanged. Note: the Supabase CLI now targets the local stack by default, so push and dry-run
      need `--remote`.
- [x] MO3 First import [owner, after deploy], done 2026-11-24 (one link for the whole history, preview
      checked and imported by the owner in Chrome; the page looks right): in ~/life `npm run --prefix ~/Dev/personal/dashboard
      life:money-link`, open the link signed in, check the preview, Importa. The first import
      pushes every row one request each through the outbox (a minute or two); later imports
      push only changed rows.
- [x] MO4 Kind per category, not per month [owner], done 2026-11-24 upstream: `money-totals.py`
      now decides `kind` per category over the whole history (checked: no category changes kind
      across months). Nothing left on the page: a refund month in a spend category just lowers
      that category's spend (its bar clamps at 0).
- [x] MO4b Dynamic kinds [orchestrator], done 2026-11-24 (owner: only stable categories are fixed,
      the rest moves with time): `money-totals.py` writes `income` only for the salaries
      (`STABLE_INCOME`), `oneoff` and `pass` as before, `auto` for every other category. The page
      (`moneyStats.ts` `autoNets`/`autoKind`) counts an auto category as income or spend by the sign
      of its total over the period shown: the year for tiles and categories, the month for the
      month bars; 0 = spend; kept never changes. Migration `20261124140000_money_kind_auto.sql`
      (CHECK only) applied. Checked against the GreenBooks yearly breakdowns: recurring + one-off
      spend now match them except the `*Debiti` rows, kept apart on purpose.
- [x] MO5 Real-device pass [owner]. e2e DONE 2026-11-24: `e2e/money.spec.ts` (desktop + iPhone — DONE: ticked in Things by the owner (F1 2026-12-14).
      viewport, signed out, invented data): empty page, import link previewed and applied on tap,
      compare label, a mid-year budget not flagged over, table view, a replacing link (1 changed,
      1 emptied, months outside the range kept), idempotent re-open, damaged link refused.
      Still open, the iPhone checklist (iOS >= 16.4, Settings → General → About):
      1. Update the PWA: open it, pull to refresh or close and reopen until Soldi is on the home.
      2. /soldi signed in: the rows imported on the Mac arrive (sync card without errors).
      3. Light and dark mode: month bars readable, sky above / orange below, tooltip on tap of a
         month (and it closes on a second tap or elsewhere).
      4. Year and "confronta con" selectors usable with the thumb; tiles do not overflow.
      5. Spent vs budget: a category with "(budget …)" and a real ▲ readable; "Mostra tutte".
      6. "Vedi come tabella": the table scrolls sideways, header aligned.
      7. Import link on iOS: AirDrop or paste a link from `npm run life:money-link` into Safari
         (or a `--since` link), the preview opens, "Niente da importare" when already imported.
      8. Airplane mode: /soldi still shows everything; back online, no sync errors.
      9. iPad: same page in landscape and portrait (layout `wide`).
      Next (proposed 2026-11-24, owner to pick): MO6 first (its period selector is what MO7 builds
      on), then MO7, then MO8 (new table + migration + a which-source-wins decision).
- [x] MO6 Comparisons with filters [orchestrator, M], done 2026-11-26 (not pushed; check + build +
      e2e green, controls eyeballed on desktop and iPhone viewport). Owner picked all four periods and
      all four comparisons plus a toggle for the month in progress. `moneyPeriod.ts` (pure): a period
      is `{from, to}` 'YYYY-MM' inclusive, may cross a year end; `Selection` → `resolvePeriod`
      (Anno = year to date for the newest year, Intervallo di mesi, Ultimi 3/6/12, Un mese; all kept
      inside the data) and `resolveComparison` (stesso periodo anno prima = default as before,
      periodo precedente of the same length, scelgo io = pick the start, same length (in year mode
      pick a year), media mensile storica = history total × length / months of history). A
      comparison with no data says so instead of zeros; a partly covered one says "dati solo per N
      mesi su M". `moneyStats` now takes line sets: `categoryRows(current, kind, {lines, scale})`,
      `monthlyTotals(lines, period)`, budget months as 'YYYY-MM' (label carries the year across a
      year end). Chart: one bar per month of the period (past 12 months values hide, names thin
      out), compare bars aligned by position, the average as a dashed line. "Escludi il mese in
      corso" (shown only when the data has the calendar month) drops that month everywhere. Selects
      are tied to captions by id (wrapping put every option into the accessible name). Tests:
      `money.test.ts` ported + MO6 block; e2e `money.spec.ts` MO6 test (month, prev, avg, range
      across the year end with partial note, chosen year).
- [x] MO7 Spending trends [orchestrator, M], done 2026-11-26 (not pushed; check + build + e2e green,
      eyeballed on desktop and iPhone viewport). Owner picked all four trends, window selectable
      3/6/12 (default 3), a third tab "Andamento" on /soldi (whole history, period controls hidden;
      the tabs are now Grafici / Tabella / Andamento), one-offs left out with a toggle "Includi le
      una tantum". Pure logic `moneyTrends.ts`: `spendSeries` (empty months inside the history = 0),
      `movingAverage`, `yearOnYear` (moving average vs 12 months before, one decimal), `categoryMovers`
      (last n months vs the n before; auto categories by their whole-history total; null under 2n
      months), `cumulativeKept`, `superTotal` (totals + per month). UI `MoneyTrendView.tsx` (named so
      to not clash with `moneyTrends.ts` on a case-insensitive disk) and `MoneyTrendChart.tsx` (SVG
      line stretched to the width with non-scaling strokes, HTML labels/tooltip, crosshair; `fit`
      scales around the values for the moving average, with the scale's top and bottom written).
      Year on year: diverging bars, ▲ orange above = spent more, ▼ sky below = less, scale at least
      ±5%. The "Escludi il mese in corso" toggle applies here too. Tests in `money.test.ts` (trends
      block) and e2e `money.spec.ts` (trend view).
- [x] MO8 Budgets editable from the dashboard [opus], done 2026-11-26 (opus-builder; not pushed;
      check + build + e2e green; migration `20261126120000_money_budgets.sql` APPLIED (dry-run showed
      only it), `db:types` regenerated). Owner decisions: a dashboard budget is a rule "category,
      amount per month, from month, optional to month"; saving truncates/splits/deletes overlapping
      rules of the category. When GreenBooks and the dashboard disagree for a month the row shows
      "⚠ conflitto" and the owner picks (sheet: "Usa GreenBooks" / "Usa dashboard"); the pick holds
      until either value changes (stored gb/dash cents); saving a rule = picking dashboard for the
      months it covers; unresolved = GreenBooks used. Tables `money_budgets`, `money_budget_choices`
      (owner-only), Dexie v27, money engine in `moneySync.ts` (`saveMoneyBudget`, `removeMoneyBudget`,
      `pickMoneyBudget`). Pure `moneyBudgets.ts` `applyBudgets` runs right after the exclude-current
      filter (zero rows synthesised in data months a rule covers). Sheet `MoneyBudgetSheet.tsx` on a
      tap of a category row. Export: "Copia budget per ~/life" (CSV to the clipboard) +
      `npm run life:money-budgets` (pbpaste → `~/life/money/data/budgets-dashboard.csv`; not yet run
      on the real ~/life). Tests: money.test.ts MO8 block, moneySync.test.ts, e2e MO8 test.
- [x] MO9 Follow-ups, done 2026-11-26: "Rimuovi" asks first (lib/confirm, danger); the table view's
      spend/one-off category names open the budget sheet ("Budget di X"). Still open and moved: the
      iPhone pass (MO5) — add the budget sheet + conflict, MO6/MO7 controls, Andamento, the goal
      sheet, /soldi/categoria and /soldi/patrimonio to its checklist.
- [x] MO10 Budgets back to GreenBooks, done 2026-11-26 (owner: reminder at sync): new
      `~/life/_sync/money-budgets-check.py`, run by `greenbooks-sync.sh` (non-blocking), compares
      `budgets-dashboard.csv` with GreenBooks for this month and the next and prints what to change
      by hand. Read-only; tried on an invented CSV.
- [x] MO11 Year-end projection, done 2026-11-26 (owner: moving average + seasonality; on Grafici,
      Andamento and per category). `moneyProjection.ts`: `projectYear` (remaining months = same month
      a year before × this year's last-n vs the same n a year before, separately for income and
      recurring spend; else the last-n mean; one-offs not projected), `forecastBudget` (already over /
      goes over in <month> / stays within, latest budget carried forward). `ProjectionCard.tsx`
      (compact under the tiles when the period is the year to date, full in Andamento with its
      window); per-category line under spend rows. Tests + e2e.
- [x] MO12 Budget alerts, done 2026-11-26 (owner: home + Life → Oggi + /soldi; at the month's
      pace). `budgetAlerts.ts`: over, or spent > budget × day/days where day is the date of the
      newest import of this month's rows (weekly imports), effective budgets via applyBudgets.
      `useBudgetAlerts`, `BudgetAlertsNote.tsx` (Oggi under the daily focus, top of /soldi), home
      TodayPanel card "Budget del mese" (owner only, money visible). Tests + e2e (/soldi, fixed clock);
      the home card is not e2e-covered (needs the owner session).
- [x] MO13 Savings goal, done 2026-11-26 (opus-builder; owner: a rate of income, one per year,
      inherited by later years, synced). Migration `20261126140000_money_goals.sql` (applied 2026-11-26),
      Dexie v28 `moneyGoals`, `setMoneyGoal`/`clearMoneyGoal`, `moneyGoals.ts`, `MoneyGoalSheet.tsx`;
      tile line + bar, "Imposta obiettivo {year}", projection line, per-year table in Andamento.
      Follow-up: a demo goal in demoMoney.ts.
- [x] MO14 Category drill-down, done 2026-11-26 (owner: a page; month by month + moving average,
      year on year, budget over time, share). `/soldi/categoria/:name` (`MoneyCategoryPage.tsx`,
      `moneyCategory.ts` + test): window 3/6/12, spend vs moving average, budget line vs spend with
      the months over in text, year table (total, per month, change, share of recurring spend or
      income), "Budget" opens the sheet for the year to date. Reached by the ↗ beside each row.
- [x] MO15 Seasonality, done 2026-11-26: `moneySeason.ts` (+ test) — per calendar month the mean
      over the years it appears vs the mean month; Andamento section with diverging bars (▲ orange
      more / ▼ sky less), "← ora" on the newest month, follows the one-offs toggle.
- [x] MO16 Easier import, done 2026-11-26 (owner: open in Chrome): `life:money-link -- --changed
      --open` (`moneyChanged.ts` + test; snapshot `.monthly-totals.last-link.csv` next to the CSV,
      from the first changed month; "nessun mese cambiato" otherwise), run by `greenbooks-sync.sh`.
      The first run sends the whole history (idempotent).
- [x] MO17 Net worth (Patrimonio), done 2026-11-26 (opus-builder + orchestrator; owner: month-end
      balances, groups liquidità / risparmi / investimenti, zero accounts hidden). ~/life:
      `_sync/money-balances.py` (StartBalance + all movements incl. transfers per account per month →
      `money/data/account-balances.csv`, groups from `money/data/account-groups.tsv` — a proposal to
      correct by hand; last balance checked against accounts.csv: all 13 match). Dashboard:
      migration `20261126160000_money_balances.sql` (applied), Dexie v29 `moneyBalances`,
      `balancesCsv/Link/Diff/Stats.ts`, `/soldi/patrimonio` (tiles vs month and year before, stacked
      bars per group, validated blue/aqua/violet, account table with "mostra conti a zero") and
      `/soldi/patrimonio/import`, `npm run life:money-balances-link` (--since/--changed/--open), run by
      `greenbooks-sync.sh`; link from /soldi. Investments = money put in, not market value.
      Follow-ups [sonnet]: one generic year chunker for both links; a SyncCard on Patrimonio; a demo
      goal in demoMoney.ts.
- [x] MO18 Gestione = reconciliation, done 2026-12-04 (not pushed; check + build + e2e green, eyeballed
      on the iPhone viewport). Owner: Gestione realigns GreenBooks to the real balances; own colour;
      net over the year vs money out, green <= 1%, amber <= 2%, red beyond (real history: 2024 0,3%,
      2025 0,9%, 2026 0,1%; 2023 4%); counted in kept, never in income/spend/categories. Matched by
      name (`ADJUST_CATEGORY` in `moneyStats.ts`, CSV kind stays `auto`): `Totals.adjust`, `keptOf`
      adds it, `adjustStatus`; block `MoneyAdjust.tsx` (violet, level in words, months as diverging
      bars), "Gestione" column in the month table, left out of movers and habit money categories.
      Demo rows in demoMoney.ts. Tests: money.test.ts Gestione block, e2e `money.spec.ts` Gestione.
- [x] MO19 Month view + macro categories, done 2026-12-12 (owner: prototype approved in ~/life,
      `_sync/money-preview.py`; Things "Soldi: nuova UI…" + "Soldi: macro categorie"). The page opens
      on one month: ‹ › navigation, 3 tiles (entrate, uscite + una tantum, messo da parte + %
      + patrimonio), "Quanto mi resta" against the effective budgets, tabs Spese (donut Need/Want →
      macro → category, Altro folds the small ones, category → MO14 page), Entrate (donut per
      source), Andamento (12 months Need/Want stacked + income tick, one-offs off by default; below,
      the old period views, filters and tables, unchanged). Categoria < macro < uber: the map lives
      only in ~/life (`money/data/category-macros.tsv`, `category-groups.tsv`; the repo is public);
      `life:money-link` attaches macro + uber per row (rows of 7, rows of 5 still accepted; a map
      change makes `--changed` send the whole history). Migration `20261212120000_money_totals_groups`
      (macro, uber columns). `moneyGroups.ts` (+ test), `MoneyMonth.tsx`. Spend that is neither
      Need nor Want (Investimenti, no macro) shows as "Fuori da Need/Want".
- [x] MO20 Transactions per category, done 2026-12-13 (opus-builder; owner 2026-12-13; Things "Soldi: lista transazioni per
      categoria (MO20)"). In the month view, tapping a category (Spese at the category level, Entrate
      rows) shows that month's transactions for it: date, title, note, amount, account, newest first,
      with the count and total. The MO14 history page becomes its own button on the row (icon,
      >= 40px, aria-label "Storico <categoria>"). Owner decided: single transactions go to Supabase
      (owner-only, like money_totals), note included. Pipeline, copy MO17 (balances):
      `~/life/_sync/money-transactions.py` (reads `money/data/greenbooks/*.csv` like
      `money-month.py` `load_tx`, same SKIP and Transfer rule) → `money/data/transactions.csv`
      (date, account, category, title, note, amount), run by `greenbooks-sync.sh` after
      money-totals; `npm run life:money-tx-link -- [csv] [--since] [--changed] [--open|--queue]`
      (each link replaces the months it covers, preview + Importa, chunked by months, prints
      no figures); table `money_transactions` (id `${month}:${n}`, migration, owner-only RLS, Dexie
      bump, engine in `engines.ts`). No real data in the repo: demo rows in `demoMoney.ts`, tests
      and e2e use fakes. A month with no transactions imported says how to import them.
      Done: txCsv/txLink/txDiff/txView.ts (+ transactions.test.ts), MoneyTxList.tsx (inline, one open),
      MoneyTxImport.tsx at /soldi/transazioni/import, hub kind `transactions`, Dexie v40, migration
      `20261213120000_money_transactions` (pushed, db:types run), amounts with euroCents. First run =
      3 links. Follow-ups [sonnet]: batched outbox push in cloudSync.ts (first import ~4.7k requests);
      link to the import page from /soldi; search in the list; the list on the MO14 page; one shared
      month chunker for the three money links.
- [x] MO21 Year view, done 2026-12-13 (opus-builder; Things "Soldi MO21: vista anno"). Like the month view, per year: ‹ ›
      years, tiles, donut Need/Want → macro → category → that year's transactions (reuse MoneyTxList),
      the year's biggest transactions. Owner 2026-12-13: a Mese | Anno switch next to ‹ ›, same tabs
      (Spese, Entrate, Andamento) for the year; year in progress = Jan→today with the same span of
      the year before beside it; plus the 10 biggest spend transactions (no debiti/gestione), 12
      month bars Need/Want (tap → that month), year budget per category (spent vs sum of the
      monthly budgets).
      Done: `yearView.ts` (+ test), `MoneyYear.tsx`; URL `#/soldi?vista=anno&anno=YYYY`; year budget
      card above the tabs (only months with a budget count); top 10 also skips kind pass and future
      dates; bars under Andamento. Open: long year lists (cap?), bars ~27px wide on iPhone, month
      not kept in the URL in Mese mode.
- [x] MO22 Recurring payments, done 2026-12-13 (opus-builder; Things "Soldi MO22: ricorrenti e abbonamenti"). Found from the
      transactions (same normalized title in many months, similar amount): cost per year, price
      changes, new and stopped ones; tap → the transactions. Pure detector + tests on fakes; the owner
      may confirm/hide a candidate (local + synced choice, to ask).
      Owner 2026-12-13: own page `/soldi/ricorrenti` (link next to Patrimonio); per candidate "conferma"
      / "non è ricorrente" (hidden), synced owner-only choices table; shows cost per year (+ total),
      price changes, new and stopped ones, next expected payment (MO27 reuses it). Also MO21 follow-up:
      the year transaction list shows the newest 20 + "mostra tutte".
      Done: `recurring.ts` (+ 19 tests), `MoneyRecurring.tsx`, table `money_recurring_choices`
      (migration 20261213140000, pushed, db:types run), Dexie v41; year list capped at 20. Real data:
      21 candidates (9 attivi, 12 spariti). Open [owner]: hide Spariti older than 12 months? "nuovo"
      = last 3 months ok? cap the payments list on that page too? ARCHITECTURE.md line for the table.
- [x] MO23 By payee, done 2026-12-14 (Things "Soldi MO23: per beneficiario"). /soldi/beneficiari
      (link on /soldi): spend transactions (`findRecurring.ts` `spendOf`, same filter as MO22)
      grouped by normalized title, no manual merges (owner: automatic only for now); one year
      (`?anno=`, default newest) or `?anno=tutti`; biggest first, 30 then Mostra tutti; tap → mini
      bars per month (per year for all) + payments (20 + Mostra tutti). Pure `payees.ts` + test.
- [x] MO24 Year vs year + calendar, done 2026-12-14 (Things "Soldi MO24: anno contro anno e
      calendario"). Year view, Spese tab: "Cosa è cambiato rispetto al <year-1>" (same span as the
      tiles, `yearComparison` now returns the compared `lines`), spend categories by biggest change,
      8 + Mostra tutte; tap → the payees that explain it (`payeeChanges`, nuovo / non più).
      Andamento tab: spending calendar, a row per month × a cell per day, quantile colour scale
      (owner: big days must not wash out the rest), tap a day → its transactions. Pure
      `yearChanges.ts` + test; UI `MoneyYearExtras.tsx`.
- [x] MO25 Budget access + history, done 2026-12-14 (Things "Soldi MO25: budget dalla vista mese +
      storico"). Month view: an open spend category row has "Budget <categoria>", and the
      over-budget chips of Quanto mi resta are buttons; both open the MO8 sheet for the shown month
      (Money.tsx). Category page (MO14): "Cambi del budget" under Budget nel tempo, newest first
      (month, from → to, GreenBooks / dashboard; `budgetChanges` in moneyBudgets.ts + test).
- [x] MO26 Search the transactions, done 2026-12-14 (Things "Soldi MO26: cerca nelle transazioni").
      /soldi/cerca (link on /soldi), `?q=`: every word over title, note, category, account (accents
      and case ignored), money in and out; count, signed total, per year, rows 20 + Mostra tutte.
      Pure `txSearch.ts` + test.
- [x] MO27 Cash at month end, done 2026-12-14 (Things "Soldi MO27: cassa a fine mese"). Month view,
      month in progress only: card "A fine mese" under the tiles (`MoneyForecast.tsx`): uscite and
      messo da parte previsti; "Come è calcolato": already spent (the Uscite tile) + recurring due
      this month (next in the month, not sparito, not hidden; 'atteso' when past) + the usual rest
      (mean spend after today's day over the last 6 months, no recurring, no one-off) ; income = so
      far or the median of the same 6 months when more. Owner: spend/kept only (no balances), 6
      months. Pure `monthForecast.ts` + test.
- [x] MO28 Unusual spending, done 2026-12-14 (Things "Soldi MO28: spese insolite"). Month view card
      "Spese insolite" (`MoneyUnusual.tsx`, under Quanto mi resta, any month): a transaction > 3× the
      median of its payee (>= 3 payments in the 12 months before) else of its category, and >= 50 €
      more; a category with spend this month and none in the 6 months before (nuova / tornata, only
      when the transactions reach back that far). "Ok, lo so" → owner-only synced
      `money_unusual_dismissals` (migration `20261214120000`, pushed 2026-12-14, Dexie v42),
      Nascoste fold with Ripristina. Owner's thresholds. Pure `unusual.ts` + test.
- [x] MO29 Money maintenance, done 2026-12-13 (opus-builder; Things "Soldi MO29: manutenzione tecnica"). Batched outbox push
      in cloudSync.ts (the first MO20 import sent ~4.7k single requests); a link to the transactions
      import from /soldi; one shared month chunker for the totals, balances and transactions links; a
      SyncCard on Patrimonio; a demo goal in demoMoney.ts. The batched push touches every engine:
      tests on the outbox first.
      Done: cloudSync `planRuns` batches same-table/op runs (500 rows, 512 KB, 4000-char delete ids;
      a run also ends on a repeated id or a different column set), a failed batch replays per entry
      (old rules), unreachable/auth stops; ~10 requests for the 4.7k import. `linkChunks.ts` shared
      by the three money links (byte-identical output checked). "Importa transazioni →" on /soldi,
      SyncCard on Patrimonio, demo goal. Follow-up: split a refused batch in halves.
- [x] MO30 Recurring: follow-ups, done 2026-12-14 (Things "Soldi MO30: rifiniture ricorrenti").
      Owner choices: Spariti last paid more than 12 months ago in a closed fold "Spariti da più di un
      anno" (`OLD_GONE_MONTHS`, `recurringSections(items, choices, today)` → `oldGone`); "nuovo" stays
      3 months; an open row shows its newest 20 payments + "Mostra tutti" (`TX_CAP`, shared with
      MoneyTxList). The MO14 category page links "🔁 n ricorrenti →" to `/soldi/ricorrenti?categoria=`
      (filter + "Tutte le categorie"); finder shared in `findRecurring.ts`. ARCHITECTURE line for
      `money_recurring_choices`.
- [x] MO31 Month/year views: follow-ups, done 2026-12-14 (Things "Soldi MO31: rifiniture viste
      mese/anno"). The Mese month is in the URL (`?mese=YYYY-MM`, kept through Anno and back, so a
      reload stays); under the year bars a 6×2 grid of 40px month chips (`money-year-bars-chips`,
      owner had not checked the 27px bars: chips added anyway); a dark-mode screenshot
      `year-dark.png` in the MO21 e2e (checked, ok); the MO14 category page lists the category's
      transactions one year at a time (year select, newest first, `MoneyTxList` scope year: 20 +
      Mostra tutte).
- [x] MO32 Owner test of MO20–MO22 on iPhone/iPad [owner] (Things "Soldi: prova transazioni, vista
      anno e ricorrenti [tu]"). Tap a category → transactions; Anno; Ricorrenti (confirm / hide a few,
      check they sync to the other device); the next GreenBooks sync queues only changed months.
- [x] LS1 Measured screen time from ~/life, done 2026-12-12 (owner handoff
      `~/life/_sync/handoff-dashboard-screentime-2026-12.md`; Things "📱 Tempo schermo da Life").
      `npm run life:screen-link -- [file] [--since D] [--changed] [--open|--queue]` reads
      `~/life/_sync/screentime/dashboard.json` (v1; iPad fields optional) → hub kind `screen`
      (preview: days new/changed + the newest week's totals) → table `life_screen_days`
      (migration `20261212140000`, owner-only, one row per day, upsert only, Dexie v39). Model
      `life/model/screenDays.ts` (+ test). Shown: "🖥️ Schermo misurato" in the week's Tempo schermo
      section and in the month review (bars per day / per week, night, Claude Code per project,
      categories that moved, top iPhone apps); "Usa i valori misurati" fills the empty Sunday
      answers (editable); app-limits evidence per measured day (slips on their day in the
      calendar, weeks without measures keep the Sunday rule); `## Screen (measured)` in the week
      and month exports. e2e `life-screen.spec.ts`.
- [x] LS1b Screen time follow-ups, done 2026-12-14 (Things "📱 Tempo schermo: prove rimaste"). Looked at
      the owner's real data (local only, screenshots deleted) at iPhone and desktop width, light and
      dark, week and month. Fixed: a partial day (today, in progress) dragged every average and the
      "categorie che si sono mosse" down (social 3h → 21 min ▼): `screenStats` now leaves it out
      (`partialDays`; `includePartial` for the weekly totals of the Sunday answers and the export),
      its bar stays, faded, "in corso"; only today → "medie e confronti arrivano quando è finita".
      Month: week bars count only the days inside the month, "N gg" under weeks with fewer than 7,
      faded under 3. Small: iPad hidden under 30 s/day (was "iPad 0 min"), messages rounded, Claude
      projects labelled "per progetto, in tutto". Real-iPhone pass: owner, later (not now).
- [x] HB-AUTO Automatic-only habits, forward only (owner handoff
      `~/life/_sync/handoff-dashboard-phone-auto-2026-12.md`, 14/12/2026; Things "Spunta "Non estendere
      telefono" regolata dai minuti misurati, giorno per giorno" in 🛣️ Roadmap Life).
  - [x] A. Built 2026-12-14 [orchestrator]. `habits/habitAutomatic.ts` (`AUTOMATIC_FROM` 2026-12-14,
        `isAutomatic` = measure app-limits or meal-diary; money untouched); `habitAppLimitsDays.ts`
        (`appLimitsDayChecks`: complete measured day → kept at 0, 'fail' with count N; partial/unmeasured
        → nothing; `withAutomaticChecks`: hand checks of automatic habits ignored from 14/12, never
        deleted; before 14/12 unchanged) wired in `readHabitChecks.ts`; `habitMeasure.ts` leaves the
        partial day out of the week evidence (`partialDayExtensions` = "finora N"), so day marks sum
        to `verified`; `habitDayStates` no longer fills kept days for automatic days (and screen marks
        don't count as app use). No hand controls: tile tap opens the sheet, quick sheet shows
        `AutomaticNote` (+ diary link), calendar read-only with the day's extensions, hold/slip/reset
        sheets never open, `lib/habitSync.ts` refuses hand writes (`assertHandWrite`). Badges 🤖
        automatica + 🔬/🍽; HabitForm and level texts. Exports: `automatic` on LifeHabit/JSON; week line
        "automatic, measured N/7 days: K kept, M over (E extensions)" + per-app (allowed now N x limit,
        not always 7 x); meal "automatic (diary)"; month "automatic from 14/12". Tests
        `habitAutomatic.test.ts`; e2e `habit-phone-auto.spec.ts`, `habit-meal-diary.spec.ts` updated.
  - [x] B + B2. Built 2026-12-14 [opus-builder, reviewed]. Owner decisions: one table for versions
        and log; days judged by the rules of their day, a **week by the rules valid on its Monday**
        (a mid-week change counts fully from the next week; tiles keep the old weekly target/grace
        until Monday). Table `habit_versions` (migration `20261214160000`, pushed; RLS = habits,
        `is_member('habits')`; Dexie v43 `habitVersions`): rules snapshot after + `before`, Italian
        `changes`, note, source form/import/script/ricostruito; same-day edits merge. Judged fields:
        direction, target, perDay, grace, graceScope, measure + limits, measureMealMin, minimo,
        pieno, floor, normal (name/emoji logged only; cycle fields stay on the row). `habitOn(h, day)`
        via versions attached in memory (`attachHistory` in readHabitChecks.ts); `automaticFrom(measure)`
        replaces AUTOMATIC_FROM. "Storico modifiche" on the habit page (`HabitHistory.tsx`), "Nota
        (perché)" in the form, "Modifiche:" sub-line in week/month exports + `changes` in JSON. Rebuilt
        history: hub kind `habit-history`, `npm run life:habit-history-link -- file.json [--queue]`.
        Follow-ups [sonnet]: `appLimitsOf` (screen export) and two HabitRecap overshoot decorations
        still read the current row; month line's "automatic from 14/12" → `automaticFromText`.
- [x] HB-AUTO2 More automatic habits (owner, 2026-12-14; Things "HB-AUTO2a…", "HB-AUTO2b…" in 🛣️ Roadmap
      Dashboard). Same model as HB-AUTO A: a new measure in `isAutomatic()`, synthetic checks in
      memory, forward only from the day each one is switched on. Owner decisions: 🌙 Chiusura serale
      (cleaning), 🍳 Cucino a casa, 📖 Leggere, 🚶 10.000 passi, ⚖️ Annota peso stay **by hand**.
      Data never leaves the Mac except as per-day counts (like `life:screen-link`).
  - [x] (a) 🧗 Arrampicata + 🏃 Corsa from Notion [opus]: the owner logs every session in Notion;
        a row with `Done` ticked on a date = that day done. DBs (in `~/life/_sync/notion/map.md`):
        "Arrampicata" (`quando` date, `Done`, `Type`, `Dove`) and "Corsa" (`Quando`, `done`). Needs a
        ~/life export of per-day counts → import hub → a Dexie table, then the measure. Open questions
        for the owner when we start: which `Type` values count as climbing; one shared export or one
        per sport. **Answered 2026-12-14:** every `Type` counts (it is how the session was paid, empty
        included: any row with `Done` + a date); one shared export for both sports (per day and sport,
        sessions done); Notion only (the dashboard's /climbing project does not tick the habit).
        Starts the day it is switched on (its own start day, not 14/12).
  - [x] (b) 💬 Scrivere a persone from the chats [opus]: 1:1 chats only, no groups (WhatsApp +
        Telegram on the Mac, `chats-daily.py`). A person counts on a day if **the first message of
        that day in the chat is mine**, or I write **without answering a message of theirs**. Export
        only per-day counts (number of people), never names or text. Open questions when we start:
        all 1:1 chats or only the roster; how long a gap makes "not answering"; levels (Minimo 1
        person, Pieno N?). **Answered 2026-12-14:** every 1:1 chat except groups and business
        numbers (WhatsApp contacts with a business name; Telegram bots/service accounts), not
        only the roster; voice notes, photos, video, links, stickers count, reactions don't.
        **Rule changed after the numbers:** the first rule (their last message older than 6 h,
        night 00–08 excluded) gave ~9 people a day against ~3–4 ticked by hand (W48–W50: it
        counted the daily chatting with the same people); the owner chose **a person counts when
        I write in a chat quiet for ≥ 24 h (no message from either side)**: 24/11–13/12 mean 5.1 a
        day, min 2, max 12. **Levels: Minimo 2 people, Pieno 4, more = Over.** Counter (owner-side,
        counts only): `~/life/_sync/chats-reach.py report|export` → `_sync/chats-reach/dashboard.json`
        `{"version":1,"kind":"reach","days":{"YYYY-MM-DD":n}}`.
  - Built 2026-12-14 [opus-builder, reviewed]: table `life_auto_days` (migration `20261214180000`,
    owner-only, one row per day `{climb?, run?, reach?}`, merged per key; Dexie v44; added to
    `delete_my_cloud_copy`) + `habits.measure_sport` and measures `sessions` / `chat-reach`
    (`20261214180100`); both pushed. `npm run life:auto-link -- --changed --queue` (reads the two
    ~/life files; hub kind `auto-days`). Shared count rule `habitCountDays.ts` (meal diary,
    sessions: Pieno 1, 2+ Over; chats: Pieno 4 in `measureMealMin`, Minimo 2). Start day = the
    version that switches the measure (form edit), so earlier days stay by hand. Form "Verifica":
    "🧗🏃 sessioni Notion" (sport) and "💬 chat". Daily refresh: `/oggi` step −1b (~/life).
    **Owner step:** switch 🧗 Arrampicata, 🏃 Corsa, 💬 Scrivere a persone in the form (Verifica).
    Follow-ups [sonnet]: `e2e/habit-history.spec.ts` iphone flake (goes offline before the lazy
    HabitPage loads); chat total in exports clipped to the switch day; month line
    `automaticFromText`; habits-plan docs for the new measures.

## Cucina 🍳 (owner, 2026-12-13): done items (moved from ROADMAP.md 2026-12-31)

- [x] CU1 Seasonal fruit and vegetables for Trentino, done 2026-12-13 (sonnet-builder; Things "Cucina CU1: frutta e verdura di
      stagione"). Owner choices: read-only (no favourites). One page, three views:
      **Questo mese** (opens on the current month: frutta and verdura in two groups),
      **Calendario** (product × 12 months grid, in-season cells filled, current month column marked),
      **Inizia / finisce** (what starts next month, what ends this month). Products typical of or
      grown in Trentino carry a mark and can be filtered (e.g. apples Val di Non, small berries,
      cabbage, potatoes, chestnuts, plums, asparagus of Zambana). Data: one typed file
      `src/projects/cucina/seasonal.ts` (name, kind frutta|verdura, months 1–12, trentino flag, optional
      short note), ~60–80 products, seasons for an Alpine/Trentino climate (later springs than the
      Italian average; greenhouse-only months not counted), with the sources it was checked against
      in a comment at the top. Pure helpers (`inSeason(month)`, `startingNext`, `endingNow`) with
      tests. Registry entry + route (docs/NEW_PROJECT.md, local-only steps 1–3 and 6, skipping the
      Dexie table), icon from projectIcons.ts. Reference for a public local-only page: Zine
      (`src/projects/zine`, registry entry with `public: true`). Mobile-first, dark mode, e2e for the
      three views with a fixed clock.
      Done: 68 products (28 frutta, 40 verdura, 25 trentino), "Solo Trentino" filter, ‹ › month
      stepper, sticky calendar column; sources in seasonal.ts. Owner check left: pears, potatoes,
      cabbage, soft fruits, apricots, walnuts, borlotti use national calendars shifted for the Alps.
- [x] CU2 Seasons check, done 2026-12-14 (Things "Cucina: controllo stagioni [tu]"). The owner
      doesn't know the seasons and asked me to check. Checked on the web (sources in the
      seasonal.ts header): cherries June-August, strawberries May-September (mountain plots),
      Val di Gresta carrots and celeriac marked Trentino, Slow Food notes (Noce del Bleggio, mele
      storiche); Susina di Dro, Broccolo di Torbole confirmed.
- [x] CU3 Glossary page + frutta e verdura [sonnet, M; reference: CU1 `src/projects/cucina`].
      Route `/cucina/glossario` (Cucina links to it; App.tsx route, same registry entry). List:
      search, category chips, allergen "senza…" filter, A–Z, emoji. Entry
      (`src/projects/cucina/foods.ts`, typed): id, name, emoji, category, short description,
      varieties[] (name + what it's for), allergens[], priceBand 1–3, and the four tabs:
      **Spesa** (how to choose it, what to check, price band, in season now?), **Cucina** (methods
      and rough times, dose per person, raw→cooked weight, waste / clean weight), **Conserva**
      (fridge / freezer / pantry, how long, how to tell it has gone off), **Idee** (goes well with,
      dish ideas, substitutes with proportions). Season read from `seasonal.ts` by name (one source
      of truth); season views open the entry and the entry links back. First batch: the 68 products
      of `seasonal.ts`. Sources in a header comment. Tests (every seasonal product has an entry,
      search, filters), e2e list → entry → tabs with a fixed clock.
      DONE 2026-12-15: `/cucina/glossario` + `/:id`, 68 entries (28 frutta, 40 verdura), four tabs, search, category chips, "Senza…" allergen filter; Cucina links to the glossary and each product name to its entry. Conserva shape is `places[] + spoiled`.
- [x] CU4 The other categories [sonnet, M]: legumi, cereali e farine, carne (cuts as varieties),
      pesce, uova e latticini, formaggi (Trentino ones marked, like CU1), erbe e spezie, dispensa
      (oils, vinegars, sauces, sugar, salt…). Same entry shape; ~150 more entries; checked on the
      web, sources in the header. Maybe split per category when reached.
      DONE 2026-12-15: 153 more entries (legumi 19, cereali 18, carne 20, pesce 20, uova e latticini 8, formaggi 20 with 7 Trentino, erbe e spezie 22, dispensa 26); one file per category under `foods/`.
- [x] CU5 Nutrition values [sonnet, S]: kcal, proteins, carbs, fats, fibre per 100 g edible part,
      plus a typical portion, from the CREA tables (Tabelle di composizione degli alimenti) where
      the food is there; shown in the Cucina tab.
      DONE 2026-12-15: every entry has `nutrition` (+ portion and source), box with bars in the Cucina tab, kcal for the portion. Values written from memory of CREA/USDA, NOT checked online (see CU13).
- [x] CU7 Favourites and my notes [opus, M]: star + one free note per food. Dexie table first
      (works signed out), then a Supabase table owner-only (RLS like the other owner-only tables,
      migration; orchestrator pushes), an engine in `engines.ts`. Friends opening the public page
      see neither. "Preferiti" chip in the list.
      DONE 2026-12-15: Dexie v45 `cucinaFoodNotes` (id = food id), migration
      `20261215120000_cucina_food_notes` pushed + types regenerated, engine `cucinaNotesSync` ("Note di
      Cucina", owner scope, in `delete_my_cloud_copy`). ☆/★ on the entry, "Le mie note" (saves while
      typing), ★ on rows, "★ Preferiti" chip. Hidden for signed-in guests (`useGuestViewer`), works
      signed out on Dexie alone.
- [x] CU7b Settings sync switches show owner-only projects (Cucina, Events) to signed-in guests:
      hide them [sonnet, XS].
      DONE 2026-12-18: `switchableProjectIds({ owner })` skips `privateScope: 'owner'` engines for a guest
      (or while the role is unknown); used by /settings and the home "Solo su questo dispositivo" badge; test in `engines.test.ts`.
- [x] CU8 Compare foods [sonnet, S]: pick 2–3 entries, side by side: nutrition, price band,
      cooking times, storage.
      DONE 2026-12-15: "⚖️ Confronta" mode on the list (2–3 foods), `/cucina/glossario/confronta?ids=…`, sticky first column; "Confronta" on an entry preselects it.
- [x] CU14 **Ricettario and Il Menu** (owner, 2026-12-24) [M]: `/cucina/ricettario`, eight places (antipasto, zuppa, pesce,
      carne, piatto principale, insalata, dolce, bevanda), one dish each, only dishes the owner has made; dishes can change
      and keep their dates. Recipe: ingredients linked to the glossary, steps, difficulty, portions, macros (worked out from
      the ingredients, or typed), a vote per time it was made, where it comes from. Meal diary entries that name a dish link
      to it. Life Server page Menu (`~/life/_sync/menu.py`). CODE DONE 2026-12-24 (Dexie v47); migration pushed, types
      regenerated and 38 recipes loaded the same day (from the chats, Things and screenshots, plus new
      simple ones; no cheese, owner). Season worked out from the ingredients; note lines like "Estate: pesche" are variants. Versions of a dish link by name ("Tiramisù alle pesche" -> "Tiramisù"). Diet (vegano, vegetariano,
      pesce, carnivoro) worked out from the ingredients; cuisine from a note line "Cucina: giapponese"; filters for both. Pushed 2026-12-24.
- [x] CU15 **"Ho questi ingredienti, cosa ci faccio"** (owner, 2026-12-24) [S]: `/cucina/ingredienti?con=uova,spinaci`
      (from the Ricettario and from every glossary entry). Pick foods: the owner's recipes that use them, with what is
      missing (water, salt, pepper and oil count as there), dish ideas from the entries, what goes well with all of them.
      Logic in `withFoods.ts`; no table, the picks live in the URL; public, a guest does not see the recipes. DONE 2026-12-24.
- [x] CU16 **Dispensa** (owner, 2026-12-24) [M]: `/cucina/dispensa` (from the Ricettario). Owner choices: only a state
      (c'è, sta finendo, finito), optional expiry, no quantities; the shopping list "Da comprare" lives on the page
      ("Preso" puts it back, copy or share the list). Glossary foods or any name; ids from the food or the name, so two
      devices never make doubles. "Ho questi ingredienti" counts what is there. DONE 2026-12-24 (Dexie v48,
      `cucinaPantrySync.ts`); migration `20261224210000_cucina_pantry` pushed (this CLI needs `db push --remote`), types regenerated.
- [x] CU17 **`/pantry-reconcile [days] [text]`** (owner, 2026-12-24) [S]: Claude Code command like `/meal-reconcile`: diary
      entries logged after an item's last change, plus "comprato / finito" in plain words, become a diff of states; written
      after the OK, never deletes. Step 0b2 of `/oggi`, offered in `/settimana`. `/meal-reconcile` and the nutritionist now
      use `--remote --read-only` (the CLI refuses plain queries from an agent). DONE 2026-12-24.
- [x] CU18 **Dispensa ↔ Spesa in Things** (owner, 2026-12-24) [M]: both ways, `npm run sync:spesa` (a step of `sync`) and
      inside `/pantry-reconcile`. Owner choices: both directions, also without Claude when the names are equal, conflicts
      always asked. Mac only (Things cannot be read from the phone). Rules in `scripts/spesaMatch.ts`. DONE 2026-12-24.
- [x] CU19 **No food left in "Altro"** (owner, 2026-12-24) [S]: `/pantry-reconcile` links every `altro-` food to its page in
      Alimenti (the row takes the food's id), and writes the page from scratch when there is none. First seven: banane, pomelo,
      hummus, seitan, tagliata vegana, sgombro, pan bauletto. No new column. DONE 2026-12-24.
- [x] CU20 **From the Dispensa straight to the food** (owner, 2026-12-24) [S]: today its page in Alimenti opens only from
      "Scheda", inside the opened row. Wanted: a direct, visible link on the row (`Row` in `Dispensa.tsx`), with expiry and
      "Togli" still reachable; also in "Da comprare" and "Da usare presto". Things without a page (`altro-`) get no link.
      DONE 2026-12-27: the name is the link, expiry and "Togli" open from the arrow.
- [x] CU21 **Manuale** (owner, 2026-12-30) [M]: `/cucina/manuale` + `/:id`, the fifth section: the owner's how-to cards (cleaning,
      storing, organising, other), written, changed and deleted in the app, also offline; search and category in the URL; an
      optional food, linked both ways with its page in Alimenti; hidden from guests. DONE 2026-12-30 (Dexie v49, `cucinaManualSync.ts`);
      migration `20261230220000_cucina_manual` pushed, first four cards (finocchi, sedano) loaded. Later, optional: cards prepared
      by Claude through /importa.
- [x] CU6 Page + lesson model + **knife cuts** [sonnet, M; after CU3]: how to hold the knife and
      the claw grip; brunoise, julienne, chiffonade, mirepoix/dadolata, rondelle, spicchi, a
      bastoncino, with sizes in mm and a drawing each. Word index. Tests + e2e list → lesson.
      DONE 2026-12-15: `/cucina/tecniche` + `/:id`, word index, inline SVG figures, 10 knife lessons. Cucina links to Tecniche.
- [x] CU9 **Meat cuts and cleaning fish** [sonnet, M]: SVG maps of beef, pork, chicken with the
      Italian names of each cut and how to cook it (links to CU4's meat entries); fish: scaling,
      gutting, filleting, squid and mussels cleaning.
      DONE 2026-12-15: 7 lessons, manzo/maiale/pollo maps with tables, fish filleting.
- [x] CU10 **Cooking methods** [sonnet, M]: rosolare, saltare, brasare, stufare, sbianchire,
      lessare, al vapore, al forno, alla griglia, frittura, confit, bassa temperatura: what happens,
      when to use it, heat and times.
      DONE 2026-12-15: 12 lessons.
- [x] CU11 **Bases and doughs** [sonnet, M]: soffritto, brodi e fondi, roux e besciamella,
      emulsioni (maionese, vinaigrette), mantecare; pasta fresca, pane, pizza, frolla (hydration,
      yeast, rest). Maybe split when reached.
      DONE 2026-12-15: basi 6, impasti 4 (baker's percentages).
- [x] CU12 **The why (science)** [sonnet, S]: Maillard, salt and timing, starch and gelatinisation,
      resting meat, smoke points of oils, acids and emulsions; linked from the lessons that use them.
      DONE 2026-12-15: 6 lessons; lessons ↔ foods linked both ways, a test checks every link resolves.

## Esercizi 🤸 (owner, 2026-12-27): done items (moved from ROADMAP.md 2026-12-31)

- [x] ES1 **The base, with 6 sample exercises** [opus] [M]: project entry and routes, types, the figure (joints per position →
      SVG), the body outline, list with filters (group, muscle, equipment) and search, exercise page (positions, steps,
      muscles, common mistakes, easier / harder variant, when to stop). Two exercises per group. Done when the owner likes the
      style of the drawings: only then the content below. BUILT 2026-12-27 (`src/projects/esercizi/`), waiting for the owner's
      look. A new exercise is one entry in `exercises.ts`: give hands, feet, hip, shoulder; `skeleton.ts` places elbows and knees.
      DONE 2026-12-27: the owner likes the drawings, same style for ES2-ES4. The 35 exercises to add are the checklist of the
      Things to-do "🤸 Esercizi: i fondamentali da aggiungere" (what the owner deletes there is not wanted).
- [x] ES2 **Forza** [M]: DONE 2026-12-28, 20 in all with the two samples. Beyond the owner's list: pull from above and side walk
      with the band, chaturanga (an isometric hold).
- [x] ES3 **Mobilità e stretching** [M]: DONE 2026-12-28, 14 in all. New muscle on the outline: adductors.
- [x] ES4 **Arrampicata** [M]: DONE 2026-12-28, 10 in all; shared exercises carry both tags.
      Data now in `src/projects/esercizi/exercises/{forza,mobilita,arrampicata}.ts`. The band drawings assume a LONG loop (about
      1 m), except the side walk (short loop): the owner still has to check which one it is.
- [x] ES5 **Ideas** (owner, 2026-12-28; no AI, offline): ready-made sequences (fixed lists of
      exercises already there, e.g. warm-up before climbing), a timer on the exercise page, favourites (these need saved data,
      so they go beyond "read-only": decide first).
      DONE 2026-12-31: sequences = ES8, favourites = the 👍 of ES15, and `Timer.tsx` on every exercise whose dose is one held
      time (`hold.ts` reads it; the lower end of a range), side by side when the dose is per side. Beep not yet tried on an iPhone.
- [x] ES6 **Second set** (owner, 2026-12-28) [M]: DONE 2026-12-28, all 24 (10 forza, 8 mobilità, 6 arrampicata): 68 exercises in all.
      New muscle on the outline: tibialis. Figures seen from above lie on a mat. The band drawings assume the long loop here too:
      check them when the owner has measured the bands (its own to-do in Things).
- [x] ES7 **Third set, groups balanced** (owner, 2026-12-28) [M]: DONE 2026-12-28, 29 more (3 forza, 11 mobilità, 15 arrampicata):
      97 in all, by main group 33 / 33 / 31. Owner's standing rule: **everything can be done at home without equipment**, at most a
      chair, wall, sofa or books, and bands whose size is not known yet. The 4 new band exercises say what to do with a long and
      with a short loop; the 18 before them assume one size.
- [x] ES10 **Band exercises from a printed leaflet** (owner's photo, 2026-12-28; made for long loops,
      **not the owner's bands**: theirs are Decathlon's, size still unknown) [M]: DONE 2026-12-28, 18 more, all
      forza (51 / 33 / 31, 115 in all). Only the movements were taken, read from small pictures: drawings and texts are ours. Left
      out: those already there and those that need a bar or parallel bars (assisted pull-ups and dips, most of "Advanced").
- [x] ES11 **Ready to be shared** (owner, 2026-12-28) [S-M]: a line on every exercise ("general advice, not a substitute for an
      instructor or physiotherapist"), first of all; band exercises labelled long loop / short loop / both, with a filter; whether
      a visitor from the Esercizi link sees only Esercizi waits for SH1.
      Warning line on every exercise and the Esercizi-only address (SH2): BUILT 2026-12-30. Band labels and filter: ES13.
- [x] ES12 **Kettlebell exercises** (owner, 2026-12-30) [M]: DONE 2026-12-30, 9 exercises (124 in all) in `exercises/kettlebell.ts`:
      deadlift, goblet squat, swing, one-arm row, half-kneeling press, reverse lunge, one-sided carry, halo, Turkish get-up. Weights at
      home: 12, 16, 20 kg. `bells` in a pose draws the kettlebell; `weight` holds a beginner's start in kg (general knowledge: ES9).
- [x] ES13 **"Cosa hai"** (owner, 2026-12-30: "what you have, and how, must be selectable") [M]: DONE 2026-12-30 (`gear.ts`,
      `GearPicker.tsx`): loop long / short, kettlebells by weight; the list shows only what can be done, the sheet gives the start
      weight among one's own. On this device only (localStorage `dashboard:esercizi-gear`), no sync. Every band exercise says long, or
      long or short (`shortLoop`, 9 of them: judged from the texts, to try when the bands are measured).
      Same day: hardness per loop length (leggero / medio / duro; Decathlon's kilos = the pull at double length) and a starting band
      (`band`) on all 40 band exercises.
- [x] ES14 **Two trainers with opposite views** (owner, 2026-12-30) [M]: DONE 2026-12-30. Two AI reviewers, strength vs control; 72
      proposals, 61 applied. Kept from strength: reps in reserve and a rule to go up, no ceiling on press and swing. Kept from
      control: low starting weights, stop signs (osteoporosis, glaucoma, blood pressure, joint replacement), easier entries. This is
      not ES9: no human expert has seen the texts. Both agreed, owner said yes: out `kickback-elastico`, `alzate-frontali-elastico`,
      `good-morning-elastico`, `tirata-mento-elastico`, `superman`; in floor press, glute bridge and one-leg deadlift with the
      kettlebell. 122 exercises in all.
- [x] ES15 **Votes** (owner, 2026-12-30) [S]: DONE 2026-12-30 (`votes.ts`): 👍 / 👎 at the end of every exercise. 👎 takes it off the
      list, "Scartati" brings it back; 👍 gets a filter (this covers the favourites of ES5). On this device only (localStorage
      `dashboard:esercizi-votes`), so it works for someone who has only the solo app.
- [x] ES16 **Personal workout with growing load** (owner, 2026-12-30) [L] **DONE 2026-12-31** (not yet tried on real devices): a workout from the exercises one has,
      that remembers sets, reps and weight or band, and says when to go up (reps, then load, then a harder version) or back down
      after a break. No AI, offline, data on the device only, and usable in the solo app. Goes beyond "read-only": choose the owner's
      questions first (goal, days, minutes; picked by hand or proposed by simple rules) and where the data lives (Dexie + backup
      file; sync for the owner or not).
      **Owner's answers (2026-12-31)**: proposed by simple rules (gear, votes) and then editable; the goal is chosen in the app
      (general strength, climbing, mobility; days and minutes there too, 3 days of 30 minutes to start); the owner's data syncs
      between devices, whoever has only the solo app keeps it on the device with a backup file. **A workout timer**: one picks
      the length (e.g. "15 minutes"), the workout is built to fit it and the timer guides it to the end.
      Done: `src/projects/esercizi/workout/` (rules in `build.ts`, `progress.ts`, `run.ts`; slots, advanced list and rests in
      `catalog.ts`), pages `/esercizi/allenamento`, `/in-corso`, `/storico`, solo app too; `eserciziSync.ts` with `esercizi_plan` and
      `esercizi_sessions` (owner only, `20261231150000_esercizi_workouts.sql`), Dexie v50; the running workout stays on the device.
      The eight sets run on the same timer. The solo app has no Supabase client at all. No trainer has reviewed order, advanced list
      or rests.
      Builds on ES13 (gear), ES14 (rule to go up), ES15 (votes); replaces "Later" below.
- [x] ES8 **Recommended sets of exercises** (owner, 2026-12-28) [M] DONE 2026-12-31: ready-made sets from the exercises already there, no AI, offline
      (replaces "ready-made sequences" in ES5). Read-only fixed lists; bodyweight first, band exercises only as an option.
      Eight sets in `sets.ts` (`/esercizi/set`, solo app too); a test checks that the stated minutes add up. "Arrampicata a casa"
      cannot train the fingers without a band, and says so. No trainer has reviewed the sets.

## Life, Habits, Events: enhancements (owner, 2026-12-02): done items (moved from ROADMAP.md 2026-12-31)

- [x] HB1 Levels model [opus, M] DONE 2026-12-02 (migration `20261202120000_habit_levels` pushed, types
  regenerated; words stay in floor/normal, minimo/pieno hold {value, unit}; `setDayLevel` + `dayLevelError` for HB2;
  `habitLevels.ts` has ◐ ● ★ and the export line): each habit gets a precise **Minimo** and **Pieno**
  (`{ value: number, unit: string, text?: string }` each; unit free but short: min, km, bicchieri,
  pagine…). A day can be **Minimo** (◐), **Pieno** (●) or **Over** (★, past Pieno, optional
  amount), plus rest/missed as today. Over counts as done and is a bonus in stats. Back-compat: the
  old free-text `floor` becomes `minimo.text` (no value until set), old `'floor'` checks stay ◐,
  plain done = Pieno. Store: habits + `habit_checks` (new status `'over'`, optional `amount`):
  check RLS/columns, write the migration (orchestrator pushes, then `db:types`). The habits export,
  the Life week export and the habit boards carry level + value ("Corsa = Over (45 min)"),
  never just ◐. Unit tests for the state rules and the export.
- [x] HB2 Check-in on the Habits page DONE 2026-12-02 (hold sheet = `HabitLevelChoices`, calendar brushes and
  recap use `setDayLevel`, tile ◐ ● ★ + amount)
  + 2026-12-02 (owner: "enforced"): levels REQUIRED to save (`levelsProblem`: to-do = Pieno and Minimo
  number + unit, Minimo < Pieno in the same unit; to-avoid = the limit; measured habits exempt); Habits
  page notice lists habits still without them; hold sheet redesigned (three level cards, Over asks the amount). [sonnet, S; reference: HabitQuickSheet]: tap = Pieno; hold
  opens Minimo / Pieno / Over (amount field) / Riposo / Saltato, each with its exact value; the
  form edits Minimo and Pieno as number + unit + optional text; bigger targets. Tile shows the
  level icon.
- [x] HB1c Minimo by habit type [opus] DONE 2026-12-02 (no migration: scoped `minimo` {value, unit, scope
  taps|week|pct}, slip limits stay in grace/graceScope; `habitLevelKind`; HB1d 2026-12-02: perDay>1 AND target<7 = kind 'taps-week', day on taps + week on days,
  days Minimo in `minimo.weekDays`) (owner 2026-12-02): multi-tap → Minimo in taps/day (🌱 auto from taps);
  fewer days a week → Minimo in days/week (the week is judged ✅/🌱/missed); daily single → quantity + unit.
  Negative: Pieno = clean ✅, Minimo = within the limit 🌱, past ❌; limit in slips/day, slips/week or a
  quantity, aligned with `grace`. Complex: app limits ≤ N extensions/week 🌱, money ≤ +X% of the budget 🌱,
  meal diary fewer entries than Pieno 🌱 and more ⚡. Emoji 🌱 ✅ ⚡ 😴 ❌, extra taps = ⚡ Over (98864b0).
- [x] HB3 Habits in Oggi DONE 2026-12-02 (in the Oggi block `DayFocusSection` on /life, today only;
  `HabitTodayTiles` shared with the Habits page, `TodayHabitsGrid`; /life/oggi is only the import screen) [sonnet, S; reference: HabitsPanel tiles]: today's habits under the focus
  lines in Life → Oggi, same tap/hold and levels. Offline/Dexie only.
- [x] HB4 Clearer progress [sonnet, S] DONE 2026-12-02 (⋯ sheet = HabitLevelChoices; cells lime/emerald/violet
  with 🌱 ✅ ⚡; week chips 3/3 ✅ · 1/3 🌱 · 1/3 ✕; `habitProgressSplit.ts` 30-day / 4-week split): calendar cells and legend still show ✓ for Pieno, and the ⋯ sheet
  (`HabitQuickSheet`) still has the old ✓/floor choices: move both to ◐ ● ★; calendar and overview show them distinctly; per habit
  the last 30 days split Minimo / Pieno / Over; streak counts all three.
- [x] HB6 Over: think it through DONE 2026-12-08. Owner's rule (2026-12-08): each ⚡ +1 adds one Pieno
  ("Corsa" Pieno 20 min: one press = Over (40 min)); a typed amount is kept and presses add to it (45 + one =
  65); a bare Over counts as one press (40). Typing an amount replaces earlier presses (it is the day's total).
  Only once-a-day habits with a Pieno amount (kind qty); multi-tap and weekly unchanged. Derived in
  `habitDayStates.ts` (so tile, recap, calendar, exports and `tuneLevels` all read it); `addExtraTap` in
  `habitSync.ts` keeps an Over row's amount and reason. Tests in habitDayStates/habitSync/habitLevels. (owner, 2026-12-07). Done so far: the hold
  sheet's "⚡ +1" (once the day is done, each tap adds one; past Pieno = Over) is on every habit to do, not only
  multi-tap ones (`extraTapLabel` in `habitLevelOptions.ts`; not on "don't" or measured habits). Open:
  1. Two Over paths collide on a once-a-day habit: the Over card with an amount ("45 min") vs ⚡ +1 (a count).
     +1 replaces a written amount with taps, and the exports then say "Over (> 20 min)", not how much.
  2. Owner's idea: an Over without an amount just adds the Pieno unit (each ⚡ +1 = one more unit / one more
     Pieno?): decide which, and what the amount means then ("Over (2 × 20 min)"? "Over (40 min)"?).
  3. Then align the tile, recap, calendar, exports and HB5a (`tuneLevels` reads Over amounts) to the one rule.
  Ask the owner (plain words) before building.
- [x] HB7 No habits in Oggi's Focus block DONE 2026-12-08 (`TodayHabitsGrid`, its e2e life-oggi-habits and the tiles' `compact` prop removed) [sonnet, XS] (owner, 2026-12-08: "non voglio le abitudini nel
  blocco Focus di oggi"). Drop `{isToday && <TodayHabitsGrid />}` from `life/week/DayFocusSection.tsx` (its only
  use): habits stay on the Habits page. Check whether `TodayHabitsGrid` (and the A–Z | Urgenza picker's "also used
  by Life → Oggi" note) then has other users; delete it if not, and fix any e2e/test that expects tiles in Oggi.
- [x] LF1 Timeline page DONE 2026-12-02 (`/life/timeline`, `life/timeline/`, Timeline button on Life; e2e
  life-timeline; follow-ups [sonnet, XS]: EA1b rows as fallback for weeks without a plan, route in
  e2e/offline.spec, open week in the URL, Italian titles on reused week sections; History/Month kept for now) [opus, M]: one page (from Life) with months as sections (lead engine) and
  their weeks inside, each week one compact row (engines bar, focus done/planned, lens); tap to
  expand the week (plan, notes, playbook). Replaces jumping between Settimana, Mese and history.
  Reuses `attentionView.ts`; weeks without data show "—". Offline/Dexie only.
- [x] LF2 Faster daily use + clearer overview DONE 2026-12-02 (Oggi first; `WeekGlance` line; ⋯ `LifeMenu`; History
  and Attenzione card removed, Month review kept behind Timeline → "Rivedi il mese" (engine scores, /month export);
  month bars in Timeline; Regole/Playbook folded, Sunday check open on Sunday or when partial; Life UI in Italian).
  LF2b DONE 2026-12-02: Import/Edit pages + previews in Italian; timeline `?week=` / `?month=` in the URL (Back works).
  Left: validation error strings in `model/validate.ts` / `engineHistory.ts` still English [sonnet, XS].
  Owner 2026-12-02: Oggi block (focus + habits) first with nothing above it; one compact week line at a glance
  (focus x/y, habits x/y, engines bar); header = Timeline + one ⋯ menu (Import, Edit week); History and Month
  buttons dropped, Timeline replaces them (Month's Attenzione card moves into the Timeline months); week body
  folds rules, playbook and Sunday check (Sunday check opens itself on Sunday); all Life labels in Italian.
- [x] EV1 Less noise DONE 2026-12-02 (threshold kept at 30 signals; score < -0.1 folds under "Altri N · meno per te";
  saved/going/hand-added/👍 never folded; "Per te" chip toggles) [opus, S]: "Per te" as the default order once enough signals exist (check the
  threshold), low-score events folded under "Altri N" instead of mixed in; one tap to see all.
- [x] EV2 The weekend faster DONE 2026-12-02 (phone bar: Oggi/Domani/Weekend/In scadenza + 🚗 30/50/75/120 min;
  "Oggi" remembers its Rome day and the page clock moves forward on a new day) [sonnet, S]: Oggi / Domani / Weekend + distance presets always
  visible at the top on the phone (no sheet); fix the remembered-"Oggi" caveat of item 2.
- [x] EV3 Quicker feedback DONE 2026-12-02 (inline 40px 👍/👎; 👍 ring + "Ranking aggiornato", 👎 fades out with
  Undo; re-rank 1.2 s later with Per te on). Device check of fade/re-rank/next morning [owner] [sonnet, S]: 👍/👎 inline on the collapsed card, one tap, with a short
  visible effect (card moves/fades, "ranking aggiornato").

## Offline: collecting data with no connection (owner, 2026-12-10): done items (moved from ROADMAP.md 2026-12-31)

- [x] **OF1 Backup per device** ALREADY THERE (found 2026-12-10): Settings → Backup has Export backup, Send backup… (share sheet: AirDrop / Files) and Import backup (`src/lib/backup.ts`: every table except outbox, Blob tables and `learningAccess`; file `dashboard-backup-YYYY-MM-DD.json`, `{ format: 'dashboard-backup', version, exportedAt, tables }`). The Mac side files it (`~/life/_sync/dashboard-data.py --file`). Remaining, optional [sonnet, XS]: a link to Settings → Backup from the Life menu, and the format in `docs/HANDOFF-life.md`. Original brief: [opus, S–M] — a "Scarica backup" button (Settings, or the Life
      menu) that writes this device's owner data as one JSON file (`dashboard-backup_<device>_<YYYY-MM-DD>.json`)
      and offers it through `src/lib/share.ts` (`shareOrCopy` pattern: iOS share sheet → AirDrop / Save
      to Files; desktop → download). Tables: every Dexie table in `src/lib/db.ts` that holds the
      owner's own data (Life, Habits, Meal diary, Oggi, Money, Learning progress…), plus a header
      (schema version, device label, export time, outbox count from sync health). Skip caches that
      can be rebuilt (events cache, course chunks) and anything secret (auth session, tokens). Works
      offline and signed out. The file never goes to Supabase or any server. Acceptance: unit test of the
      dump (tables listed, secrets absent), e2e: click → a file with the expected keys; `npm run build`.
      **Also the Mac's copy of the history** (owner, 2026-12-10): the same file, AirDropped to the Mac, is
      filed raw into `~/life/_sync/dashboard/backup/` (Life roadmap LO2) and read by `life-facts.py` and
      the launcher's Dati page (LO1), so all past data is viewable offline in `~/life` too. Keep the
      format stable and documented (`docs/HANDOFF-life.md`, a "Backup file" section: header, one key per
      table, rows as in Dexie): it is now an interface between the two repos.
- [x] **OF2 Merging a backup into another device, offline** ALREADY THERE (found 2026-12-10): `restoreBackup` merges by id, newer `updatedAt` wins, synced rows go through the engines' `upsertMany` (so into the outbox), one transaction; tests in `backup.test.ts` / `backup.sync.test.ts`. No preview per table (only "Restored N rows (M already up to date)"); add one only if it is missed. Original brief: [opus, M, after OF1] — "Importa
      backup" reads an OF1 file and **merges** it into Dexie by primary key: last writer wins on
      `updatedAt`, soft deletes kept, rows from a different schema version refused with a clear
      message. Every merged row also goes into the outbox, so it syncs to Supabase once
      online (go through the same write path `cloudSync.ts` uses; never write around the outbox). A preview
      first (per table: new / newer / older-skipped), then one tap. This gives phone → Mac (or
      iPad) "sync" by AirDrop with no internet. Risks: Habits same-day rows on two devices (see H2
      in the archive: same id rule), Oggi append semantics (merge lines, never replace). Tests: merge
      matrix (new, newer, older, deleted), outbox populated, idempotent on a second import.
- [x] **OF3 Month export (and every export) saveable as a file** DONE 2026-12-10: "💾 Salva come file" on the week export (`ExportSection.tsx`) and the month export (`MonthView.tsx`), via `saveTextFile` in `src/lib/share.ts` (share sheet with a file, else download); names from `model/exportFiles.ts` (`2026-W50_07-12_export.md`, `2026-11_month-export.md`, the names ~/life keeps); tests in `share.test.ts`, `exportFiles.test.ts`. No other Life export copies to the clipboard. Not yet tried on a real iPhone (OF5). Original brief: [sonnet, XS] — `MonthView.tsx`
      "Esporta il mese per /month" only copies; give it the same share button as the week export
      (reference: `src/projects/life/week/ExportSection.tsx`, `shareOrCopy` + `canShare`), so on the phone
      it can be AirDropped or saved to Files. Filename hint `YYYY-MM_month-export.md`. Check any other
      export button in Life (engines, habits) and do the same. e2e/unit as ExportSection's.
- [x] **OF4 Commands read the saved exports (catching up after days offline)** DONE 2026-12-10: `settimana.md` step 1.1 and `month.md` fall back to `~/life/_sync/inbox/offline/` (oldest first, then moved to `~/life/_sync/dashboard/YYYY/`, where ~/life keeps saved exports, instead of `processed/`); `oggi.md` has the backfill (past dates accepted by `life:oggi-link`, checked; a link replaces the day, so the day's hand-added rows go in it too) and the back-online order. Original brief: [orchestrator, S] —
      `.claude/commands/settimana.md` and `month.md`: when the clipboard holds no Life export, read
      the newest matching file in `~/life/_sync/inbox/offline/` (filed there from `~/Downloads` by the
      Life launcher, see the Life roadmap LO2) (week: `<details>` JSON block; month:
      `# Life month`), say which file, move it to `processed/` after the run. Several missed weeks: one
      `/settimana` per week, oldest first. `oggi.md`: a **backfill** note: `life:oggi-link` with a
      past date to bring in the days logged in Things only (check that the script accepts past dates;
      if not, allow up to 14 days back [sonnet, XS]). Add a short "Back online" order to `oggi.md`:
      open the phone app first (outbox flush), then the Mac, Things on both, `~/life/_sync/pull.sh`,
      `/meal-reconcile N` for the missed days, then the commands oldest first. The `~/life` side
      (`/quarter`, `/year`, filing AirDropped files, offline `pull.sh`) is on the Life roadmap
      (Things "🛣️ Roadmap Life", details in `~/life/_sync/offline/ROADMAP.md`, LO1–LO3).
### Seeing the data offline (the app does the reading Claude does online)

Already there, don't redo: Habits calendar, weekday patterns (`HabitPatternCard`), per-habit recap,
Life Mese, week glance, timeline. Missing: combining sources, and the `/month` proposals. All of
these compute on Dexie only (work offline and signed out), show counts and never call a server.
Below 6–8 weeks of data, label patterns "indizio" (hint), the way `/month` does.

- [x] **OF6 Month proposals in the app (bozza salire / restare / scendere)** DONE 2026-12-10: `src/projects/life/model/monthProposals.ts` (pure; per live habit over the month's complete weeks: up = target hit every judged week, down = hit in under half, close = nothing logged in the last 2 complete weeks, else stay; `(indizio)` under 2 judged weeks; why line with hits of weeks, done/expected or slips, last month), shown as "Bozza, decidi tu" in the Mese card "Salire, restare o scendere?" and exported as `## Draft proposals` before `## Engines`; `/month` step 4 starts from it; tests `monthProposals.test.ts`. Not done from the brief: **returns** (needs day-level data, not in `LifeHabit`; add with `habitDaysData` if missed). Seen in the dev app with demo data (Mese → "Bozza, decidi tu"); early in a month it says "nessuna settimana completa ancora". Original brief: [opus, S–M] — on the
      Mese page (`src/projects/life/week/MonthView.tsx`), per live habit: done of days with a verdict,
      the weekly done vs `habitTarget()` for each week of the month (reuse `habitStats.ts`,
      `useHabitWeekRows`), weeks target hit x of N, **returns** (a done day within a day after a
      miss), last month for comparison, then a **draft**: up (target hit every week), stay, down
      (target missed in most weeks), close (no log for 2+ weeks), with one line why and the numbers. A
      draft only, labelled "bozza, decidi tu": never changes a habit. The month export (`# Life
      month`) gains a `## Draft proposals` section, so `/month` starts from it (update
      `.claude/commands/month.md` step 2.2 to read it). No new fields: if a criterion other than the
      weekly target is ever needed, that is a separate task. Tests: proposal rules (pure function),
      returns count, partial month ("fino al <data>").
- [x] **OF7 Notes for later (Note per dopo)** DONE 2026-12-10: kind `'note'` (`LifeNoteEntry`, value `{text ≤300, target settimana|mese, done}`), migration `20261210120000_life_notes.sql` (kind check widened + `life_entries_note_value`; pushed to production 2026-12-10 after a `--linked --dry-run` showing only it; `db:types` unchanged), `addNote/updateNote/removeNote` in `lifeSync.lists.ts`, `model/notes.ts` (+ tests), block "📝 Note per dopo" on the week page (target settimana; new block id `notes`, column 2) and card "📝 Note per il mese" on Mese; week export `## Notes for /settimana`, month export `## Notes for /month`; `settimana.md` / `month.md` read them and tick nothing. Original brief: [sonnet, S] — a quick text box in Life (week page
      and Mese) to jot something for Sunday or for the month, saved as a new `LifeEntryKind` `'note'`
      in `life_entries` (reference: the `'idea'` / `'upgrade'` kinds and `UpgradeList.tsx`; check that
      the Supabase column has no check constraint on `kind`: if it has, this becomes [opus] with a
      migration). Each note: text, day, target (`settimana` | `mese`), done flag. The week export
      adds `## Notes for /settimana` (open notes of the week) and the month export
      `## Notes for /month`; the commands read them and mark nothing (he ticks in the app). Works
      offline; syncs like the other entries. Tests: export sections, kind filter in `summary.ts`.
- [x] **OF8 "Insieme": what goes together** DONE 2026-12-10: `src/projects/life/insieme/` (`insiemeData.ts` pure: per day habits done vs asked, Oggi done/planned, meals, body days (Physical Health habits), the week's Sunday mood (question found by label "Umore"); conditions = each "do" habit, body days, meals logged, weeks with mood ≤ 2; outcomes = Oggi completo, pasti registrati, metà delle abitudini; ≥ 8 days each side, |gap| ≥ 15 points (added: smaller gaps were noise in the demo data), top 5; `loadInsieme.ts` reads Dexie, last 90 days), page `/life/insieme` (button on Timeline, link on Mese), month export `## Insieme`; `/month` reads it as questions only; tests `insiemeData.test.ts`; seen in the dev app. Original brief: [opus, M, after OF6] — a Life view that puts per day:
      habits done, Oggi done of planned, the Sunday check-in (energy/mood of the week), meals logged,
      body days (habits tagged Physical Health), and shows simple pairings with counts, for example "giorni
      con arrampicata: Oggi completo 7/10 vs 4/12 negli altri" or "settimane con energia ≤ 4: N pasti
      registrati in meno". Rule: a pairing is shown only with ≥ 8 days on each side, always with both
      counts, never as "causes"; sorted by the size of the difference; at most 5. Pure functions in
      `src/projects/life/insieme/` with tests; one page linked from the Life menu and the Mese page.
      The month export gains `## Insieme` (the top 5 lines).
- [x] **OF9 Year in pixels** DONE 2026-12-10: route `/life/anno` (`src/projects/life/year/YearPixels.tsx`, button "🟩 Anno in pixel" on the Timeline), data `yearPixelsData.ts` (pure: a day = mean of habits done against what the running "do" habits ask per day (target/7, capped at 1) and Oggi done of planned (slots 0-2, cancelled left out); 4 levels; empty = nothing logged; tap → `/life/timeline?week=`); 14px squares, fits an iPhone width; tests `yearPixelsData.test.ts`; seen at 390px with demo data. Own emerald scale, not the habit calendar's. Original brief: [sonnet, S] — one grid for the year (rows = weeks, 7 columns), one
      square per day coloured by how full the day was: share of the day's habits done + Oggi done of
      planned (0 to 1, 4 levels, empty = nothing logged). Tap a day → that day's week page. Reference:
      `src/projects/habits/HabitCalendar.tsx` + `habitCalendarData.ts` (same colour scale, dark
      mode, legend). Mobile: fits an iPhone width (≥ 8px squares, scrolls by year). Tests on the
      data function.
- [x] **OF10 Meal diary without numbers** DONE 2026-12-10: `src/projects/meal-diary/mealCounts.ts` (pure: days logged of 7/30, entries per logged day, per meal kind, longest gap, "N voci da stimare" = entries of the last 30 days with no kcal) + `MealCountsCard.tsx` ("In numeri", above Trends in the Meal Diary); tests `mealCounts.test.ts`; seen in the dev app with demo data. Not done: meal times and late dinners (entries carry no eating time, only the meal kind; would need a new field), and the line in Life's Food section. Original brief: [sonnet, S] — in the Meal diary (and the Life Food
      section), the counts that need no AI: days logged of the last 7/30, meals per day, meal times
      (first and last, late dinners after 21:30), longest gap, and **"N voci da stimare"** (entries with
      no values: the size of the next `/meal-reconcile`). Reference: `FoodSection.tsx`, `habitMealDiary.ts`.
      No calorie guesses, no lookups (owner rule: values come only from the reconcile).
- [x] **OF11 "Offline da…" indicator** DONE 2026-12-10: `src/lib/offlineSince.ts` (pure label + `trackPendingSince`: the first moment the outboxes went non-empty is kept in localStorage `sync.pendingSince`, cleared once all is sent) + `src/components/OfflineSince.tsx` under `SyncHealth` in Layout (signed in only, engines with sync switched off ignored; tap → the project holding the most pending changes); tests `offlineSince.test.ts`. Original brief: [sonnet, XS] — in the header next to `SyncHealth`: when
      there are outbox rows not sent for more than 24 h, a small "⏳ N modifiche da sincronizzare · da
      X giorni" (tap → Sync health). Remember the last successful flush time per device (localStorage).
      Signed out: hidden. Reference: `src/components/SyncHealth.tsx`. Test: the time/label function.

## Semplificazione (KISS) (owner, 2026-12-16) (moved from ROADMAP.md 2026-12-31)

Why: the owner feels the system, and above all the tests, has grown bloated. Snapshot on 2026-12-16:
2475 unit tests in 245 files plus 54 e2e specs (38k test lines, about a quarter of the real code
without course and food content). The suite runs in 9 s, so speed is not the problem. The cost is
writing, reading and updating them for every feature, which burns agent tokens. The core stays as it
is (Dexie, `cloudSync.ts`, the single list in `engines.ts`). Order: the tests first (KS1, KS2, KS3),
then KS4; KS5 only if still wanted. Rule: no coverage of a real behaviour is lost; what goes is
repetition.

Decisions (owner, 2026-12-16): **medium cut** of the unit tests (the engine duplicates, trivial CRUD
tests and pinned counts go; domain rules are merged into `it.each` tables; target about -30/40% of
the test lines) and **e2e down to 5-8 smoke specs that run in CI** (the rest deleted). The test for
each test: "if I delete it, which bug gets through that no other test catches?" None: delete. A real
one: keep, merged into a case table. A closer look (2026-12-16) at the 271 per-engine sync tests:
~30 repeat `cloudSync`, ~15 are row round-trips, ~20 are trivial CRUD; the rest are real domain rules
(👍/👎 with undo, habit levels, Ripasso, cascades). KS1 is worth ~1-1.5k lines; the bigger weight is
the e2e (6.3k lines) and the domain tests of habits, life, events and money (~1060 tests, 100 files).

- [x] **KS1 Sync tests: one contract test for every engine, drop the duplicates** **DONE 2026-12-16**: `src/lib/engines.contract.test.ts` walks every table of every engine (`CloudSync.tables` now exposes the configs): `columns` exist in `database.types.ts`, two generated rows (values differ, so a dropped or hard-coded field fails; checked by breaking `todos.done` on purpose) go row → local → row unchanged; per-table `OVERRIDES` for validated formats, the four JSON-document tables only get the column check. Removed 33 per-engine tests (signed out/in, 42501, pull, stale realtime, clock behind, plain round-trips, trivial toggles/deletes): `src/lib/*Sync*.test.ts` 5386 → 5012 lines, `db.upgrade.test.ts` 841 → 376 (the 16 "an empty table appears" upgrades went; fresh install = every upgrade path stays, plus v2, v4, v14, v16, v23). Original brief: [opus, M] — the 25
      `src/lib/*Sync*.test.ts` files (245 tests, ~5.4k lines) re-test, engine by engine, what
      `cloudSync.test.ts` already covers: signed out saves + queues, pull is the source of truth, stale
      realtime loses, clock behind, RLS 42501 dead-letter, snake_case rows (at least 47 tests by title).
      Add `src/lib/engines.contract.test.ts` that walks every engine and table in `engines.ts`:
      `fromRow(toRow(x))` round-trips a sample row, `columns` equals the keys of `toRow`, and the remote
      table exists in `database.types.ts`. Then each `*Sync.test.ts` keeps only its domain rules (caps,
      prune, undo, id rules, merges); the ~20 trivial CRUD tests (todo, shop, meal-diary adds/toggles) go.
- [x] **KS2 Tests: lean db.upgrade, e2e down to smoke, merged files, no pinned counts** **DONE 2026-12-16**: two sonnet lanes (habits + life; events + money + learning + scripts/events), then a coverage check against HEAD (`@vitest/coverage-v8`, installed with `--no-save` for the measure only). Their first cut lost 436 covered source lines (validators in screenDays, autoDays, chores, habitMeasure…): restored as compact `it.each` rows and one `describe.each` over the three money link flavours (`money/linkFlavours.test.ts`); `habitSuggestions.test.ts` and the `pastTrackers` test put back as they were. Final: 89 covered lines fewer in 39 files, all label/copy text or the removed aliases. habits -31% test lines (31 → 22 files: `habitLevels.test.ts` and the new `habitLists.test.ts` absorb the small ones), life -34%, events/money/learning/scripts-events -9% (most of it was already real rules). e2e: 52 specs → 8 smoke (offline, otp-login, sync-switch, import-hub, habits-panel, life-timeline, money-balances, learning; 44 tests, ~30 s, desktop + iPhone), run in CI before the deploy (`_site.yml`, `docs/CI.md`). Totals: test lines 38.3k → 29.9k (-22%), unit tests 2475 → 2209 (vitest count, `it.each` rows included), e2e lines 6323 → 865. Original brief: [sonnet, M] —
      `db.upgrade.test.ts`: keep "fresh install = every upgrade path" and the upgrades that move data
      (v2, v4, v14, v16, v23), drop the ~15 "an empty table appears; outbox kept" tests. e2e (not run in
      CI): keep 5–8 smoke specs (offline, OTP login, sync switch, import hub, one path per big project),
      delete the rest, and add the smoke run to the CI workflow before the deploy. Habits (31 files) and Life (34 files): merge test files by topic, use `it.each`
      tables for near-identical cases. Content tests (courses, event subcategories): keep invariants,
      drop count-pinning cases ("has N modules").
- [x] **KS3 Test rule in WORKFLOW.md and the worker briefs** **DONE 2026-12-16**: `WORKFLOW.md` "Tests: what to write", a pointer in `docs/NEW_PROJECT.md` (the contract test's `OVERRIDES`), one rule in both `.claude/agents/` builders. Original brief: [orchestrator, XS] — the engine is tested
      once (`cloudSync.test.ts` + the contract test); domain rules with case tables; UI with a few smoke
      e2e. No test repeats what `cloudSync` does. Add it to `WORKFLOW.md`, `docs/NEW_PROJECT.md` and the
      `.claude/agents/` builders.
- [x] **KS4 Commands: drop the old aliases, shared helper for the `*-link` scripts** **DONE 2026-12-16**: the 17 old names are gone from `package.json`, `scripts/commands.ts` (`ALIASES`) and its test (nothing in ~/life or the skills still called them; `docs/HANDOFF-life.md` and `docs/ARCHITECTURE.md` updated). `scripts/linkCli.ts` (flags, `fail`, `chunksOrFail`, `emitParts`) now runs the five chunked link scripts (soldi, patrimonio, transazioni, screen, auto): -252/+99 lines plus the 106-line helper; same output, checked on the real files. The small single-link scripts (oggi, week, engines, habits-plan, habit-history, sites) were left as they are: a few lines each, nothing left to share. Original brief: [sonnet, S] — the
      18 old names kept by CMD1 in `package.json` go (and the `scripts/commands.test.ts` lines for them);
      the 12 `scripts/*-link.ts` (~2k lines) share one argument parser (`--since`, `--changed`, `--open`,
      `--queue`, default file) and become their own configuration only.
- [x] **KS5 Remove the unused projects; engine tests on a test-only model** **DONE 2026-12-16**
      (server migration: see the last line) [opus, L] — decisions (owner, 2026-12-16): the owner uses
      Life, Habits, Meal diary, Soldi, Learning, Events, Cucina, Siti, Links, Tarocchi, Zine, Strumenti,
      Local Transfer (+ Settings, Sharing). **Removed**: Book ideas, Boardgame ideas, Posti da provare,
      Vie da fare, Todo, Shop List (with the per-area sharing: `shop_area_members`, area invite links,
      `/join/<token>`; its 2 guests lose access, owner OK), Idee regalo, Climbing, Trips. Cloud backup
      first (`npm run backup:cloud` → `~/Backups/dashboard-cloud/2026-12-16`: todos 1, shop 3 areas /
      5 items / 2 area guests, trip_ideas 1, the rest empty). Done: pages, registry, routes, engines,
      icons, demo data, Home badges and the Today card gone; Dexie v46 nulls the 13 local tables;
      Sharing has two systems (project_members, learning_course_grants), the shop-area UI is gone;
      migration `20261216120000_remove_unused_projects.sql` drops the 15 tables and the area
      functions (plain drops, no cascade), rewrites `revoke_project_guest` and `delete_my_cloud_copy`,
      deletes the removed ids from `shareable_projects`, `project_members`, `project_prefs`. Tests: the
      engine runs on a made-up table (`src/test/syncModel.ts`, `test_items`, Dexie v1000 in tests
      only); the other tests that need a real table use Links/Habits. **The model in
      `docs/NEW_PROJECT.md` and `scripts/new-project.mjs` is a made-up project** (`<id>` /
      `<things>`), not a real one (owner: "un progetto modello non esistente"); Links, Siti, Habits are
      named only as real examples to read. The camelCase ↔ snake_case `autoMap` idea is dropped (few
      small engines left). `ListPage` slimmed (owner: "ottimizziamo"): ~1,490 → ~290 lines, kept for the
      generator with done / notes / editable title only; Links' tag chips and editor moved to
      `src/projects/links/LinkTagParts.tsx`, `ListEmptyState` to `src/components/`. Pushed 2026-12-16 (owner OK), db:types regenerated.

## Refactor per progetto (owner, 2026-12-19) (moved from ROADMAP.md 2026-12-31)

Why: a look at structure, dependencies and sizes of every project (not a line-by-line audit) after the November
audit and KISS. Order: smallest first (owner). No visible change in any of them; one at a time, each ends with
`npm run check` + `npm run build` green. Left alone on purpose: Events, Import, Siti, Links, Local Transfer,
Tarocchi, Meal diary, Sharing, Settings, Home, `cloudSync.ts`.

- [x] RF1 **Small copies** **DONE 2026-12-19** (15 copies gone; `cucina/normalize.ts`): one shared `MUTED` class (`src/components/text.ts`) instead of a
      copy per file; Cucina's two `normalize` become one.
- [x] RF2 **Cucina: split `Glossario.tsx`** **DONE 2026-12-19** (`GlossarioEntry`, `GlossarioConfronto`, `glossarioKit.ts`): list, entry and compare pages in their own files.
- [x] RF3 **Habits no longer imports Life** **DONE 2026-12-19** (`lib/lifeEngines.ts`, `lib/appUsage.ts`, `lib/importBase.ts`; lint rule in `.oxlintrc.json`; only 4 Habits tests still read Life's texts): the shared pieces of `life/model` (engines, apps, dates,
      screen days, summary, link base) that ~10 Habits files use move to `src/lib`; only Life -> Habits stays.
- [x] RF4 **Soldi** **DONE 2026-12-19** (codec `money/monthLink.ts`, transport `lib/deflateLink.ts` also for Siti, screen and auto days; `MoneyPeriods*`, `MoneySpendTab`, `MoneyIncomeTab`, `MoneyNeedWantChart`, `MoneyParts`, `moneyStyle`; old and new links byte-identical): `MoneyMonth.tsx` (927 lines) is also the kit of `MoneyYear`, `Money.tsx` is 1011:
      shared pieces in one file, one file per tab; one codec under `moneyLink` / `balancesLink` / `txLink`
      (links already generated must still decode).
- [x] RF5 **`HabitForm`** **DONE 2026-12-19** (`habitChecks.ts` = the table of checks, `HabitForm{Check,Basics,Levels,Cycle,Parts}.tsx`; same HTML and same saved rows as before in a browser diff): one 642-line function; a table of the check kinds (text, defaults, fields)
      and one component per section.
- [x] RF6 **Zine: split `editor.ts`** **DONE 2026-12-22**: 4865 lines, nearly all inside `mountZine`, now `editor.ts`
      (~100 lines) + `state.ts` (the shared variables), `gestures.ts`, `writing.ts`, `elementPanel.ts`, `panel.ts`,
      `exportZine.ts`… The 12 old zine specs pass on old and new code alike (88/88; the two phone writing ones 24/24
      on both, so their earlier failures were not the split). Kept in the repo: one smoke spec, `e2e/zine.spec.ts`.

- [x] T19 **Zine: photos-only mode** (owner, 2026-12-19: "una versione di inserimento solamente foto tipo mydirtyzine")
      **DONE 2026-12-22**. Owner's choices: the format is picked each time, one photo a page for now, in colour.
      Nuova has a "Solo foto" tick: pick the kind, pick the photos, and the zine is laid out in that order, each
      photo to the edges (`photoZine.ts`, pure part `photoLayout.ts`). Mini: 8 photos; booklet: up to 32, pages in
      fours. It is a normal zine afterwards (`photos: true` only adds one switch in Zine settings: all the photos in
      photocopy, or back to colour). Undo steps now share the photos' data (`cloneDoc`). Later, if wanted: 2-4 photos a page.

## Revisione a più voci (owner, 2026-12-27): done items (moved from ROADMAP.md 2026-12-31)

- [x] RV1 **The rounds** [orchestrator + read-only agents] **DONE 2026-12-27** (about 9.8M agent tokens in all):
  1. **DONE 2026-12-27** Base (pilot): sync, auth and permissions, Home, Settings, Sharing, Import, navigation, scripts; future of the dashboard as a whole
  2. **DONE 2026-12-27** Habits (1.33M tokens)
  3. **DONE 2026-12-27** Life (1.38M tokens)
  4. **DONE 2026-12-27** Soldi (1.22M tokens)
  5. **DONE 2026-12-27** Cucina + Meal Diary (1.14M tokens)
  6. **DONE 2026-12-27** Events (1.23M tokens)
  7. **DONE 2026-12-27** Learning, engine and course structure (1.18M tokens)
  8. **DONE 2026-12-27** Zine (0.54M tokens, four agents)
  9. **DONE 2026-12-27** Links, Siti, Tarocchi, Strumenti, Local Transfer (0.50M tokens, four agents)
  10. **DONE 2026-12-27** Synthesis: what comes back in several projects, one order of priority, the map of what still needs AI

  Esercizi: after ES1-ES4, only if wanted.

  Pilot cost: about 1.26M tokens for eight agents (their own counters, lead session excluded).
- [x] RV2 **Data and offline: lose nothing** [opus] [M] **DONE 2026-12-30** (not yet tried on real devices): an emptied cloud
      never empties a device (`cloudSync.ts` `emptyCloud`: over 20 rows would go and the server holds at most one per 20 of them,
      not strictly zero as first agreed, because another device may have pushed an edit since; the engine holds and asks "Tieni" /
      "Accetta", `EmptyCloudChoice.tsx`; Learning exempt); 408, 429 and 5xx but 500 wait, never dead; "Esci" is this device only;
      `npm run backup:restore` + "Restoring the cloud copy" in `docs/OFFLINE.md`, tried on an empty browser with the 2026-12-27
      snapshot (8278 rows, same counts per table); offline courses read from the real cache (`learning-content.json`,
      `offlineCourses.ts`), "Non scaricato" instead of "non trovato"; persistent storage asked at launch when installed.
      Not covered, written in the runbook: deletes seen live by an open app, a cloud restored to an older date.
- [x] RV6 **Habits owner-only** [opus] [S-M] (owner, 2026-12-27) **DONE 2026-12-30**: no guest had it (checked on the cloud right
      before); migration `20261230200000_habits_owner_only.sql` pushed: `is_owner()` on the three tables, no invite link. Habits is
      now among the private data: signed out it leaves the menu (the page still opens), "rimuovi i dati privati" clears it too, and
      turning its sync off can delete the cloud copy.
- [x] RV9 **Habits: daily use and cleanup** [sonnet, opus for the provisional tick] [M]: dead full layout, Board and money habits out
      (owner; **DONE 2026-12-30**, no habit was on money; the DB column `measure_money` stays, unused); Categorie and the plan / history imports stay (owner). Calendar tap shows
      first. 🧗 🏃 can be ticked by hand until Notion's data arrives, which wins (owner: changes HB-AUTO).
      **The rest DONE 2026-12-30** (not yet tried on real devices): `isProvisionalDay` (`habitAutoDays.ts`) is the one rule for the
      hand tick (views, write guard, judging): from the last day the data carries, plain ticks only; `useClearUndo.tsx` = «Annulla»
      after any tap that empties a day; the calendar opens the day, then its choices; an Over up to Pieno is refused
      (`overAmountError`); the form says what is missing (`formMissing`); `stateWord` = one word per state, Over violet and Minimo
      lime everywhere; the Mese draft saves the verdict on the habit (`MonthVerdicts.tsx`, month in the history note; a running
      experiment waits for its end). The guided month close stays an open choice, see RV11.
From round 3, Life (owner, 2026-12-27):

- [x] RV10 **Life: right data, nothing lost** [opus] [M-L]: a quick week never replaces an imported plan (first of all); the import
      queue keeps every `/oggi` day; engine shares from the week's own history row; measured screen time shown, not copied into
      answers; one Oggi percentage (the 3 focus lines); exports never silently partial; "dati al …" on Mac-fed numbers.
      **First three points DONE 2026-12-30** (not yet tried on real devices): quick weeks carry a negative `importedAt` and every week
      goes out through `lifeSync.weekDelivery.ts` (read, merge, write only if unchanged); the queue keeps one `/oggi` part per day;
      engine shares only from the week's own history row. A week made by hand in the editor follows the same rule as a quick one
      (owner, 2026-12-30).
      **The rest DONE 2026-12-30** (not yet tried on real devices): a failed or unchecked import can be done again from the same page,
      `npm run sync:open -- --again` reopens the last batch (the page can't tell the Mac what was imported); `weekScreen`
      (`week/screenTime.ts`) decides measured or typed: measured from 5 whole days on, or when nothing was typed, never copied into
      the answers; a partial day never replaces a whole one; `isFocusLine` = the one Oggi rule; open notes of every week in the
      export; `useWeekExport` prepares the whole week export and the buttons wait for it (the month's too); study counts without course
      content, unknown progress is said; "dati al …" on screen, engines and the sessions / chats habits; Anno in pixel: rest day apart.
- [x] RV11 **Life: open and close week and month on the phone** [opus] [L]: next week from Saturday, copied from the latest plan
      with unfinished focus to carry; **guided month close** (owner: verdict per habit, engine scores, note; then a year view by
      months; replaces the smaller version in RV9); ticks made in Things come back to Oggi, after the "Ieri" section (**DONE 2026-12-30**: only
      yesterday's open focus lines, closed row in Oggi, nothing older; import kind `ticks` DONE 2026-12-30: `npm run sync:ticks`). Chores go (owner; closes the question in RV4). **Stay** (owner): tasks to Things, check-ins, iceberg. Mini habit
      on trial until the end of January 2027.
      **Who owns what** (owner, 2026-12-30): dashboard = ⭐, ticks, Sunday answers, the month's numbers and verdicts; `~/life` =
      Vision, feedback, decisions, people, long plans; Things = anything with a date or an action.
      **All but the month DONE 2026-12-30** (not yet tried on real devices): `NextWeekCard` on Saturday and Sunday; a new week copies
      rules, questions and mini habit of the latest plan that has any (`templateBefore`), `CarryFocus` offers the unfinished focus;
      last week's focus is tickable on Monday and Tuesday; typed answers and notes save while typing (`useAutosave.ts`; the screen
      time boxes only on leaving); notes without a plan; a refused Oggi line says why; chores out (stored rows stay, ignored).
      **Tab "Ieri"** (owner, 2026-12-30, replaces the closed row in Oggi): yesterday's focus, habits (`HabitsYesterday.tsx`), mini
      habit and meals; the number on the tab = focus lines still open.
      **Closed 2026-12-30** (owner). Not built: the guided month close and the year by months. `/month` already gives verdicts,
      engine scores and note; the owner decides at the closing of December (2027-01-01) if the app needs its own, after RV8.
      The mini habit choice is a Things to-do for 2027-01-31.

- [x] RV14 **Cucina and Meal Diary: right data** [opus] [M]: editing a meal writes only the touched fields and clears an old estimate
      when the text changes; meal and day editable; fractions in `gramsInLine` (these three **before RV5**: DONE 2026-12-27). `stem` reads "pesce" as
      "pesche". Averages leave out today and days with blank entries, in Life too (this and `stem`: DONE 2026-12-27). `spesaMatch.ts`: "Pane" is not "Pane grattugiato",
      near-equal names ask (these two DONE 2026-12-27), a tick is not lost. One Cucina sync engine instead of three (carry over the three `seedKey` flags).
      **DONE 2026-12-30**: `cucinaSync.ts` is the one engine (old flags carried over by `engineFlags.ts`), its ☁️ is on every Cucina
      section; `cucina_pantry.state_at` keeps a tick in Things when only the expiry changed after it. Not covered: a food renamed
      by `/pantry-reconcile` while its to-do is open can still be added twice.
      Open (owner: "later"): does a to-do cancelled in Things leave "Da comprare" too? Until then it stays.
- [x] RV15 **Cucina and Meal Diary: daily use** [sonnet] [M-L]: pantry states and "Da comprare" from the search, list rows that open,
      undo; a recipe laid out for cooking (ingredients and steps first, larger, screen on); back keeps search and filters; Oggi / Ieri;
      missing ingredients to "Da comprare"; share a recipe as text; portions − / + last (owner: yes). **No pantry question after a
      meal** (owner). Food pages, recipes and pantry stay as they are; no new sharing.
      **DONE 2026-12-30** (not yet tried on real devices): one field in the Dispensa finds and adds, with the states or "Da comprare" on
      each result (Return acts only on an exact or single match); undo on every tap that moves a thing; recipe page with ingredients
      and steps first, `useWakeLock.ts`, portions and shared text in `portions.ts` (steps are never rescaled, notes and votes never
      shared), "Ti manca" (`missingFor` in `withFoods.ts`); search and filters in the URL and "←" as a real Back (`listState.ts`);
      a changed form asks before closing (not on the browser's own Back); diary: Oggi / Ieri / Altro giorno, back to Oggi after 10
      minutes away; a selected chip has a ✓.
From round 6, Events (owner, 2026-12-27; counts from the local file of 2026-11-27, check them again on the live one):

- [x] RV16 **Events: right data** [opus] [M] **DONE 2026-12-30** (not yet tried on real devices; `markState.ts`, `planned.ts`;
      `bolzano` over the 5 MB cap fixed with 50 events per page, `verona` in 7-day chunks, one line on the page for a
      source failing for over 7 days (`stuckSources.ts`); `arteven` works again, so it stays; left, small: cancelled events still in "Ci sei stato", .ics of timed events over 24 h): "Ci vado" reaches the week export and Oggi (`life/model/events.ts`, `WeekBody.tsx`: first
      of all); a mark whose id is gone matches a future event by title and city; pruning on live dates; folded series keep their real
      `dates`; cancelled and vanished events are told; midnight is all-day; week counts on whole groups; a truncated download is
      "offline"; crawler: source drop warning, stop after repeated timeouts. Far theatre sources: **not repaired, switched off when
      they break** (owner). The `social-girl` tag becomes "Conoscere gente", id included (owner). The health job stays a warning.
- [x] RV17 **Events: daily use** [sonnet; opus for the weekly events and the merged button] [M-L] **DONE 2026-12-31** (not yet tried on real devices): what has not started comes first
      today; marks are never filtered out; settled interests never fold, `ring` and `city` are not learned, a plain hide teaches
      nothing; **👍 and ★ become one button** that saves and teaches (owner); **weekly own events from "＋"** (owner; migration on
      `custom_events`); search ignores zone and category; a short "Settimana" view; the file is fetched only when changed. Sharing:
      the public page and sending text are enough. Using Events needs no AI.
      Done: one ★ (`toggleSaved` in `eventInterestSync.ts`): an event is saved when a `saved` mark OR a +1 signal says so
      (`isSaved`, `markState.ts`), old rows are never rewritten; a weekly own event is one row with `repeat_every`
      (`20261231130000_custom_events_weekly.sql`, pushed; `weeklyRun` in `custom.ts`); the file is asked with its ETag from any page
      (`refresh.ts`), ended events stay 14 days on the device (`recent.ts`).

- [x] RV19 **Learning: daily use and cleanup** [sonnet; opus for "Letta ✓"] [M] **DONE 2026-12-31** (not yet tried on real devices): the tab in the URL, resume at the last heading, **"Letta ✓"**
      (owner: yes; it does not change the percentages), tables that scroll, shuffled answers in the two courses without `q()`, empty
      vault boxes out, council drafts and `extract-bil.mjs` out.
      Done: the tab in `?tab=`, the heading reached in `lessonPlace.ts` (this device only), "Letta ✓" = a `learning_practice` row with
      the reserved item `_letta` (no migration; not in the percentages nor in Life's week), `shuffleQuiz()` in `kit.ts`, `listState.ts`
      now in `src/lib`, the Vocabolario re-key removed (no old rows left in the cloud). The council reports named above in L19-L22 and
      not in `docs/learning-drafts/council/` any more are in the git history (before 2026-12-31). Left [sonnet, S per course]: `lang`
      on the Spanish, French and German words inside the lessons.
From round 8, Zine (owner, 2026-12-27):

- [x] RV20 **Zine: the work is not lost** [opus for saving, sonnet for the rest] [M]: `flushSave` only when there are edits, after
      `stopWriting()`, never before a successful load; `store.set` resolves on `oncomplete`, a failed save is shown; `.json` through
      the share sheet, a question before "Apri .json" replaces; one line: only on this device, not in the backup. A photo added to a
      photo zine is full page and in colour; a zine-wide "foto intere" switch, **full page stays the default** (owner). **One zine
      in the app, no shelf** (owner). Then the paper test, and no new features.
      **All points DONE 2026-12-30**, the paper test skipped (owner) (saving in `saving.ts`, a real iPhone lock still to be tried;
      `.json` through the share sheet, a question before it replaces, photos full page and in colour, "foto intere", lighter
      photocopies, thumbnails from the keyboard). Left: several photos added at once land on one page.

From round 9, the small projects (owner, 2026-12-27):

- [x] RV21 **Links, Siti, Tarocchi, Local Transfer: small fixes** [sonnet; opus for the Links migration and the transfer queue] [M]:
      the Siti notes placeholder no longer suggests passwords; a failed upload does not block the queue, the cloud list refreshes on
      return, the page says where files go (cloud copies stay until deleted); Tarocchi "per un'altra persona, non salvare" (owner);
      `updateLink` and the others patch the stored row. **Links is hidden** by the owner in Settings and gets nothing new (the "Reading
      / watch list → Links" idea is dropped). Strumenti stays. Invite nobody to Links or Local Transfer: a member sees everything.
      **Code DONE 2026-12-30** (a file marked "nel cloud" that another device deleted now says so; "Elimina" asks first when the cloud
      copy goes too). Left: the owner hides Links in Settings. Not done: the Links migration (`^https?://` check on the server, as in
      `sites`), only useful if someone is ever invited.

## Ideas / later: done items (moved from ROADMAP.md 2026-12-31)

- [x] **UP1 Habits: a weekly habit with daily uses at the Minimo** **DONE 2026-12-22** (owner's Upgrade
      list, 2026-12-21: "cosa succede se un'abitudine weekly ha degli utilizzi giornalieri al minimo?").
      Owner's case (2026-12-22): "Camminare x volte a settimana a 10000 passi, minimo y volte; 5000 passi un
      giorno = il minimo del giorno, e conta di meno nella settimana". Decided: the daily quantity is optional
      for a weekly habit; a 🌱 day counts HALF in the week, in every weekly kind (multi-tap weekly too).
      Built: new kind `'qty-week'` (`habitLevels.ts`: target < 7, perDay 1, a Pieno quantity), stored as
      minimo { value, unit, weekDays } + pieno { value, unit } (no migration; `cleanLevelTarget` and the plan
      import keep `weekDays` on a quantity); `weekDayWeight` / `daysCountText` ("2,5/3"); `weekStat` (`half`),
      recap rows and `judgeDays` weight 🌱 days 0.5; the form shows an optional "Pieno" quantity on a weekly
      habit, typing it adds the day's Minimo. Daily habits unchanged (a 🌱 still holds the day). Note: a week
      with one lone 🌱 day (0.5) no longer reaches a Minimo of 1 day.
- [x] **UP3 Habits: complete history** **DONE 2026-12-23** (Things "Hiatory log per le abitudine completo"). Owner:
      each habit has a collapsible section with every change made to the habit itself, never its check-offs. "🕘 Storico"
      on the habit page (`HabitHistory.tsx`, `habitLog` in `habitVersions.ts`): always there, day + time, long texts
      whole; a habit older than the history starts from its creation and says since when changes are kept. Every save is
      its own `habit_versions` row (the same-day merge of HB-AUTO B2 hid a change undone the same day); the day is
      judged by its last row. No migration. e2e `habit-history.spec.ts`. Then (owner, same day) `/habits/storico`
      (`HabitsHistory.tsx`, `habitsLog`): every habit's changes by day, one row per save, each linking to its habit.
- [x] **⌨️ CMD1 Commands review: a clearer, more granular set** **DONE 2026-12-14** [opus
      analysis, then sonnet] (owner, 2026-12-14: "guardare meglio i comandi e
      avere comandi più granulari"). Today there are ~35 npm scripts (14
      `life:*-link` alone) plus 7 slash commands in `.claude/commands/`, and
      the big ones bundle many steps: `npm run sync` (pull, soldi, engines,
      sites, things, check; only `--skip` to leave steps out) and
      `life:auto-refresh` (screen time, Notion sessions, chats → queue → open).
      Goal: (1) analysis first, no code: a table of every command → what it
      does, its steps, which ones the owner actually runs, overlaps (e.g. the
      `*-link` scripts vs the `sync` steps vs what `/oggi` and `/settimana`
      call); (2) a proposal: one command per step (e.g. `sync:soldi`,
      `sync:things`, `auto:screen`), `--only <step>` next to `--skip`, the
      bundles kept as thin wrappers, consistent names and a `npm run help`
      listing; (3) decide with the owner before renaming or removing
      anything (slash commands and memories reference the current names).
      Acceptance: every step runnable alone, the bundles unchanged in
      behaviour, docs (`docs/ARCHITECTURE.md`, `docs/OFFLINE.md`, slash
      commands) updated to the new names.
      Analysis written 2026-12-14 in `docs/COMMANDS_REVIEW.md` (inventory,
      7 problems, proposal A–D). Owner decided 2026-12-14: all four as
      proposed. Built the same day: `sync` gains the `screen` + `auto` steps
      and `--only`; one npm name per step (`sync:pull` … `sync:check`,
      `sync:habits` = screen + auto, which replaces `life:auto-refresh`,
      file removed). Then (owner: "nomi semplici da ricordare") everything
      that moves data is `sync:*`: link makers `sync:<kind>:link` (`soldi`,
      `patrimonio`, `transazioni`, `screen`, `auto`, `oggi`, `week`,
      `habits-plan`, `habit-history`, `engines`, `sites`, `events-seed`),
      `sync:open` (was `import:open`), `sync:close` (was `things:close`),
      `sync:budgets`, `sync:week:things` / `sync:week:status`. The old names
      stay as aliases with the same command (remove them after a while: only
      `~/life` comments and memories still name them; greenbooks-sync.sh
      already uses the new ones); `npm run help` from `scripts/commands.ts`,
      kept in step with package.json by `commands.test.ts`; `/settimana`
      uses npm names instead of `npx tsx`; `/oggi` step 0c is `sync --only
      soldi,screen,auto --no-open`, so its one import page also carries the
      automatic habits. Script files kept their names. Then (owner, same day, with a diagram of the commands):
      `npm run help` shows only the owner's commands (Da ricordare / Ogni
      tanto), `-- --tutti` everything; the ~/life launcher has a Dashboard
      group (Sync tutto, Abitudini, Soldi, Apri import, Chiudi in Things as
      a --dry-run preview: the launcher never writes to Things). Follow-up:
      drop the aliases (small, [sonnet]).
- [x] **🤝 Sharing review: what can be shared, and better ways to do it** [opus]
      (noted 2026-10-27). Today sharing is two systems (`project_members` per
      project on `/sharing`, `shop_area_members` per shop area) plus the
      owner-only tables. Gaps seen: `/events` is public but your own marks, 👍/👎,
      interest profile and custom events are owner-only (`is_owner()`), with no
      way to hand someone a read-only list or give a guest their own marks.
      Goal: an analysis first, no code: (1) a table of every project and table
      → private / owner-only / per-project members / public; (2) which should
      be shareable and how (read-only link, per-user rows like `project_prefs`,
      per-project invite); (3) a proposal in the order of value per effort.
      Decide with the owner before building anything.
      Analysis written 2026-10-29 in `docs/SHARING_REVIEW.md`. **Closed
      2026-12-30** (owner): replaced by SH1 / SH2; no read-only link to the
      "going" events.
- [x] **🎁 Gift ideas** [sonnet] **DONE 2026-11-30** as `/gift-ideas` "Idee regalo" (ListPage config, owner-only sync, persona = people, occasione = tags, comprato = new ListPage `flag`, regalato = done, notes; migration `20261130120000_gift_ideas` PUSHED, types regenerated, Dexie v34; e2e gift-ideas). Follow-ups DONE 2026-11-30: people manager (rename/delete with Undo, `people.manager` in ListPage), Italian `labels`, offline e2e route. — per-person gift jottings year-round, mark
      bought/given. Deliberately NOT shared (the giftee must never see it):
      local-only or owner-only sync. Simplest possible table. Effort S.
      *Top pick of this batch.*
- [x] **🗺️ Places wishlist** [sonnet] **DONE 2026-11-30** as `/places` "Posti da provare" (ListPage, shareable via project_members, tags, notes, visitato, 🎲 Scegli tu; migration `20261130140000_places` PUSHED, Dexie v35) — restaurants/trips/spots to try, with
      visited flag and a "pick one at random" date-night button;
      `todos`-shaped, couple-shareable. Pairs with the reading list idea.
      Effort S.
- [x] **🎯 Climbing wishlist** [sonnet] **DONE 2026-11-30** as `/climb-wishlist` "Vie da fare" (ListPage, owner-only, place + grade as tags, chiusa; migration `20261130150000_climb_wishlist` PUSHED, Dexie v36; no link to `climbs` yet) — "want to climb" list that links to a
      `climbs` entry when sent. Effort S–M.
- [x] DROPPED 2026-12-27 (RV21: Links is hidden) **📚 Reading / watch list → Links** [sonnet, S]: a "pick at random" button and entries
      without a URL (a `kind` tag), instead of a new project.
- [x] **🔍 On-device data view in Settings** [sonnet] — DONE 2026-10-09 (`DataView.tsx`: rows per table, outbox per table, rejected entries read-only, per-engine Retry all / Discard all; per-entry actions would need an engine API, so the per-entry part of the dead-letter item stays open). Original: — *to evaluate
      (2026-09-30)*. Owner asked how to see what's in the db; on Mac the
      Supabase Table Editor and Chrome DevTools (IndexedDB → `dashboard`)
      already cover it, so a generic row browser is NOT worth building. What
      might be: on the phone, where DevTools is awkward, a Settings section
      with the local row count per table, the pending outbox per project and
      the dead-lettered entries. Overlaps the parked "Dead-letter outbox
      entries have no recovery path" item (Engineering quality): do them
      together, with per-entry Retry/Discard. Decide after the per-project
      invite work lands. Effort S.
- [x] Export/import all local data as a backup file [sonnet] — Settings → Backup (`src/lib/backup.ts`); merges on import, skips the outbox. Done 2026-10-09.
- [x] Global sync-health strip [opus] — `SyncHealth` in Layout watches every engine (`src/lib/syncHealth.ts`; new engines go in `watchedEngines`); engine status gained `retrying` and `pullFailed`. Done 2026-10-09.
- [x] Playwright e2e of the offline, signed-out path [sonnet] — `npm run e2e` (not in `npm run check` or CI). Done 2026-10-09.

## The roadmap's old intro (moved from ROADMAP.md 2026-12-31)

### What this is

A personal dashboard (PWA) published on GitHub Pages, entry point for
subprojects. Local-first: all data lives in IndexedDB on each device and works
offline; cloud sync (Supabase) will make it cross-device.

Access model: **email whitelist** — the owner plus
guest emails invitable per project (e.g. share shop-list with one guest).
GitHub Pages itself is public but holds no data; auth protects the synced data.

### Workflow — model delegation

Full playbook (briefs, parallelism rules, human guidelines): **`WORKFLOW.md`**.
Agent-facing hard rules: **`CLAUDE.md`**. Short version — work is orchestrated
by a top-tier model that reads this roadmap, thinks, and delegates
implementation to cheaper workers defined in `.claude/agents/`:

- **`opus-builder`** takes tasks tagged **[opus]**: sync logic, Supabase
  migrations/RLS, auth, cross-project refactors, anything with tricky state.
- **`sonnet-builder`** takes tasks tagged **[sonnet]**: well-specified work
  with an existing pattern to copy (new CRUD page, replicating a sync
  integration, UI, docs). Its brief must name the reference implementation.

Rules for writing tasks here: every unchecked task carries a model tag; a task
must be self-contained (goal, files to touch, pattern to copy, acceptance
criteria live in or next to the checkbox). The orchestrator reviews worker
output, runs `npm run build`, and owns commits and anything touching the hosted
Supabase project (`db push` / `config push` are never done by workers).
