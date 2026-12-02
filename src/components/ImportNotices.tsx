import { Card } from './Card'

// Bits shared by the "link → preview → Importa" screens (/siti/import,
// /soldi/import, /soldi/patrimonio/import and the import hub /import).

/** Shown when signed out: the import still works, on this device only. */
export function SignedOutNotice() {
  return (
    <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
      Non hai fatto l’accesso: i dati restano solo su questo dispositivo.
    </p>
  )
}

/** The errors of a refused link (at most 20 listed). */
export function LinkErrorList({ errors }: { errors: string[] }) {
  return (
    <>
      <p className="font-medium text-rose-600 dark:text-rose-400">Link non valido:</p>
      <ul className="list-disc pl-5 text-rose-600 dark:text-rose-400">
        {errors.slice(0, 20).map((e, i) => (
          <li key={i}>{e}</li>
        ))}
        {errors.length > 20 && <li>… e altri {errors.length - 20}</li>}
      </ul>
    </>
  )
}

/** LinkErrorList in its own card, as the single import screens show it. */
export function LinkErrorsCard({ errors }: { errors: string[] }) {
  return (
    <Card className="mb-4 space-y-1 text-sm">
      <LinkErrorList errors={errors} />
    </Card>
  )
}
