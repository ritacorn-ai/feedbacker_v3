/**
 * Full verification for live des_feedback page
 */
import { chromium } from 'playwright'

const FORM_BASE = 'https://i.transport.mos.ru/des_feedback'
const SHEETS_EXPECT =
  'https://script.google.com/macros/s/AKfycbwDqpU9purf7AqNfsVq_n48uap3CrziitBgwP-37Ws1vBxeIw7dVqYRF5o_hKC8DZfOTw/exec'

async function testDesigner(page, designer) {
  const url = `${FORM_BASE}?designer=${designer}`
  let sheetsUrl = null
  let postBody = null
  let sheetResponse = null

  page.removeAllListeners('request')
  page.removeAllListeners('response')
  page.on('request', (req) => {
    if (req.url().includes('script.google.com/macros') && req.method() === 'POST') {
      sheetsUrl = req.url().split('?')[0]
      postBody = req.postData()
    }
  })
  page.on('response', async (resp) => {
    if (resp.url().includes('script.google.com/macros') && resp.status() !== 302) {
      sheetResponse = {
        status: resp.status(),
        body: (await resp.text().catch(() => '')).slice(0, 200),
      }
    }
  })

  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForSelector('.field--task input', { timeout: 30000 })

  const title = await page.locator('h1').first().textContent().catch(() => '')
  const personName = await page.locator('h2').first().textContent().catch(() => '')

  await page.locator('.heart-btn--4').click()
  const task = String(Date.now())
  await page.locator('.field--task input').fill(task)
  const chip = page.locator('.chip-btn').first()
  if (await chip.count()) await chip.click()
  await page.locator('.btn-primary').click()

  let success = false
  try {
    await page.waitForSelector('.success-modal-card, .success-modal', { timeout: 20000 })
    success = true
  } catch {
    success = false
  }

  let payload = null
  try {
    payload = postBody ? JSON.parse(postBody) : null
  } catch {
    payload = null
  }

  return {
    designer,
    success,
    title: title?.trim(),
    personName: personName?.trim(),
    sheetsUrl,
    sheetResponse,
    payload,
    task,
  }
}

console.log('Testing', FORM_BASE)
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 900, height: 900 } })

const margarita = await testDesigner(page, 'margarita')
const darya = await testDesigner(page, 'darya')

await browser.close()

console.log('\n--- margarita ---')
console.log(JSON.stringify(margarita, null, 2))
console.log('\n--- darya (graph team) ---')
console.log(JSON.stringify(darya, null, 2))

const checks = []
checks.push(['margarita success modal', margarita.success])
checks.push(['darya success modal', darya.success])
checks.push(['sheets url matches block 01', margarita.sheetsUrl === SHEETS_EXPECT])
checks.push(['POST Name present', !!margarita.payload?.Name])
checks.push(['POST Mark numeric', typeof margarita.payload?.Mark === 'number'])
checks.push(['POST sent format', /^\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}$/.test(margarita.payload?.sent || '')])
checks.push(['POST Project filled', margarita.payload?.Project === margarita.task])
checks.push(['rate screen title', margarita.title?.includes('Оцените')])
checks.push(['margarita genitive', margarita.personName?.includes('Маргариты')])

console.log('\n--- checks ---')
let failed = 0
for (const [name, ok] of checks) {
  console.log(ok ? 'OK' : 'FAIL', name)
  if (!ok) failed++
}

console.log('\n--- sheets ping ---')
const ping = await fetch(SHEETS_EXPECT).then((r) => r.text())
console.log(ping)

console.log('\n--- sheet last rows ---')
const gviz =
  'https://docs.google.com/spreadsheets/d/1Zep-v3wXnR31nM9WYmxHZanhJc1ftj9HyWqXtyXRf_4/gviz/tq?tqx=out:json&sheet=Feedbacker_V3&headers=1'
const raw = await fetch(gviz).then((r) => r.text())
const json = JSON.parse(raw.match(/\{.*\}/s)[0])
console.log('E column type:', json.table.cols[4].type)
for (const r of json.table.rows.slice(-3)) {
  const c = r.c
  const val = (i) => (c[i] ? c[i].f ?? c[i].v : '')
  console.log(`Project=${val(0)} | va=${val(1)} | web=${val(5)} | sent=${JSON.stringify(c[4] || null)}`)
}

process.exit(failed > 0 ? 1 : 0)
