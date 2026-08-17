/**
 * Verify ?design= sync on picker tabs and absence on performer pages
 */
import { chromium } from 'playwright'

const BASE = process.env.FEEDBACKER_BASE || 'http://127.0.0.1:5230'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 900, height: 900 } })

await page.goto(`${BASE}/?design=graph`, { waitUntil: 'networkidle', timeout: 30000 })
await page.waitForSelector('.tab.is-active')

let url = page.url()
console.log('start:', url)
if (!url.includes('design=graph')) throw new Error('expected design=graph')

await page.locator('.tab', { hasText: 'Web' }).click()
await page.waitForTimeout(200)
url = page.url()
console.log('after web tab:', url)
if (!url.includes('design=web') || url.includes('design=graph')) {
  throw new Error('expected design=web after tab switch')
}

await page.locator('.tab', { hasText: 'Графический' }).click()
await page.waitForTimeout(200)
url = page.url()
console.log('after graph tab:', url)
if (!url.includes('design=graph')) throw new Error('expected design=graph again')

await page.goto(`${BASE}/?designer=margarita`, { waitUntil: 'networkidle', timeout: 30000 })
await page.waitForSelector('.field--task input')
url = page.url()
console.log('performer:', url)
if (url.includes('design=')) throw new Error('design= must not appear on performer page')
if (!url.includes('designer=margarita')) throw new Error('expected designer=margarita')

await page.locator('.btn-secondary', { hasText: 'Выбрать другого' }).click()
await page.waitForSelector('.tab.is-active')
url = page.url()
console.log('back to picker:', url)
if (url.includes('designer=')) throw new Error('designer= must be cleared on picker')
if (!url.includes('design=web')) throw new Error('expected design=web from margarita team')

await browser.close()
console.log('OK')
