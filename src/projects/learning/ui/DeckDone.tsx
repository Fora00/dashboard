import { Link } from 'react-router-dom'
import { Button } from '../../../components/Button'
import { useConfirm } from '../../../lib/confirm'

/** A finished deck: go through it again (nothing is deleted), or forget it and start over (asks first). */
export function DeckDone({ text, onReplay, onReset }: { text: string; onReplay: () => void; onReset: () => void }) {
  const confirm = useConfirm()
  const reset = async () => {
    const ok = await confirm({
      title: 'Ricominciare il mazzo?',
      body: 'Le carte tornano tutte da imparare e perdono le date del Ripasso. Per rivederle senza cancellare nulla c’è «Ripassa il mazzo».',
      confirmLabel: 'Ricomincia',
      danger: true,
    })
    if (ok) onReset()
  }
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-slate-200 p-5 dark:border-slate-800">
      <p className="font-medium">Mazzo completato</p>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        {text}: da qui in poi te le ripropone{' '}
        <Link to="/learning/ripasso" className="font-medium underline underline-offset-2">
          🔁 Ripasso
        </Link>{' '}
        quando è il momento.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={onReplay}>Ripassa il mazzo</Button>
        <Button variant="ghost" onClick={() => void reset()}>
          Ricomincia il mazzo
        </Button>
      </div>
    </div>
  )
}
