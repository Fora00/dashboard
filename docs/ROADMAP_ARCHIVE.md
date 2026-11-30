# Dashboard — Roadmap archive

> Sections of `ROADMAP.md` with **no open tasks**, moved here on 2026-10-05 so
> the live roadmap stays short. Nothing was rewritten. History and rationale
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
  - [x] Sign-in emails via **Gmail SMTP** (franzmito@gmail.com, app password —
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

Owner's capture list in Things (id `8XD9VzRW5mZaKzQGpCdzXe`). Things is the inbox; once a to-do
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
