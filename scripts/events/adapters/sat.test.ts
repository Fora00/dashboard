import { describe, expect, it } from 'vitest'
import { parseDays, parseFragment } from './sat.ts'

// Shortened from the real fragment (tipo=1, 2027-01-01).
const HTML = `<span class="fusion-toggle-heading">Gennaio 2027</span></a>
<p style="text-align: left;" align="center"><strong>9 gennaio:</strong></p>
<ul><li style="text-align: left;">
<p>INAUGURAZIONE DEL CAMPO “cap. MATTIA AMORT” - passo Lavazé - ATTIVITA' SPORTIVE/CORSI <strong>. Sezione Cavalese</strong></p>
<a href="https://www.satcavalese.it/event/inaugurazione/" target="_blank">Info e dettagli</a>
</li></ul><p style="text-align: left;" align="center"><strong>Dal 29 gennaio al 14 marzo:</strong></p>
<ul><li style="text-align: left;">
<p>Corso di scialpinismo di base (SA1) 2027 - Cavalese - ATTIVITA' SPORTIVE/CORSI <strong>. Sezione Cavalese</strong></p>
<a href="https://piattaforma.sat.tn.it/ws/website/ProgrammaAttivitaSoci/downloadDoc.ashx?idAttivita=1149&rnd=1i">Locandina</a>
</li></ul>`

describe('sat', () => {
  it('reads day, place, section and link of each item', () => {
    const [one, course] = parseFragment(HTML, 1)
    expect(one).toMatchObject({
      title: 'Inaugurazione del Campo “Cap. Mattia Amort”',
      start: '2027-01-09T00:00:00+01:00',
      end: null,
      venue: 'passo Lavazé',
      city: 'Cavalese',
      url: 'https://www.satcavalese.it/event/inaugurazione/',
      categoryHint: 'outdoor',
    })
    expect(course).toMatchObject({
      title: 'Corso di scialpinismo di base (SA1) 2027',
      end: '2027-03-14T00:00:00+01:00',
      url: 'https://www.sat.tn.it/eventi-sezioni/',
    })
  })

  it('reads ranges inside one month and across the year', () => {
    expect(parseDays('Dal 5 al 7 marzo', 'Marzo 2027')).toEqual(['2027-03-05', '2027-03-07'])
    expect(parseDays('Dal 30 dicembre al 2 gennaio', 'Dicembre 2027')).toEqual(['2027-12-30', '2028-01-02'])
    expect(parseDays('da definire', 'Marzo 2027')).toBeNull()
  })
})
