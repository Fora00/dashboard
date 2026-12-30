import { useMemo, useState } from 'react'
import { Button } from '../../components/Button'
import { INPUT, SELECT, TEXTAREA } from '../../components/field'
import { MAX_MANUAL_BODY, MAX_MANUAL_TITLE, type ManualForm as Form } from '../../lib/cucinaManualSync'
import type { ManualCategory } from '../../lib/db'
import { FOODS } from './foods'
import { MANUAL_CATEGORIES } from './manual'

/** New card and edit: the same four fields. */
export function ManualForm({
  initial,
  onSave,
  onCancel,
  onChanged,
}: {
  initial: Form
  onSave: (form: Form) => Promise<unknown>
  onCancel: () => void
  /** At the first touch: leaving asks before losing it. */
  onChanged: () => void
}) {
  const [form, setForm] = useState(initial)
  const foods = useMemo(() => [...FOODS].sort((a, b) => a.name.localeCompare(b.name, 'it')), [])
  return (
    <form
      className="mb-6 space-y-3"
      onChange={onChanged}
      onSubmit={(e) => {
        e.preventDefault()
        void onSave(form)
      }}
    >
      <label className="block text-sm font-medium">
        Titolo
        <input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          maxLength={MAX_MANUAL_TITLE}
          placeholder="Finocchi, pulizia"
          className={`mt-1 font-normal ${INPUT}`}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Categoria
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as ManualCategory })}
            className={`mt-1 font-normal ${SELECT}`}
          >
            {MANUAL_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Alimento (facoltativo)
          <select
            value={form.foodId ?? ''}
            onChange={(e) => setForm({ ...form, foodId: e.target.value || null })}
            className={`mt-1 font-normal ${SELECT}`}
          >
            <option value="">Nessuno</option>
            {foods.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm font-medium">
        Testo
        <textarea
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
          maxLength={MAX_MANUAL_BODY}
          rows={8}
          className={`mt-1 font-normal ${TEXTAREA}`}
        />
      </label>
      <div className="flex gap-2">
        <Button type="submit" disabled={!form.title.trim()}>
          Salva
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Annulla
        </Button>
      </div>
    </form>
  )
}
