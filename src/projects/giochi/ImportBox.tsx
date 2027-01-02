import { useState } from 'react'
import { buttonClass } from '../../components/Button'
import { MUTED } from '../../components/text'
import { confirm } from '../../lib/confirm'
import { requestPersistentStorage, type BoardPlay } from '../../lib/db'
import { parseBgStats } from './bgstats'
import { replaceAll } from './store'
import { countText as count } from './text'

/** Reads the BG Stats export. Each import replaces the history, so the games stay written in one place. */
export function ImportBox({ plays }: { plays: readonly BoardPlay[] }) {
  const [message, setMessage] = useState('')
  const load = async (file: File) => {
    try {
      const read = parseBgStats(await file.text())
      const next = read.plays
      if (next.length < plays.length) {
        const ok = await confirm({
          title: 'Il file ha meno partite',
          body: `Nel file: ${count(next.length)}. Adesso qui: ${count(plays.length)}. Forse è un export vecchio.`,
          confirmLabel: 'Sostituisci',
          danger: true,
        })
        if (!ok) return setMessage('Non è stato cambiato niente.')
      }
      await replaceAll(read)
      // There is no other copy on a server: ask the browser not to clear it when space runs low.
      await requestPersistentStorage().catch(() => false)
      const before = new Set(plays.map((p) => p.id))
      const added = next.filter((p) => !before.has(p.id)).length
      setMessage(
        `Importato: ${count(next.length)}, ${added} in più rispetto a prima. Hai ${read.games.filter((g) => g.owned).length} titoli.`,
      )
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Il file non si legge.')
    }
  }
  return (
    <>
      <p className="mt-1 text-sm">
        In BG Stats apri le impostazioni, poi “Export, import and backup”, ed esporta tutto in un file JSON. Poi
        sceglilo qui: entrano le partite di tutti i giochi e l’elenco dei titoli, con quelli che hai o hai avuto.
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
      <p className={MUTED}>
        Tutto resta su questo dispositivo, compresi i nomi di chi ha giocato: non viene inviato a nessuno.
      </p>
    </>
  )
}
