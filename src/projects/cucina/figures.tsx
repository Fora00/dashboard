// Inline SVG drawings for the Tecniche lessons (CU6). No images, no fetch: they work offline
// and follow the text colour (stroke currentColor), so they read in dark mode too.

import type { JSX, ReactNode } from 'react'

function Fig({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 200 110"
      role="img"
      aria-label={label}
      data-testid="lesson-figure"
      className="h-auto w-full max-w-xs text-slate-700 dark:text-slate-200"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

const T = { fill: 'currentColor', stroke: 'none', fontSize: 9 } as const

/** Claw grip: knuckles forward, fingertips tucked, blade resting against the knuckles. */
function Artiglio() {
  return (
    <Fig label="Presa ad artiglio: dita piegate, nocche in avanti contro la lama">
      <line x1="10" y1="95" x2="190" y2="95" />
      <rect x="40" y="70" width="70" height="25" rx="4" />
      <path d="M40 70 C40 40 55 30 70 30 L80 30 C85 30 85 45 80 45 L70 45" />
      <circle cx="82" cy="38" r="5" />
      <circle cx="94" cy="44" r="5" />
      <circle cx="105" cy="52" r="5" />
      <path d="M130 20 L130 90 L160 90 L160 70 C160 40 150 25 130 20 Z" />
      <line x1="130" y1="30" x2="130" y2="90" strokeWidth="3" />
      <text x="40" y="12" {...T}>
        nocche
      </text>
      <text x="135" y="14" {...T}>
        lama
      </text>
      <text x="40" y="108" {...T}>
        punte nascoste
      </text>
    </Fig>
  )
}

/** Cubes with a size: brunoise 2 mm, dadolata. */
function Cubi() {
  return (
    <Fig label="Cubetti: brunoise 2 mm, dadolata 5 e 10 mm">
      <rect x="20" y="60" width="8" height="8" />
      <rect x="50" y="52" width="16" height="16" />
      <rect x="95" y="38" width="30" height="30" />
      <path d="M95 38 L103 30 L133 30 L125 38 M125 38 L133 30 L133 60 L125 68" />
      <text x="12" y="86" {...T}>
        2 mm
      </text>
      <text x="48" y="86" {...T}>
        5 mm
      </text>
      <text x="100" y="86" {...T}>
        10 mm
      </text>
      <text x="12" y="20" {...T}>
        brunoise
      </text>
      <text x="48" y="32" {...T}>
        dadolata
      </text>
    </Fig>
  )
}

/** Sticks: julienne and batonnet. */
function Bastoncini() {
  return (
    <Fig label="Bastoncini: julienne 2 mm e batonnet 6 mm, lunghi 5 cm">
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x="15" y={30 + i * 7} width="80" height="3" />
      ))}
      <rect x="115" y="30" width="75" height="9" />
      <rect x="115" y="45" width="75" height="9" />
      <rect x="115" y="60" width="75" height="9" />
      <text x="15" y="18" {...T}>
        julienne 2 mm
      </text>
      <text x="115" y="18" {...T}>
        batonnet 6 mm
      </text>
      <text x="15" y="95" {...T}>
        lunghezza 5 cm
      </text>
    </Fig>
  )
}

/** Chiffonade: rolled leaves cut across into ribbons. */
function Chiffonade() {
  return (
    <Fig label="Chiffonade: foglie arrotolate e tagliate in nastri">
      <ellipse cx="45" cy="55" rx="10" ry="20" />
      <path d="M45 35 C70 35 95 35 105 40 L105 70 C95 75 70 75 45 75" />
      <path d="M55 55 C60 50 70 50 75 55" />
      <line x1="75" y1="25" x2="75" y2="85" strokeDasharray="4 4" />
      <line x1="90" y1="25" x2="90" y2="85" strokeDasharray="4 4" />
      <path d="M125 40 C135 35 145 35 150 45 M125 52 C135 47 145 47 160 57 M125 64 C135 59 150 59 165 69" />
      <text x="20" y="100" {...T}>
        arrotola
      </text>
      <text x="120" y="100" {...T}>
        nastri
      </text>
    </Fig>
  )
}

/** Onion: horizontal cuts, vertical cuts, root kept. */
function Cipolla() {
  return (
    <Fig label="Cipolla: tagli orizzontali e verticali, radice intatta">
      <path d="M30 80 C30 30 100 30 130 55 C110 85 60 90 30 80 Z" />
      <line x1="36" y1="64" x2="115" y2="64" strokeDasharray="5 3" />
      <line x1="40" y1="52" x2="118" y2="52" strokeDasharray="5 3" />
      <line x1="55" y1="45" x2="55" y2="82" />
      <line x1="75" y1="42" x2="75" y2="84" />
      <line x1="95" y1="42" x2="95" y2="82" />
      <path d="M130 55 L150 55 M150 50 L150 60" />
      <text x="135" y="45" {...T}>
        radice
      </text>
      <text x="35" y="102" {...T}>
        tagli piani + verticali, poi di traverso
      </text>
    </Fig>
  )
}

/** Rondelle straight and diagonal. */
function Rondelle() {
  return (
    <Fig label="Rondelle dritte e taglio obliquo a 45 gradi">
      <rect x="15" y="30" width="70" height="20" rx="3" />
      <line x1="35" y1="30" x2="35" y2="50" />
      <line x1="55" y1="30" x2="55" y2="50" />
      <rect x="115" y="30" width="70" height="20" rx="3" />
      <line x1="125" y1="52" x2="145" y2="28" />
      <line x1="145" y1="52" x2="165" y2="28" />
      <text x="15" y="70" {...T}>
        rondelle
      </text>
      <text x="115" y="70" {...T}>
        obliquo 45°
      </text>
    </Fig>
  )
}

const N = { fill: 'currentColor', stroke: 'none', fontSize: 8, textAnchor: 'middle' } as const

/** Beef map: numbers match the legend table of the lesson. */
function Manzo() {
  return (
    <Fig label="Mappa del manzo con i tagli numerati: guancia, reale, spalla, costata, controfiletto, filetto, scamone, fesa, noce, girello, petto, pancia, geretto, coda">
      <path d="M32 30 L12 38 L10 52 L22 58 L32 52 L32 72 L40 72 L40 100 L50 100 L50 72 L150 72 L150 100 L160 100 L160 72 L172 62 L172 28 L120 24 L60 24 Z" />
      <line x1="32" y1="30" x2="32" y2="52" />
      <line x1="62" y1="24" x2="62" y2="72" />
      <line x1="62" y1="52" x2="150" y2="52" />
      <line x1="94" y1="24" x2="94" y2="72" />
      <line x1="122" y1="24" x2="122" y2="52" />
      <line x1="140" y1="24" x2="140" y2="72" />
      <line x1="140" y1="42" x2="172" y2="42" />
      <line x1="140" y1="56" x2="172" y2="56" />
      <path d="M172 30 L186 34 L188 62" />
      <line x1="40" y1="86" x2="50" y2="86" />
      <line x1="150" y1="86" x2="160" y2="86" />
      <text x="20" y="48" {...N}>
        1
      </text>
      <text x="47" y="38" {...N}>
        10
      </text>
      <text x="47" y="60" {...N}>
        2
      </text>
      <text x="78" y="38" {...N}>
        3
      </text>
      <text x="108" y="38" {...N}>
        4
      </text>
      <text x="108" y="46" {...N}>
        5
      </text>
      <text x="131" y="38" {...N}>
        6
      </text>
      <text x="156" y="35" {...N}>
        7
      </text>
      <text x="156" y="52" {...N}>
        8
      </text>
      <text x="156" y="66" {...N}>
        9
      </text>
      <text x="78" y="66" {...N}>
        11
      </text>
      <text x="122" y="66" {...N}>
        12
      </text>
      <text x="45" y="94" {...N}>
        13
      </text>
      <text x="155" y="94" {...N}>
        13
      </text>
      <text x="184" y="50" {...N}>
        14
      </text>
      <text x="100" y="12" {...T}>
        dorso in alto, testa a sinistra
      </text>
    </Fig>
  )
}

/** Pork map. */
function Maiale() {
  return (
    <Fig label="Mappa del maiale con i tagli numerati: guanciale, coppa, spalla, lonza, filetto, costine, pancetta, coscia, stinco">
      <path d="M30 36 L12 44 L8 58 L22 64 L32 58 L32 74 L40 74 L40 96 L50 96 L50 74 L150 74 L150 96 L160 96 L160 74 L174 64 L176 34 C150 20 70 20 30 36 Z" />
      <line x1="32" y1="36" x2="32" y2="58" />
      <line x1="58" y1="24" x2="58" y2="74" />
      <line x1="56" y1="46" x2="150" y2="46" />
      <line x1="140" y1="26" x2="140" y2="74" />
      <line x1="150" y1="74" x2="150" y2="84" />
      <line x1="160" y1="74" x2="160" y2="84" />
      <line x1="40" y1="86" x2="50" y2="86" />
      <path d="M176 38 C186 38 188 50 184 56" />
      <text x="20" y="56" {...N}>
        1
      </text>
      <text x="45" y="42" {...N}>
        2
      </text>
      <text x="45" y="64" {...N}>
        3
      </text>
      <text x="98" y="38" {...N}>
        4
      </text>
      <text x="124" y="54" {...N}>
        5
      </text>
      <text x="86" y="62" {...N}>
        6
      </text>
      <text x="118" y="68" {...N}>
        7
      </text>
      <text x="158" y="52" {...N}>
        8
      </text>
      <text x="155" y="92" {...N}>
        9
      </text>
      <text x="100" y="12" {...T}>
        dorso in alto, testa a sinistra
      </text>
    </Fig>
  )
}

/** Chicken map: the 8 pieces. */
function Pollo() {
  return (
    <Fig label="Mappa del pollo con gli otto pezzi: due petti, due ali, due sovracosce, due fusi">
      <ellipse cx="100" cy="55" rx="38" ry="30" />
      <path d="M62 50 C40 40 28 50 34 62 C42 66 54 62 62 60" />
      <path d="M138 50 C160 40 172 50 166 62 C158 66 146 62 138 60" />
      <path d="M78 80 C70 92 70 100 76 102 L82 100 L88 84" />
      <path d="M122 80 C130 92 130 100 124 102 L118 100 L112 84" />
      <line x1="100" y1="26" x2="100" y2="82" />
      <line x1="80" y1="72" x2="120" y2="72" strokeDasharray="3 3" />
      <text x="85" y="45" {...N}>
        1
      </text>
      <text x="115" y="45" {...N}>
        1
      </text>
      <text x="46" y="57" {...N}>
        2
      </text>
      <text x="154" y="57" {...N}>
        2
      </text>
      <text x="86" y="68" {...N}>
        3
      </text>
      <text x="114" y="68" {...N}>
        3
      </text>
      <text x="76" y="94" {...N}>
        4
      </text>
      <text x="124" y="94" {...N}>
        4
      </text>
      <text x="100" y="105" {...T} textAnchor="middle">
        visto dal petto, 5 = carcassa
      </text>
    </Fig>
  )
}

/** Round fish filleting: cut lines. */
function PesceFiletto() {
  return (
    <Fig label="Pesce tondo: taglio dietro le branchie, taglio lungo la lisca, filetto che si stacca">
      <path d="M20 55 C40 30 110 28 160 50 L185 35 L185 75 L160 60 C110 82 40 80 20 55 Z" />
      <circle cx="40" cy="52" r="3" />
      <path d="M62 34 C58 50 58 62 66 76" strokeDasharray="4 3" />
      <line x1="64" y1="54" x2="162" y2="54" strokeDasharray="4 3" />
      <path d="M30 30 L62 34 L162 44" opacity="0.5" />
      <text x="40" y="22" {...T}>
        1 dietro le branchie
      </text>
      <text x="60" y="98" {...T}>
        2 lungo la lisca, fino alla coda
      </text>
    </Fig>
  )
}

export const FIGURES: Record<string, () => JSX.Element> = {
  artiglio: Artiglio,
  cubi: Cubi,
  bastoncini: Bastoncini,
  chiffonade: Chiffonade,
  cipolla: Cipolla,
  rondelle: Rondelle,
  manzo: Manzo,
  maiale: Maiale,
  pollo: Pollo,
  'pesce-filetto': PesceFiletto,
}
