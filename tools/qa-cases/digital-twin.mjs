import { openChromium, origin, out } from './browser.mjs'
import { resolve } from 'node:path'
import { stat } from 'node:fs/promises'
import { execFileSync as run } from 'node:child_process'
import assert from 'node:assert/strict'

const sample = resolve(out, 'digital-twin-reference.wav')
run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '1', sample])
const browser = await openChromium()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 850 }, acceptDownloads: true })
  const outside = []
  page.on('request', request => { if (!request.url().startsWith(origin) && !request.url().startsWith('blob:')) outside.push(request.url()) })
  await page.goto(origin + '/?page=digital-twin')
  await page.getByRole('heading', { name: 'Digital Twin Lab' }).waitFor()
  await page.locator('input[type="file"]').setInputFiles(sample)
  await page.getByRole('status').filter({ hasText: 'Saved' }).waitFor()
  await page.getByText('digital-twin-reference.wav', { exact: true }).first().waitFor()
  await page.getByRole('button', { name: 'PREVIEW' }).click()
  await page.locator('audio').waitFor()
  await page.reload()
  await page.getByRole('button', { name: 'PREVIEW' }).waitFor()
  await page.getByRole('button', { name: 'PREVIEW' }).click()
  await page.locator('audio').waitFor()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'DOWNLOAD' }).click()
  ])
  assert.equal(download.suggestedFilename(), 'digital-twin-reference.wav')
  const backup = resolve(out, 'downloaded-digital-twin-reference.wav')
  await download.saveAs(backup)
  assert.ok((await stat(backup)).size > 0)
  page.on('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'REMOVE' }).click()
  await page.getByText('No saved references in this browser yet.').waitFor()
  assert.deepEqual(outside, [])
  console.log('Digital Twin Lab persists, previews, downloads a backup, and removes a synthetic audio reference locally with no outside requests.')
} finally { await browser.close() }
