import type { Course } from '../../engine/types'
import { arAlfabeto } from './a'
import { arPronuncia } from './a.2'

// Arabic course for an Italian speaker: Modern Standard Arabic, A1, text only, readable offline (2026-12-18).
// Built one module per task (ROADMAP L24, rules of L22).
export const arabo: Course = {
  id: 'arabo',
  title: 'Arabo: A1',
  emoji: '🌙',
  summary:
    'Arabo standard (MSA): alfabeto, vocali brevi (harakat), lettere legate, suoni nuovi, articolo al-. Un modulo alla volta verso l’A1.',
  intro:
    'Corso di arabo standard moderno (MSA, la lingua di giornali, libri e televisione, capita in tutto il mondo arabo) per italiani, livello A1 del QCER. Ogni modulo ha lezione, quiz, flashcard ed esercizi. Si comincia dall’alfabeto: senza saper leggere non si va avanti. Ogni parola araba è scritta con tutte le vocali (harakat) e seguita dalla pronuncia tra [ ] con lettere italiane, sillaba accentata in MAIUSCOLO: aa ii uu = vocali lunghe, th = ث (think), dh = ذ (this), j = ج (giorno), sh = ش, kh = خ (jota), gh = غ (r francese), q = ق (k di gola), ḥ = ح (h soffiata forte), ṣ ḍ ṭ ẓ = enfatiche, ʿ = ع (ʿayn), ʾ = hamza. Le parole dette da sole sono scritte senza la desinenza dei casi, come si pronunciano davvero. Nessun audio: per sentire la lingua usa la voce araba dell’iPhone (Impostazioni > Accessibilità > Contenuto letto ad alta voce > Voci > Arabo) e fai leggere i testi del corso. I dialetti (egiziano, levantino, marocchino) cambiano parecchio la lingua parlata: questo corso insegna lo standard.',
  groups: [{ id: 'a1', label: 'A1 · Le basi' }],
  modules: [arAlfabeto, arPronuncia],
  notes: [
    'Livello di riferimento: A1 del QCER. Nessun audio: la pronuncia è spiegata con approssimazioni italiane e controllata meccanicamente (respell.test.ts) su sillabe, accento e consonanti. Il corso cresce un modulo per volta.',
  ],
}
