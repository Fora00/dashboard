import { SectionTitle } from '../../../components/SectionTitle'
import { INPUT, TEXTAREA } from '../../../components/field'
import { LIFE_CAPS, THINGS_WHEN_KEYWORDS } from '../model'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { newId, removeAt, removeBtnClass, updateAt, type TaskRow, type WhenMode } from './rows'

export function TasksSection({ tasks, setTasks }: { tasks: TaskRow[]; setTasks: (v: TaskRow[]) => void }) {
  return (
    <section className="mb-6">
      <SectionTitle>Task</SectionTitle>
      <div className="space-y-2">
        {tasks.map((t, i) => (
          <Card key={t.id} className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                value={t.title}
                onChange={(e) => setTasks(updateAt(tasks, i, { title: e.target.value }))}
                maxLength={LIFE_CAPS.taskTitle}
                placeholder="Titolo del task…"
                aria-label="Titolo del task"
                className={`${INPUT} flex-1`}
              />
              <button
                type="button"
                onClick={() => setTasks(removeAt(tasks, i))}
                aria-label={`Rimuovi task ${t.title || i + 1}`}
                className={removeBtnClass}
              >
                ✕
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={t.whenMode}
                onChange={(e) => setTasks(updateAt(tasks, i, { whenMode: e.target.value as WhenMode }))}
                aria-label="Quando"
                className={`${INPUT} w-32`}
              >
                <option value="none">Nessuna data</option>
                <option value="date">Data</option>
                <option value="keyword">Parola chiave</option>
              </select>
              {t.whenMode === 'date' && (
                <input
                  type="date"
                  value={t.whenDate}
                  onChange={(e) => setTasks(updateAt(tasks, i, { whenDate: e.target.value }))}
                  aria-label="Data di quando"
                  className={`${INPUT} w-40`}
                />
              )}
              {t.whenMode === 'keyword' && (
                <select
                  value={t.whenKeyword}
                  onChange={(e) => setTasks(updateAt(tasks, i, { whenKeyword: e.target.value }))}
                  aria-label="Parola chiave di quando"
                  className={`${INPUT} w-32`}
                >
                  {THINGS_WHEN_KEYWORDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="w-20 shrink-0 text-xs text-slate-500 dark:text-slate-400">Scadenza</span>
              <input
                type="date"
                value={t.deadline}
                onChange={(e) => setTasks(updateAt(tasks, i, { deadline: e.target.value }))}
                aria-label="Scadenza"
                className={`${INPUT} w-40`}
              />
            </div>

            <div className="flex gap-2">
              <input
                value={t.area}
                onChange={(e) => setTasks(updateAt(tasks, i, { area: e.target.value, listId: '' }))}
                maxLength={LIFE_CAPS.areaProject}
                placeholder="Area…"
                aria-label="Area"
                className={INPUT}
              />
              <input
                value={t.project}
                onChange={(e) => setTasks(updateAt(tasks, i, { project: e.target.value, listId: '' }))}
                maxLength={LIFE_CAPS.areaProject}
                placeholder="Progetto…"
                aria-label="Progetto"
                className={INPUT}
              />
            </div>

            {t.listId && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                🔗 Collegato a Things: resta nella lista giusta anche se la rinomini lì.
              </p>
            )}

            <input
              value={t.tags}
              onChange={(e) => setTasks(updateAt(tasks, i, { tags: e.target.value }))}
              placeholder="tag, separati, da virgola…"
              aria-label="Tag"
              className={INPUT}
            />

            <textarea
              value={t.notes}
              onChange={(e) => setTasks(updateAt(tasks, i, { notes: e.target.value }))}
              maxLength={LIFE_CAPS.taskNotes}
              placeholder="Note…"
              rows={2}
              aria-label="Note"
              className={TEXTAREA}
            />
          </Card>
        ))}
      </div>
      {tasks.length < LIFE_CAPS.tasks && (
        <div className="mt-2">
          <Button
            variant="ghost"
            onClick={() =>
              setTasks([
                ...tasks,
                {
                  id: newId(),
                  title: '',
                  whenMode: 'none',
                  whenDate: '',
                  whenKeyword: THINGS_WHEN_KEYWORDS[0],
                  deadline: '',
                  area: '',
                  project: '',
                  listId: '',
                  tags: '',
                  notes: '',
                },
              ])
            }
          >
            + Aggiungi task
          </Button>
        </div>
      )}
    </section>
  )
}
