# Offline runbook (OF5)

How to keep logging with no internet, move data between devices without it, and catch up once
back online. No personal content here: the Mac side lives in `~/life` (its `_sync/offline/ROADMAP.md`).

## What works offline

| Piece | Offline | Notes |
|---|---|---|
| The app on each device | ✅ | Local-first: every page reads and writes Dexie. Changes wait in the outbox. |
| Sync between devices | ❌ | Each device only sees its own changes until both are online (or a backup is merged, below). |
| Claude Code (`/oggi`, `/settimana`, `/month`, `/quarter`, `/year`, `/meal-reconcile`) | ❌ | Needs the internet. Run them when back online, oldest first. |
| Things | ✅ local / ❌ between devices | Things Cloud syncs when online. |
| Calendar, GreenBooks, Notion data on the Mac | stale | Shown as last fetched. `~/life/_sync/pull.sh` skips the network sources by itself. |
| Events, Soldi pages | stale | Last data fetched; not broken. |
| Learning | ✅ if downloaded | Learning → "Scarica per offline" on each device **before** going offline (E4a). |
| Mac launcher (`~/life`) | ✅ | Page 📊 Dati: the numbers of a week/month/quarter/year from local files. |

## Rules while offline

1. **One logging device**: the iPhone. Habits, meal diary, Sunday check-in, Oggi all go there.
2. **Oggi by hand**: add the day's lines in the app (Oggi → add line) and set `🎯` in Things on the phone.
3. **Exports by AirDrop**: Life → week export → **💾 Salva come file** → AirDrop to the Mac
   (same for the month export). On the Mac the files land in `~/Downloads` and are filed into
   `~/life/_sync/inbox/offline/` automatically (or with the launcher button "📥 Dati dashboard").
   Keep the file name the app gives (`YYYY-Www_dd-mm_export.md`, `YYYY-MM_month-export.md`).
4. **Backups** (optional, for the Mac's history): Settings → Backup → **Send backup…** → AirDrop.
   Filed raw into `~/life/_sync/dashboard/backup/` (private, never uploaded).
5. **Moving data to another device** without the internet: Send backup… on one, **Import backup**
   on the other (merge by id, newer `updatedAt` wins; merged rows enter the outbox and sync later).

## Back online, in this order

1. Open the **phone** app first: its outbox flushes.
2. Open the **Mac** app: it pulls those rows. Check Sync health is clean (no duplicates).
3. Open Things on both devices.
4. `~/life/_sync/pull.sh` (Readwise, Reader, Notion, Calendar, GreenBooks).
5. `/meal-reconcile N` for the days missed, then `/pantry-reconcile N`.
6. The commands oldest first: `/settimana` once per missed week (it reads the exports in
   `~/life/_sync/inbox/offline/` when the clipboard is empty), then `/oggi` (it can backfill past
   days with one link per day; see `.claude/commands/oggi.md`), `/month` if a month closed.

Shortcut: a phone hotspot for 10 minutes covers steps 1–4.

## Airplane-mode pass (owner, before relying on it)

- [ ] iPhone in airplane mode for a day: a habit, an Oggi line, a meal entry, the Sunday check-in.
- [ ] Week export → 💾 Salva come file → AirDrop to the Mac with Wi-Fi off; it shows up in the
      launcher Home as "export offline da leggere".
- [ ] Mac Chrome opens `#/import` from the service-worker cache with Wi-Fi off.
- [ ] Back online: the phone's outbox flushes, the Mac pulls the day, nothing duplicated.
- [ ] Learning downloaded for offline on iPhone and iPad.
