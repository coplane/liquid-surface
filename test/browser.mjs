import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build, preview } from 'vite'

let server, browser, page
before(async () => {
  await build({ root: 'example', logLevel: 'warn', build: { chunkSizeWarningLimit: 1800 } })
  server = await preview({ root: 'example', preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch()
  page = await browser.newPage()
  page.setDefaultTimeout(5000)
  page.on('pageerror', (error) => console.error(error))
  page.on('console', (log) => {
    if (log.type() === 'error') console.error(log.text())
  })
  await page.goto(server.resolvedUrls.local[0])
})
after(async () => {
  await browser?.close()
  await server?.close()
})
async function run(source) {
  await page.getByRole('textbox').fill(source)
  await page.getByRole('button', { name: 'Run', exact: true }).click()
}
test('real worker handles TSX, state, host re-renders and asynchronous actions', async () => {
  try {
    await page.locator('article').getByText('Plan a sprint').waitFor()
    const buttons = page.getByRole('checkbox')
    await buttons.nth(0).click()
    await buttons.nth(1).click()
    await page.locator('article').getByText('8 of 8 points allocated').waitFor()
    await page.locator('article').getByText('Save plan', { exact: true }).click()
    await page.locator('article').getByText('Saved 2 issues.').waitFor()
    assert.equal(await page.locator('aside > code').textContent(), 'ENG-34 · ENG-38')
    await buttons.nth(2).click()
    await page.locator('article').getByText('Over capacity').waitFor()
    assert.ok(await page.locator('article').getByText('Save plan', { exact: true }).isDisabled())
  } catch (e) {
    console.error(await page.locator('.preview').innerText())
    throw e
  }
})
test('local components and fragments compose, browser globals remain unavailable', async () => {
  await run(`
 function Status({value}) { return <Text>{value}</Text> }
 function render() {
   return <><Heading>Runtime</Heading><Status value={[typeof document,typeof fetch,typeof postMessage].join(',')}/></>
 }`)
  await page.locator('article').getByText('undefined,undefined,undefined').waitFor()
})
test('a rejected event leaves the view usable, rerunning replaces the session', async () => {
  await run(`let n=0
 function increment(){if (++n === 1) throw new Error("Try again")}
 function render(){return <Button onClick={increment}>Count {n}</Button>}`)
  await page.locator('article').getByText('Count 0').click()
  await page.locator('.error').filter({ hasText: 'Try again' }).waitFor()
  await page.locator('article').getByText('Count 0').click()
  await page.locator('article').getByText('Count 2').waitFor()
  await run('function render() {return <div/>}')
  await page.getByRole('alert').waitFor()
  await run('function render(){return <Heading>Recovered</Heading>}')
  await page.locator('article').getByText('Recovered').waitFor()
})

test('the host refuses invalid action arguments and keeps private errors out of the guest', async () => {
  await run(`
    let message = ""
    try {
      await actions.plan({ids: ["ENG-34","ENG-38","ENG-43"]})
    } catch (error) {
      message = error.message
    }
    function render(){return <Text>{message}</Text>}
  `)
  await page.locator('article').getByText('Action failed: plan').waitFor()
  await page.locator('.error').filter({ hasText: 'Sprint capacity exceeded' }).waitFor()
})

test('the calculator links to its editable script and runs changes in a separate view', async () => {
  const demo = page.getByRole('figure')
  await demo.getByRole('button', { name: 'Decrease team seats' }).click()
  await demo.getByText('$60').waitFor()
  await demo.getByRole('button', { name: 'How it runs' }).click()
  await demo.getByRole('link', { name: /Web Worker/ }).waitFor()
  await demo.getByRole('button', { name: 'How it’s built' }).click()
  await demo.getByText('$60').waitFor()
  await demo.getByRole('button', { name: 'Increase team seats' }).click()
  await demo.getByText('$68').waitFor()
  await demo.getByRole('link', { name: /View full code/ }).click()
  const example = await page.locator('#example-source pre').textContent()
  await page.getByRole('link', { name: 'Edit in playground' }).click()
  assert.equal(await page.getByRole('textbox').inputValue(), example)
  await run(example.replace('extra * 8', 'extra * 10'))
  await page.locator('article').getByText('$70').waitFor()
  await demo.getByText('$68').waitFor()
})
