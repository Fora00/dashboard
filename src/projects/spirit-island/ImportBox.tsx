import { useState } from 'react'
import { buttonClass } from '../../components/Button'
import { Card } from '../../components/Card'
import { MUTED } from '../../components/text'
import { confirm } from '../../lib/confirm'
import type { SpiritPlay } from '../../lib/db'
import { parseBgStats } from './bgstats'
import { replacePlays } from './store'

const count = (n: number) => (n === 1 ? '1 partita' : `${n} partite`)

/** Reads the BG Stats export. Each import replaces the history, so the games stay written in one place. */
export function ImportBox({ plays }: { plays: readonly SpiritPlay[] }) {
  const [message, setMessage] = useState('')
  const load = async (file: File) => {
    try {
      const next = parseBgStats(await file.text())
      if (next.length < plays.length) {
        const ok = await confirm({
          title: 'Il file ha meno partite',
          body: `Nel file: ${count(next.length)}. Adesso qui: ${count(plays.length)}. Forse è un export vecchio.`,
          confirmLabel: 'Sostituisci',
          danger: true,
        })
        if (!ok) return setMessage('Non è stato cambiato niente.')
      }
      await replacePlays(next)
      const before = new Set(plays.map((p) => p.id))
      const added = next.filter((p) => !before.has(p.id)).length
      setMessage(`Importato: ${count(next.length)}, ${added} in più rispetto a prima.`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Il file non si legge.')
    }
  }
  return (
    <Card>
      <h2 className="font-semibold">{plays.length === 0 ? 'Importa lo storico' : 'Aggiorna lo storico'}</h2>
      <p className="mt-1 text-sm">
        In BG Stats esporta tutti i dati in un file JSON, poi sceglilo qui. Entrano solo le partite di Spirit Island.
      </p>
      <label className={`${buttonClass()} mt-3 cursor-pointer focus-within:ring-2`}>
        Scegli il file
        <input
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void load(file)
          }}
        />
      </label>
      <p role="status" className="mt-2 min-h-5 text-sm">
        {message}
      </p>
      <p className={MUTED}>Resta su questo dispositivo, compresi i nomi di chi ha giocato.</p>
    </Card>
  )
}
