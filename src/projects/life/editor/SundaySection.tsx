import { SectionTitle } from '../../../components/SectionTitle'
import { INPUT } from '../../../components/field'
import type { LifeQuestionType } from '../../../lib/db'
import { LIFE_CAPS } from '../model'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { newId, removeAt, removeBtnClass, updateAt, type QuestionRow } from './rows'

const QUESTION_TYPE_OPTIONS: { value: LifeQuestionType; label: string }[] = [
  { value: 'number', label: 'Numero' },
  { value: 'boolean', label: 'Sì / No' },
  { value: 'text', label: 'Testo' },
  { value: 'scale5', label: '1–5' },
  { value: 'duration', label: 'Durata (h:mm)' },
  { value: 'apps', label: 'App più usate (fino a 7)' },
]

export function SundaySection({
  sundayCheck,
  setSundayCheck,
}: {
  sundayCheck: QuestionRow[]
  setSundayCheck: (v: QuestionRow[]) => void
}) {
  return (
    <section className="mb-6">
      <SectionTitle>Domande della domenica</SectionTitle>
      <Card className="space-y-3">
        {sundayCheck.map((q, i) => (
          <div key={q.id} className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <input
                value={q.label}
                onChange={(e) => setSundayCheck(updateAt(sundayCheck, i, { label: e.target.value }))}
                maxLength={LIFE_CAPS.questionLabel}
                placeholder="Domanda…"
                aria-label="Testo della domanda"
                className={`${INPUT} flex-1 basis-full sm:basis-0`}
              />
              <select
                value={q.type}
                onChange={(e) =>
                  setSundayCheck(
                    updateAt(sundayCheck, i, {
                      type: e.target.value as LifeQuestionType,
                    }),
                  )
                }
                aria-label="Tipo di domanda"
                className={`${INPUT} w-56`}
              >
                {QUESTION_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setSundayCheck(removeAt(sundayCheck, i))}
                aria-label="Rimuovi domanda"
                className={removeBtnClass}
              >
                ✕
              </button>
            </div>
          </div>
        ))}
        {sundayCheck.length < LIFE_CAPS.questions && (
          <Button
            variant="ghost"
            onClick={() => setSundayCheck([...sundayCheck, { id: newId(), label: '', type: 'text' }])}
          >
            + Aggiungi domanda
          </Button>
        )}
      </Card>
    </section>
  )
}
