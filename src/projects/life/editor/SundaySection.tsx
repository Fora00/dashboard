import { SectionTitle } from '../../../components/SectionTitle'
import { INPUT } from '../../../components/field'
import type { LifeQuestionType } from '../../../lib/db'
import { LIFE_CAPS } from '../model'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { newId, removeAt, removeBtnClass, updateAt, type QuestionRow } from './rows'

const QUESTION_TYPE_OPTIONS: { value: LifeQuestionType; label: string }[] = [
  { value: 'number', label: 'Number' },
  { value: 'boolean', label: 'Yes / No' },
  { value: 'text', label: 'Text' },
  { value: 'scale5', label: '1–5' },
  { value: 'duration', label: 'Duration (h:mm)' },
  { value: 'apps', label: 'Top apps (up to 7)' },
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
      <SectionTitle>Sunday questions</SectionTitle>
      <Card className="space-y-3">
        {sundayCheck.map((q, i) => (
          <div key={q.id} className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                value={q.label}
                onChange={(e) => setSundayCheck(updateAt(sundayCheck, i, { label: e.target.value }))}
                maxLength={LIFE_CAPS.questionLabel}
                placeholder="Question…"
                aria-label="Question label"
                className={`${INPUT} flex-1`}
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
                aria-label="Question type"
                className={`${INPUT} w-32`}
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
                aria-label="Remove question"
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
            + Add question
          </Button>
        )}
      </Card>
    </section>
  )
}
