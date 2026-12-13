import { openChromium, origin, out } from './browser.mjs'
import { resolve } from 'node:path'
import { execFileSync as run } from 'node:child_process'
import assert from 'node:assert/strict'

const sample = resolve(out, 'digital-twin-reference.wav')
run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '1', sample])
const browser = await openChromium()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 850 } })
  const outside = []
  page.on('request', request => { if (!request.url().startsWith(origin) && !request.url().startsWith('blob:')) outside.push(request.url()) })
  await page.goto(origin + '/?page=digital-twin')
  await page.getByRole('heading', { name: 'Digital Twin Lab' }).waitFor()
  await page.locator('input[type="file"]').setInputFiles(sample)
  await page.getByRole('status').filter({ hasText: 'Loaded locally' }).waitFor()
  assert.equal(await page.getByText('digital-twin-reference.wav', { exact: true }).count(), 1)
  assert.equal(await page.getByText('audio', { exact: true }).count(), 1)
  assert.equal(await page.getByText('local only', { exact: true }).count(), 1)
  assert.deepEqual(outside, [])
  console.log('Digital Twin Lab accepts a local audio reference and makes no outside requests.')
} finally { await browser.close() }
