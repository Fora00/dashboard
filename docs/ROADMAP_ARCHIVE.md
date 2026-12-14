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

