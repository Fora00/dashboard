import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { pruneCustomEvents, sync as customSync } from '../../lib/customEventsSync'
import { pruneEventMarks } from '../../lib/eventMarksSync'
import { adoptMovedMarks } from '../../lib/eventInterestSync'
import { useListHotkeys } from '../../lib/useListHotkeys'
import { PageHeader } from '../../components/PageHeader'
import { Button } from '../../components/Button'
import { MoreMenu } from '../../components/MoreMenu'
import { Snackbar } from '../../components/Snackbar'
import { SkeletonList } from '../../components/Skeleton'
import { FilterSheet } from './FilterSheet'
import { FilterPanel, type FilterPanelProps } from './FilterPanel'
import { EventDetail } from './EventDetail'
import { visibleOrder } from './selection'
import { EventsWideLayout } from './EventsWideLayout'
import { useWide } from './useWide'
import { CustomEventSheet } from './CustomEventSheet'
import { isManual, mergeEvents } from './custom'
import { SelectionBar, WeekSections } from './EventsList'
import { DAY_CAP, WEEK_DAY_CAP } from './dayCap'
import { PlusIcon, XIcon } from './icons'
import { useEventFilters } from './useEventFilters'
import { calledOff, markByEvent, resolveMarks, savedOnPage } from './markState'
import type { EventItem } from './types'
import { INTEREST_FEEDBACK, type InterestValue } from './interest'
import { groupByWeek, isKidsEvent, isNew, relativeTime, type DayGroup } from './model'
import { recordVisit } from './visit'
import { useEventsFile } from './useEventsFile'
import { useEventActions } from './useEventActions'
import { isScreening } from './screenings'
import { canOrderForYou, explain, isLowScore, makeScorer } from './interestScore'
import { interestModelFrom, useInterestRows } from './useInterestModel'
import { useForYouSetting } from './forYou'
import { useActiveEvent, useMultiSelect } from './useEventSelection'
import { useCustomEditor } from './useCustomEditor'
import { EventsControls } from './EventsControls'
import { EventsListEmpty, EventsNoFile, EventsNotices } from './EventsNotices'

/** Never in this list: children's events (but the owner's own) and the film programme. */
const listed = (e: EventItem) => (isManual(e) || !isKidsEvent(e)) && !isScreening(e)

export function Events() {
  const { cache, fetchState, now } = useEventsFile()
  const prefs = useLiveQuery(() => db.eventPrefs.get('prefs'), [], null)
  // The owner's ★ / 👎 signals (they feed "Ordina per te", interestScore.ts), marks,
  // hand-added events and the learned profile, as the interest model reads
  // them. Never pruned with the events: the snapshot outlives events.json.
  const rows = useInterestRows()
  const marksRaw = rows?.marks
  const customRows = rows?.custom
  const interest = useMemo(
    () => new Map<string, InterestValue>((rows?.signals ?? []).map((r) => [r.id, r.value])),
    [rows?.signals],
  )

  const file = cache?.file
  // Hand-added events disappear two weeks after their last day; saved/hidden
  // marks once a newer file confirms the event is over (locally and on the
  // server); going marks stay as the history. Again when a new file arrives.
  const generatedAt = file?.generatedAt
  useEffect(() => {
    void pruneCustomEvents().catch(() => {})
    void adoptMovedMarks()
      .then(() => pruneEventMarks())
      .catch(() => {})
  }, [generatedAt])

  // Hand-added events are merged in (custom.ts); they work with no file.
  const everything = useMemo(() => mergeEvents(file?.events ?? [], customRows ?? [], () => false), [file, customRows])
  // Marks next to the whole file, before any rule drops an event from the page.
  const marked = useMemo(
    () => resolveMarks(marksRaw ?? [], everything, file ?? null, now, rows?.signals),
    [marksRaw, everything, file, now, rows?.signals],
  )
  const markMap = useMemo(() => markByEvent(marked), [marked])
  const offCount = useMemo(() => calledOff(marked, now).length, [marked, now])

  const actions = useEventActions(markMap, everything, now)
  const { triggerUndo, pendingUndo, confirmUndo, onToggleGoing, onToggleHide } = actions
  const { editor, onEdit, openAdd, closeEditor, onDeleteCustom } = useCustomEditor(triggerUndo)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [showSources, setShowSources] = useState(false)
  // Baseline for "New" (visit.ts): read once on mount, before this visit is
  // recorded, so it stays the same for the whole visit (and reloads within it).
  // The toggle is never persisted with the filters: it would go stale.
  const [since] = useState(() => recordVisit(Date.now()))
  const [onlyNew, setOnlyNew] = useState(false)

  // Children's/family events are never shown (owner's choice), except the
  // hand-added ones; saved ones still appear under Saved. The film programme is
  // on its own page (Cinema): the list keeps the rest. A cancelled event is
  // only shown to who marked it.
  const events = useMemo(
    () => everything.filter((e) => listed(e) && (!e.cancelled || markMap.has(e.id))),
    [everything, markMap],
  )
  const past = useMemo(() => (cache?.past ?? []).filter(listed), [cache?.past])
  const newCount = useMemo(() => events.filter((e) => isNew(e, since)).length, [events, since])
  // "New" only narrows the list; a stale toggle with nothing new is ignored.
  const newOnly = onlyNew && newCount > 0
  const only = useMemo(() => (newOnly ? (e: EventItem) => isNew(e, since) : null), [newOnly, since])
  const hasCustom = (customRows?.length ?? 0) > 0
  const cityNames = useMemo(() => [...new Set(events.map((e) => e.city))].sort((a, b) => a.localeCompare(b)), [events])

  // "Ordina per te" (interestScore.ts): per device, default on (forYou.ts), and only
  // effective with enough signals. The model behind the ORDER is built once
  // per refresh (`now`) and when the switch flips, not on every change, so
  // cards never jump under the finger; the gate and the counts stay live.
  const [forYouSetting, setForYou] = useForYouSetting()
  const interestReady = rows !== undefined
  const liveModel = useMemo(() => (rows ? interestModelFrom(rows, now) : null), [rows, now])
  const forYouAvailable = liveModel !== null && canOrderForYou(liveModel.nSignals)
  const forYou = forYouSetting && forYouAvailable
  // A ★ / 👎 is the exception (EV3): the owner asked for a new ranking, so
  // it is rebuilt shortly after the tap (INTEREST_FEEDBACK.rerankMs), while
  // the card still shows its "Ranking aggiornato" mark, and the card moves.
  const [rankTick, setRankTick] = useState(0)
  const rerankTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (rerankTimer.current !== null) clearTimeout(rerankTimer.current)
    },
    [],
  )
  const { onToggleSave: save, onDislike: dislike } = actions
  const rerank = useCallback(() => {
    if (rerankTimer.current !== null) clearTimeout(rerankTimer.current)
    rerankTimer.current = setTimeout(() => setRankTick((n) => n + 1), INTEREST_FEEDBACK.rerankMs)
  }, [])
  const onToggleSave = useCallback(
    (e: EventItem) => {
      save(e)
      rerank()
    },
    [save, rerank],
  )
  const onDislike = useCallback(
    (e: EventItem) => {
      dislike(e)
      rerank()
    },
    [dislike, rerank],
  )
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- frozen on purpose (see above): rebuilt per refresh, switch flip, first load or a ★ / 👎
  const orderModel = useMemo(() => (forYou ? liveModel : null), [forYou, now, interestReady, rankTick])
  const scorer = useMemo(() => (orderModel ? makeScorer(orderModel) : null), [orderModel])
  const scoreOf = useMemo(() => (scorer ? (e: EventItem) => scorer(e).score : null), [scorer])
  const explainFor = useMemo(() => (scorer ? (e: EventItem) => explain(scorer(e).reasons) : undefined), [scorer])
  // Low scorers fold under their day's "Altri N" (EV1); an event the owner starred never folds.
  const lowFor = useMemo(
    () => (scorer ? (e: EventItem) => interest.get(e.id) !== 1 && isLowScore(e, scorer(e).score) : undefined),
    [scorer, interest],
  )

  const { filters, toggles, counts, groups, marks } = useEventFilters(events, marked, prefs, {
    now,
    persist: Boolean(file),
    past,
    only,
    scoreOf,
  })
  const { view, nq, dateChip, showHidden, maxMin, selectedFormats, selectedSubs, activeCats, activeZones } = filters
  const { zonesTouched, favourites, filterCount } = filters
  const { all: allGroups, visibleGroups, total, limit, repeats } = groups

  // An event just added by hand sits on top of whatever the list shows, until the list is changed.
  const listKey = `${view}|${nq}|${dateChip ?? ''}`
  const [justSaved, setJustSaved] = useState<{ id: string; listKey: string } | null>(null)
  const fresh = justSaved?.listKey === listKey ? events.find((e) => e.id === justSaved.id) : undefined
  const weeks = useMemo(() => {
    if (!fresh) return groupByWeek(visibleGroups, now, allGroups)
    const rest = (gs: DayGroup[]) =>
      gs.flatMap((g) => {
        const left = g.events.filter((e) => e.id !== fresh.id)
        return left.length > 0 ? [{ ...g, events: left }] : []
      })
    const top: DayGroup = { key: 'just-saved', label: 'Appena salvato', events: [fresh] }
    return groupByWeek([top, ...rest(visibleGroups)], now, [top, ...rest(allGroups)])
  }, [visibleGroups, now, allGroups, fresh])
  // Weeks the user folded away (all open by default).
  const [collapsedWeeks, setCollapsedWeeks] = useState<ReadonlySet<string>>(new Set())
  const toggleWeek = (k: string) =>
    setCollapsedWeeks((prev) => {
      const next = new Set(prev)
      if (!next.delete(k)) next.add(k)
      return next
    })

  const wide = useWide()
  const order = useMemo(() => visibleOrder(weeks, collapsedWeeks), [weeks, collapsedWeeks])
  const { selecting, setSelecting, selectedIds, setSelectedIds, onSelect, exitSelect } = useMultiSelect(order)
  const known = useMemo(() => [...events, ...past], [events, past])
  const { activeId, setActiveId, activeEvent, onActivate, onListKeyDown, listRef } = useActiveEvent(
    order,
    known,
    marked,
    selecting,
  )

  const searchRef = useRef<HTMLInputElement>(null)
  // '/' focuses the search field, 'n' opens the add-event sheet.
  useListHotkeys({
    onSearch: () => searchRef.current?.focus(),
    onNew: openAdd,
  })

  const hideSelected = () => {
    const picked = visibleGroups.flatMap((g) => g.events).filter((e) => selectedIds.has(e.id))
    // An event can sit in two groups: hide each once.
    const unique = [...new Map(picked.map((e) => [e.id, e])).values()]
    exitSelect()
    actions.onHideMany(unique)
  }
  const selectAllVisible = () => setSelectedIds(new Set(visibleGroups.flatMap((g) => g.events).map((e) => e.id)))

  const failedSources = file?.sources.filter((x) => !x.ok).length ?? 0
  const header = (
    <PageHeader
      sync={hasCustom ? customSync : undefined}
      emoji="📍"
      title="Events"
      subtitle={
        file
          ? `${events.length} eventi · aggiornati ${relativeTime(file.generatedAt, now)}`
          : 'Eventi pubblici tra Trentino, Bolzano e Verona.'
      }
    >
      <div className="flex items-center gap-2">
        {selecting ? (
          <Button variant="ghost" className="min-w-10 px-2" aria-label="Esci dalla selezione" onClick={exitSelect}>
            <XIcon />
          </Button>
        ) : (
          <Button className="min-w-10 px-2" onClick={openAdd} aria-label="Nuovo evento">
            <PlusIcon />
          </Button>
        )}
        <MoreMenu
          items={[
            { label: 'Spettacoli', to: '/events/shows' },
            { label: 'I tuoi interessi', to: '/events/interests' },
            { label: 'Seleziona più eventi', onSelect: () => setSelecting(true) },
            ...(failedSources > 0
              ? [
                  {
                    label: showSources ? 'Chiudi le fonti non aggiornate' : `Fonti non aggiornate (${failedSources})`,
                    onSelect: () => setShowSources((v) => !v),
                  },
                ]
              : []),
          ]}
        />
      </div>
    </PageHeader>
  )

  const editorSheet = (
    <CustomEventSheet
      open={editor.open}
      onClose={closeEditor}
      editing={editor.open ? editor.editing : null}
      prefill={editor.open ? editor.prefill : null}
      cities={cityNames}
      onDelete={onDeleteCustom}
      onSaved={(row, isNew) => {
        closeEditor()
        if (!isNew) return
        setJustSaved({ id: row.id, listKey })
        setActiveId(row.id)
      }}
    />
  )

  if (cache === null || prefs === null || marksRaw === undefined || customRows === undefined) {
    return (
      <div>
        {header}
        <SkeletonList rows={4} rowClassName="h-24" />
        {editorSheet}
      </div>
    )
  }

  if (!file && !hasCustom) {
    return (
      <div>
        {header}
        {editorSheet}
        {fetchState === 'loading' ? (
          <SkeletonList rows={4} rowClassName="h-24" />
        ) : (
          <EventsNoFile fetchState={fetchState} />
        )}
        {pendingUndo && <Snackbar label={pendingUndo.label} onUndo={confirmUndo} />}
      </div>
    )
  }

  const filterProps: FilterPanelProps = {
    catOrder: counts.catOrder,
    catCounts: counts.catCounts,
    activeCats,
    favourites,
    zoneCounts: counts.zoneCounts,
    activeZones,
    zonesTouched,
    onToggleZone: toggles.toggleZone,
    onAllZones: toggles.setAllZones,
    distanceCounts: counts.distanceCounts,
    maxMin,
    onToggleMaxMin: toggles.toggleMaxMin,
    showHidden,
    canShowHidden: view !== 'saved' && view !== 'went',
    canReset: filterCount > 0,
    view,
    onView: toggles.setView,
    ending: dateChip === 'ending',
    onToggleEnding: () => toggles.toggleDateChip('ending'),
    total,
    onToggleCat: toggles.toggleCat,
    onToggleFavourite: (id) => void toggles.toggleFavourite(id),
    formatCounts: counts.formatCounts,
    selectedFormats,
    onToggleFormat: toggles.toggleFormat,
    subCounts: counts.subCounts,
    noSubHidden: counts.noSubHidden,
    selectedSubs,
    onToggleSub: toggles.toggleSub,
    onShowHidden: toggles.setShowHidden,
    onClearAll: toggles.clearAll,
    forYou: {
      on: forYou,
      available: forYouAvailable,
      signals: liveModel?.nSignals ?? 0,
      onChange: setForYou,
    },
  }

  const filterSheet = <FilterSheet open={sheetOpen} onClose={() => setSheetOpen(false)} {...filterProps} />
  const notices = (
    <EventsNotices
      file={file}
      offline={fetchState === 'offline'}
      fetchedAt={cache?.fetchedAt ?? 0}
      now={now}
      showSources={showSources}
      calledOff={view === 'saved' ? 0 : offCount}
      onShowCalledOff={() => toggles.setView('saved')}
    />
  )
  const controls = (
    <EventsControls
      filters={filters}
      toggles={toggles}
      savedCount={marked.filter((m) => m.mark.state !== 'hidden').length}
      searchRef={searchRef}
      newCount={newCount}
      newOnly={newOnly}
      onToggleNew={() => setOnlyNew((v) => !v)}
      onOpenFilters={() => setSheetOpen(true)}
    />
  )

  const list =
    weeks.length === 0 ? (
      <EventsListEmpty view={view} narrowed={filterCount > 0 || dateChip !== null} searching={nq !== ''} />
    ) : (
      <div className="space-y-5">
        <WeekSections
          weeks={weeks}
          dayCap={nq || dateChip ? undefined : view === 'all' ? DAY_CAP : view === 'week' ? WEEK_DAY_CAP : undefined}
          isLow={(view === 'all' || view === 'week') && !nq ? lowFor : undefined}
          collapsedWeeks={collapsedWeeks}
          onToggleWeek={toggleWeek}
          marks={marks}
          now={now}
          since={since}
          selecting={selecting}
          selectedIds={selectedIds}
          onToggleSave={onToggleSave}
          onToggleGoing={onToggleGoing}
          onToggleHide={onToggleHide}
          interest={interest}
          onDislike={onDislike}
          onEdit={onEdit}
          onSelect={onSelect}
          master={wide}
          activeId={activeId}
          onActivate={onActivate}
          repeats={repeats}
          explain={explainFor}
        />
        {limit < total && (
          <div className="flex justify-center">
            <Button variant="ghost" onClick={toggles.showMore}>
              Mostra altri ({total - limit})
            </Button>
          </div>
        )}
      </div>
    )

  const bars = (
    <>
      {selecting && <SelectionBar count={selectedIds.size} onSelectAll={selectAllVisible} onHide={hideSelected} />}
      {!selecting && pendingUndo && <Snackbar label={pendingUndo.label} onUndo={confirmUndo} />}
    </>
  )

  if (wide) {
    return (
      <div>
        {header}
        {editorSheet}
        {filterSheet}
        {notices}
        <EventsWideLayout
          rail={<FilterPanel variant="rail" {...filterProps} />}
          controls={controls}
          list={list}
          listRef={listRef}
          onListKeyDown={onListKeyDown}
          detail={
            <EventDetail
              event={activeEvent}
              saved={activeEvent ? savedOnPage(activeEvent.id, marks, interest) : false}
              going={activeEvent ? marks.get(activeEvent.id)?.state === 'going' : false}
              hidden={activeEvent ? marks.get(activeEvent.id)?.state === 'hidden' : false}
              now={now}
              onToggleSave={onToggleSave}
              onToggleGoing={onToggleGoing}
              onToggleHide={onToggleHide}
              disliked={activeEvent ? interest.get(activeEvent.id) === -1 : false}
              onDislike={onDislike}
              onEdit={onEdit}
              why={activeEvent && explainFor ? explainFor(activeEvent) : undefined}
              onClose={() => setActiveId(null)}
            />
          }
        />
        {bars}
      </div>
    )
  }

  return (
    <div>
      {header}
      {editorSheet}
      {notices}
      {controls}
      {filterSheet}

      {list}
      {bars}
    </div>
  )
}
