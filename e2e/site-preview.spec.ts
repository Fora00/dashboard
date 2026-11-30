import { expect, test, type Page } from '@playwright/test'

// Siti preview (SI4): a fake website served on the test origin (the way the
// real sites share fora00.github.io with the dashboard), so the preview can
// read the iframe's address. Browse to a sub-page, + → path prefilled →
// saved → listed; an in-page route change (pushState) is picked up by the
// poll; offline the iframe gives way to a notice while + and notes keep
// working. Nothing is ever injected into the site.

const PAGES: Record<string, string> = {
  '/fake-site/': '<h1>Home finta</h1><a href="galleria/">Galleria</a>',
  '/fake-site/galleria/':
    '<h1>Galleria finta</h1><a href="../">Home</a>' +
    "<button onclick=\"history.pushState(null, '', '../contatti')\">Contatti</button>",
}

async function serveFakeSite(page: Page) {
  await page.route(/\/fake-site\//, (route) => {
    const html = PAGES[new URL(route.request().url()).pathname]
    return html
      ? route.fulfill({ contentType: 'text/html', body: `<!doctype html><title>finto</title>${html}` })
      : route.fulfill({ status: 404, body: 'nope' })
  })
}

test('preview a site: path follows browsing, + prefills it, the note is listed, offline keeps notes', async ({
  page,
  context,
  baseURL,
}) => {
  await serveFakeSite(page)
  const siteUrl = `${new URL(baseURL!).origin}/fake-site/`

  await page.goto('#/siti')
  await page.getByRole('button', { name: '+ Aggiungi sito' }).click()
  await page.getByLabel('Indirizzo del sito').fill(siteUrl)
  await page.getByLabel('Nome del sito').fill('Sito finto')
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()

  await page.getByRole('link', { name: 'Anteprima di Sito finto' }).click()
  await expect(page).toHaveURL(/#\/siti\/[^/]+\/anteprima$/)
  const preview = page.getByTestId('site-preview')
  await expect(preview.getByRole('heading', { name: 'Sito finto' })).toBeVisible()
  const frame = page.frameLocator('iframe[title="Anteprima di Sito finto"]')
  await expect(frame.getByRole('heading', { name: 'Home finta' })).toBeVisible()
  const path = page.getByTestId('preview-path')
  await expect(path).toHaveText('/')

  // Browse to a sub-page: the path follows.
  await frame.getByRole('link', { name: 'Galleria' }).click()
  await expect(frame.getByRole('heading', { name: 'Galleria finta' })).toBeVisible()
  await expect(path).toHaveText('/galleria/')
  await expect(page.getByRole('link', { name: 'Apri in una nuova scheda' })).toHaveAttribute(
    'href',
    `${siteUrl}galleria/`,
  )

  // + → the sheet has this site and this page.
  await page.getByRole('button', { name: 'Nuova modifica o idea' }).click()
  const sheet = page.getByRole('dialog', { name: 'Nuova modifica o idea' })
  await expect(sheet.getByLabel('Sito').locator('option:checked')).toHaveText('Sito finto')
  await expect(sheet.getByLabel('Pagina (facoltativa)')).toHaveValue('/galleria/')
  await sheet.getByLabel('Testo').fill('Foto più grandi')
  await sheet.getByRole('button', { name: 'Salva' }).click()
  await expect(sheet).toBeHidden()

  // Listed in the notes panel, with its page; tick done.
  const notesToggle = page.getByRole('button', { name: /^Modifiche e idee \(/ })
  await expect(notesToggle).toHaveAccessibleName('Modifiche e idee (1 aperta)')
  await notesToggle.click()
  const notes = page.getByRole('region', { name: 'Modifiche e idee di Sito finto' })
  await expect(notes.getByTestId('site-note')).toHaveCount(1)
  await expect(notes.getByTestId('site-note')).toContainText('Foto più grandi')
  await expect(notes.getByTestId('site-note')).toContainText('/galleria/')
  await notes.getByRole('checkbox', { name: 'Fatta: Foto più grandi' }).click()
  await expect(notesToggle).toHaveAccessibleName('Modifiche e idee (0 aperte)')

  // An in-page route change (no load event) is caught by the poll.
  await frame.getByRole('button', { name: 'Contatti' }).click()
  await expect(path).toHaveText('/contatti')

  // Offline: a notice instead of the site; + and notes still work.
  await context.setOffline(true)
  await expect(page.getByTestId('preview-offline')).toBeVisible()
  await page.getByRole('button', { name: 'Nuova modifica o idea' }).click()
  await expect(sheet.getByLabel('Pagina (facoltativa)')).toHaveValue('/contatti')
  await sheet.getByRole('group', { name: 'Tipo' }).getByRole('button', { name: 'Idea' }).click()
  await sheet.getByLabel('Testo').fill('Una mappa')
  await sheet.getByRole('button', { name: 'Salva' }).click()
  await expect(notes.getByText('Idee (1)')).toBeVisible()
  await expect(notes.getByTestId('site-note')).toContainText('/contatti')
  await context.setOffline(false)
  await expect(frame.getByRole('heading', { name: 'Home finta' })).toBeVisible()

  // Back to the list: the card counts the open note.
  await page.getByRole('link', { name: 'Torna a Siti' }).click()
  await expect(page).toHaveURL(/#\/siti$/)
  await expect(page.getByTestId('site-open-notes')).toHaveText('📝 1 aperta')
})

test('a site on another origin: no path, + still works; an unknown id says so', async ({ page }) => {
  // Never reaches the network.
  await page.route('https://preview.example.org/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><h1>Altrove</h1>' }),
  )
  await page.goto('#/siti')
  await page.getByRole('button', { name: '+ Aggiungi sito' }).click()
  await page.getByLabel('Indirizzo del sito').fill('preview.example.org')
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await page.getByRole('link', { name: 'Anteprima di preview.example.org' }).click()
  await expect(page.getByTestId('preview-path')).toHaveText('altro dominio: pagina non leggibile')
  await page.getByRole('button', { name: 'Nuova modifica o idea' }).click()
  const sheet = page.getByRole('dialog', { name: 'Nuova modifica o idea' })
  await expect(sheet.getByLabel('Pagina (facoltativa)')).toHaveValue('')
  await sheet.getByLabel('Testo').fill('Testo più leggibile')
  await sheet.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByRole('button', { name: 'Modifiche e idee (1 aperta)' })).toBeVisible()

  await page.goto('#/siti/non-esiste/anteprima')
  await expect(page.getByText('Sito non trovato')).toBeVisible()
})
