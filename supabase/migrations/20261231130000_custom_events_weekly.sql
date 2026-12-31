-- events: a hand-added event can repeat every week (RV17).
--
-- One nullable column, nothing else changes. null = one event, as before.
-- 'weekly' = every 7 days from the day of start_at to the day of end_at, both
-- included; the time of day of end_at is when EACH date ends (equal to the one
-- of start_at = no end time given; earlier = it ends after midnight, and then
-- end_at is on the day after the last date). Reader: weeklyRun() in
-- src/projects/events/custom.ts.
--
-- end_at is the end of the whole run on purpose: an app that does not know
-- this column yet shows one event that lasts until then, and its clean-up
-- (two weeks after end_at) can never delete a run that is still going. It also
-- never sends the column, so its edits leave the value alone.
--
-- Access is unchanged: the policies of 20261001120000_custom_events.sql
-- (is_owner()) cover every column.

alter table public.custom_events
  add column repeat_every text
    check (repeat_every is null or repeat_every = 'weekly');
