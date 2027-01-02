import { deflateRawSync } from 'node:zlib'
import { expect, test, type Page } from '@playwright/test'
import { projects } from '../src/lib/projects'
import { SOLO_IDS, type SoloId } from '../src/lib/soloProject'

// SH2: a project alone at app/only/<id>/, to send to other people.
const URL = 'app/only/esercizi/'

/** Every kind of page a solo app has, and something only that page shows. */
const PAGES: Record<SoloId, [path: string, heading: RegExp][]> = {
  esercizi: [
    ['/esercizi', /Esercizi/],
    ['/esercizi/goblet-squat', /Goblet/],
    ['/esercizi/set', /Set consigliati/],
    ['/esercizi/allenamento', /Il mio allenamento/],
  ],
  'spirit-island': [['/giochi/spirit-island', /Spirit Island/]],
  giochi: [['/giochi', /Giochi da tavolo/]],
  viaggi: [
    ['/viaggi', /Viaggi/],
    ['/viaggi/ferrara', /Ferrara/],
  ],
  zine: [['/zine', /Zine/]],
  events: [
    ['/events', /Events/],
    ['/events/shows', /Spettacoli/],
    ['/events/interests', /I tuoi interessi/],
  ],
  cucina: [
    ['/cucina/glossario', /Cucina/],
    ['/cucina/glossario/zucca', /Zucca/],
    ['/cucina/calendario', /Calendario/],
    ['/cucina/tecniche', /Cucina/],
    ['/cucina/tecniche/soffritto', /offritto/],
  ],
}

const soon = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString()
const event = (id: string, title: string, ring: string) => ({
  ...{ id, title, ring, start: soon(2), city: 'Trento', area: 'trentino', url: 'https://example.com/e' },
  ...{ category: 'outdoor', tags: ['outdoor'], source: ring, allDay: false },
})

const withEvents = (page: Page) =>
  page.route('**/events.json', (r) => {
    const events = [event('a', 'Passeggiata di prova', 'home'), event('b', 'Fiera scelta a mano', 'spot')]
    return r.fulfill({ json: { schemaVersion: 1, generatedAt: soon(0), sources: [], events } })
  })

for (const id of SOLO_IDS) {
  test(`${id} alone: its own app, no sign-in, no way out`, async ({ page, request }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await withEvents(page)
    const url = `app/only/${id}/`
    await page.goto(url)
    await expect(page).toHaveTitle(projects.find((p) => p.id === id)!.name)
    const href = await page.locator('link[rel="manifest"]').getAttribute('href')
    expect(href).toBe(`/dashboard/${url}app.webmanifest`)
    const manifest = await (await request.get(href!)).json()
    expect(manifest.scope).toBe(`/dashboard/${url}`)
    for (const icon of manifest.icons) expect((await request.get(icon.src)).headers()['content-type']).toBe('image/png')

    for (const [path, heading] of PAGES[id]) {
      await page.goto(`${url}#${path}`)
      await expect(page.locator('h1, .logo').first()).toHaveText(heading)
      // Menus too: their links exist only while open.
      const more = page.getByRole('button', { name: /^Altro/ })
      if ((await more.count()) > 0) await more.first().click()
      await expect(page.getByText(/Accedi|Sincronizza|login/)).toHaveCount(0)
      await expect(page.getByRole('button', { name: /Apri menu|Sincronizza/ })).toHaveCount(0)
      // Links stay in the project, except the sources: other sites, in a new tab.
      const links = await page
        .locator('a')
        .evaluateAll((as) => as.map((a) => [a.getAttribute('href') ?? '', a.getAttribute('target') ?? '']))
      for (const [to, target] of links) {
        // A phone number opens the phone, not another page.
        if (to?.startsWith('tel:')) continue
        if (target === '_blank') expect(to).toMatch(/^https:\/\/(?!fora00)/)
        else expect(to).toMatch(new RegExp(`^#/${id}(/|\\?|$)`))
        // Foods and techniques only.
        expect(to).not.toMatch(/cucina\/(ricettario|dispensa|ingredienti|manuale)/)
      }
    }
    for (const other of ['life', 'strumenti', 'settings', 'cucina/ricettario', '']) {
      await page.goto(`${url}#/${other}`)
      await expect(page).toHaveURL(new RegExp(`/app/only/${id}/#${PAGES[id][0]![0]}$`))
    }
    expect(errors).toEqual([])
  })

  test(`${id} alone opens offline`, async ({ page, context }) => {
    await page.goto(`app/only/${id}/`)
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
    await context.setOffline(true)
    await page.reload()
    await expect(page.locator('h1, .logo').first()).toHaveText(PAGES[id][0]![1])
  })
}

test('several projects in one link: a list of just those, also offline', async ({ page, context }) => {
  const url = 'app/only/?p=esercizi,zine,cucina,life'
  await page.goto(url)
  await expect(page.locator('main a')).toHaveText([/Esercizi/, /Zine/, /Cucina/])
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(0)
  await expect(page.getByText(/Installa l'app|Accedi/)).toHaveCount(0)
  for (const name of [/^Esercizi/, /^Zine/, /^Cucina/]) {
    await page.getByRole('link', { name }).click()
    await expect(page.locator('h1, .logo').first()).toHaveText(new RegExp(name.source.slice(1)))
    await page.getByRole('link', { name: 'Progetti' }).click()
    await expect(page.locator('main a')).toHaveCount(3)
  }
  for (const other of ['life', 'events', 'cucina/ricettario']) {
    await page.goto(`${url}#/${other}`)
    await expect(page).toHaveURL(/cucina,life#\/$/)
  }
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('main a')).toHaveCount(3)
})

test('Events alone: the events the owner picked by hand are not "saved" by the visitor', async ({ page }) => {
  await withEvents(page)
  await page.goto('app/only/events/')
  await expect(page.getByText('Fiera scelta a mano').first()).toBeVisible()
  await expect(page.getByText('Things')).toHaveCount(0)
  await page.goto('app/only/events/#/events?v=saved')
  await expect(page.getByText(/Passeggiata di prova|Fiera scelta a mano/)).toHaveCount(0)
})

test('Cosa hai: the list and the weight follow the equipment, also after a reload', async ({ page }) => {
  await page.goto(URL)
  const count = page.getByTestId('exercise-count')
  await expect(count).toBeVisible()
  const all = parseInt(await count.innerText())
  await page.getByRole('button', { name: /^Cosa hai/ }).click()
  await page.getByRole('button', { name: 'Corto (circa 30 cm)' }).click()
  await page.getByRole('button', { name: 'Medio', exact: true }).click()
  for (const kg of ['12', '16', '20']) await page.getByRole('button', { name: kg, exact: true }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: /elastico corto \(medio\), kettlebell 12, 16 e 20 kg/ })).toBeVisible()
  expect(parseInt(await count.innerText())).toBeLessThan(all)
  await page.getByText('Goblet squat con kettlebell').click()
  await expect(page.getByText('Comincia con 12 kg, più avanti 16 e 20.')).toBeVisible()
})

test('votes: 👎 takes an exercise off the list for good, and it can come back', async ({ page }) => {
  await page.goto(URL)
  const count = page.getByTestId('exercise-count')
  await expect(count).toBeVisible()
  const all = parseInt(await count.innerText())
  await page.getByText('Piegamenti sulle braccia').click()
  await page.getByRole('button', { name: '👎 Scarta' }).click()
  await page.getByRole('link', { name: '← Esercizi' }).click()
  await page.reload()
  await expect(count).toHaveText(`${all - 1} esercizi`)
  await expect(page.getByText('Piegamenti sulle braccia')).toHaveCount(0)

  await page.getByRole('button', { name: /Scartati: 1/ }).click()
  await page.getByText('Piegamenti sulle braccia').click()
  await page.getByRole('button', { name: '👍 Mi piace' }).click()
  await page.getByRole('link', { name: '← Esercizi' }).click()
  await expect(count).toHaveText(`${all} esercizi`)
  await page.getByRole('button', { name: '👍 Mi piacciono' }).click()
  await expect(count).toHaveText('1 esercizio')
})

test('own workout: proposed, guided, picked up again after a reload, saved, and nothing asks to sign in', async ({
  page,
}) => {
  await page.goto(`${URL}#/esercizi/allenamento`)
  await page.getByRole('button', { name: '15 min' }).click()
  await page.getByRole('button', { name: 'Proponi l’allenamento' }).click()
  await page.getByRole('button', { name: '10 min' }).click()
  await page.getByRole('button', { name: /Comincia: 10 minuti/ }).click()
  await expect(page.getByRole('timer', { name: 'Tempo totale rimasto' })).toHaveText(/^(10:00|9:5\d)$/)
  // Position, warm-up done, position for the first exercise, first set done.
  await page.getByRole('button', { name: 'Pronto' }).click()
  await page.getByRole('button', { name: 'Fatto' }).click()
  await page.getByRole('button', { name: 'Pronto' }).click()
  await expect(page.getByText(/Serie 1 di \d/)).toBeVisible()
  await page.getByRole('button', { name: 'Serie 1: 1 in più' }).click()
  await page.getByRole('button', { name: 'Fatto' }).click()
  await expect(page.getByText(/Poi la serie 2 di/)).toBeVisible()

  await page.reload()
  await expect(page.getByText(/Poi la serie 2 di/)).toBeVisible()
  await page.getByRole('button', { name: 'Fermati' }).click()
  await expect(page.getByText(/2 serie in/)).toBeVisible()
  await page.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByText('Questa settimana: 1 di 3.')).toBeVisible()
  await expect(page.getByText(/Accedi/)).toHaveCount(0)
  await page.getByRole('link', { name: /Storico e backup/ }).click()
  await expect(page.getByRole('button', { name: /Allenamento A/ })).toBeVisible()
})

/** A made-up BG Stats export: two people, one title owned and one sold, a solo game and one in company. */
const BG_STATS = JSON.stringify({
  userInfo: { meRefId: 1 },
  players: [
    { id: 1, name: 'Prova' },
    { id: 2, name: 'Ada' },
  ],
  locations: [{ id: 1, name: 'Casa' }],
  games: [
    { id: 1, name: 'Spirit Island', bggId: 162886, cooperative: true, copies: [{ statusOwned: 1 }] },
    { id: 2, name: 'Mulino Rosso', bggId: 900001, copies: [{ statusPrevOwned: 1 }] },
  ],
  plays: [
    { uuid: 'a', gameRefId: 1, locationRefId: 1, playDate: '2026-01-02 21:00:00', playerScores: [{ playerRefId: 1 }] },
    {
      ...{ uuid: 'b', gameRefId: 2, locationRefId: 1, playDate: '2026-01-03 21:00:00' },
      playerScores: [
        { playerRefId: 1, score: '42', winner: true },
        { playerRefId: 2, score: '30' },
      ],
    },
  ],
})
const importBgStats = async (page: Page) => {
  const buffer = Buffer.from(BG_STATS)
  await page.locator('input[type=file]').setInputFiles({ name: 'prova.json', mimeType: 'application/json', buffer })
  await expect(page.getByRole('tab', { name: 'I miei giochi' })).toBeVisible()
}

test('Giochi alone: a visitor imports their own file, no money, and it is still there offline', async ({
  page,
  context,
}) => {
  await page.goto('app/only/giochi/')
  await expect(page.getByText(/resta su questo dispositivo/)).toBeVisible()
  await importBgStats(page)
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('tab', { name: 'I miei giochi' }).click()
  await expect(page.getByText(/Soldi|GreenBooks|Comprati/)).toHaveCount(0)
  // Spirit Island is not in this link: a title like the others, with its plain page.
  await page.getByRole('link', { name: /Spirit Island/ }).click()
  await expect(page).toHaveURL(/#\/giochi\?gioco=162886$/)
  await expect(page.getByText('Da solo').first()).toBeVisible()
  await page.getByRole('link', { name: '← Giochi da tavolo' }).click()
  await page.getByRole('tab', { name: 'I miei giochi' }).click()
  await page.getByRole('radio', { name: /^Avuti/ }).click()
  await page.getByRole('link', { name: /Mulino Rosso/ }).click()
  await expect(page.getByText(/L’hai avuto/)).toBeVisible()
})

test('Giochi and Spirit Island in one link: its section opens with its games, and goes back', async ({ page }) => {
  await page.goto('app/only/?p=giochi,spirit-island')
  await page.getByRole('link', { name: /^Giochi da tavolo/ }).click()
  await importBgStats(page)
  await page
    .getByRole('link', { name: /Spirit Island/ })
    .first()
    .click()
  await expect(page).toHaveURL(/#\/giochi\/spirit-island$/)
  await page.getByRole('tab', { name: 'Partite' }).click()
  await expect(page.getByText('Nessuna partita')).toHaveCount(0)
  await page.getByRole('link', { name: '← Giochi da tavolo' }).click()
  await expect(page.getByRole('tab', { name: 'Numeri' })).toBeVisible()
})

test('Viaggi alone: the guide without a file; an imported plan on top, still there offline, then removed', async ({
  page,
  context,
}) => {
  const choose = (json: object) =>
    page.locator('input[type=file]').setInputFiles({
      name: 'prova.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ version: 1, trip: 'ferrara', date: '2030-05-20', ...json })),
    })
  await page.goto('app/only/viaggi/')
  await page.getByRole('link', { name: /Ferrara/ }).click()
  await expect(page.getByRole('heading', { name: 'Cosa notare' })).toBeVisible()
  await choose({ plan: [{ title: 'Prova', link: 'javascript:alert(1)' }] })
  await expect(page.getByRole('alert')).toContainText('http:// o https://')
  await choose({ plan: [{ time: '09:30', title: '<b>Tappa</b> di prova' }], notes: ['Portare acqua'] })
  await expect(page.getByText('<b>Tappa</b> di prova')).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText('Il tuo programma')
  await expect(page.getByText('Portare acqua')).toBeVisible()
  await page.getByRole('button', { name: 'Togli' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Togli' }).click()
  await expect(page.getByText('Portare acqua')).toHaveCount(0)
  await expect(page.getByText('Importa il file')).toBeVisible()
})

test('Viaggi alone: a link that carries a plan imports it, and asks before replacing another', async ({ page }) => {
  const open = async (title: string) => {
    const plan = { version: 1, trip: 'ferrara', date: '2030-05-20', plan: [{ title }] }
    const packed = deflateRawSync(JSON.stringify(plan)).toString('base64url')
    await page.goto('about:blank')
    await page.goto(`app/only/viaggi/#/viaggi/ferrara?piano=${packed}`)
  }
  await open('Tappa dal link')
  await expect(page.getByText('Tappa dal link')).toBeVisible()
  await expect(page).not.toHaveURL(/piano/)
  await open('Altra tappa')
  await page.getByRole('dialog').getByRole('button', { name: 'Sostituisci' }).click()
  await expect(page.getByText('Altra tappa')).toBeVisible()
  await expect(page.getByText('Tappa dal link')).toHaveCount(0)
})
