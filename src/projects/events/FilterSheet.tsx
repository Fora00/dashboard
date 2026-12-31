import { Sheet } from '../../components/Sheet'
import { Button } from '../../components/Button'
import { FilterPanel, type FilterPanelProps } from './FilterPanel'

interface Props extends FilterPanelProps {
  open: boolean
  onClose: () => void
}

/** Filters in a bottom sheet (wherever the rail has no room); the rail renders the same FilterPanel inline. */
export function FilterSheet({ open, onClose, ...p }: Props) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filtri"
      footer={
        <div className="flex gap-2">
          <Button variant="ghost" onClick={p.onClearAll}>
            Azzera
          </Button>
          <Button className="flex-1" onClick={onClose}>
            Mostra {p.total} {p.total === 1 ? 'evento' : 'eventi'}
          </Button>
        </div>
      }
    >
      {open && <FilterPanel variant="sheet" {...p} />}
    </Sheet>
  )
}
