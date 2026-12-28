// Browser checks for every screen and the gallery.
// Run: npm install && npx playwright install chromium && npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const formScreens = ['orbit', 'glass', 'ledger', 'terminal', 'monsoon', 'kasavu', 'poster', 'night-ride'];

let server, browser, base;

before(async () => {
  server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404); res.end('not found');
    }
  });
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : {});
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function open(path, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base + path);
  return { page, context, errors };
}

async function noSeriousA11y(page, name) {
  const result = await new AxeBuilder({ page }).disableRules(['region']).analyze();
  const bad = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  assert.deepEqual(bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`), [], `${name} has accessibility problems`);
}

for (const name of formScreens) {
  test(`${name}: sign in and sign up behave`, async () => {
    const { page, context, errors } = await open(`/screens/${name}.html`);

    // Empty form: both fields flagged, focus goes to email
    await page.click('button[type="submit"]');
    assert.equal(await page.getAttribute('#email', 'aria-invalid'), 'true');
    assert.equal(await page.getAttribute('#password', 'aria-invalid'), 'true');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'email');
    assert.match(await page.textContent('#email-error'), /email/i);

    // Bad email gets a fix-it message; typing a good one clears it
    await page.fill('#email', 'name@');
    await page.click('button[type="submit"]');
    assert.match(await page.textContent('#email-error'), /name@example\.com/);
    await page.fill('#email', 'asha@example.com');
    assert.equal(await page.getAttribute('#email', 'aria-invalid'), null);

    // Show and hide password
    await page.fill('#password', 'monsoon-rains');
    await page.click('[data-reveal]');
    assert.equal(await page.getAttribute('#password', 'type'), 'text');
    assert.equal(await page.getAttribute('[data-reveal]', 'aria-pressed'), 'true');
    await page.click('[data-reveal]');
    assert.equal(await page.getAttribute('#password', 'type'), 'password');

    // Valid sign in shows the success message
    await page.click('button[type="submit"]');
    await page.waitForSelector('[data-done]:not([hidden])');
    assert.match(await page.textContent('[data-done]'), /signed in/i);

    // Sign up mode adds a name field and asks for a new password
    await page.click('[data-mode-switch="signup"]:visible');
    assert.equal(await page.isVisible('#name'), true);
    assert.equal(await page.getAttribute('#password', 'autocomplete'), 'new-password');
    assert.equal(await page.isVisible('.forgot'), false);
    await page.fill('#password', 'short');
    await page.click('button[type="submit"]');
    assert.equal(await page.getAttribute('#name', 'aria-invalid'), 'true');
    assert.match(await page.textContent('#password-error'), /8 characters/);

    // Back to sign in hides the name field again
    await page.click('[data-mode-switch="signin"]:visible');
    assert.equal(await page.isVisible('#name'), false);
    assert.equal(await page.isDisabled('#name'), true);

    await page.reload();
    await noSeriousA11y(page, name);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test(`${name}: fits a small phone and stays still with reduced motion`, async () => {
    const { page, context, errors } = await open(`/screens/${name}.html`, { viewport: { width: 360, height: 740 }, reducedMotion: 'reduce' });
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `${name} scrolls sideways by ${overflow}px`);
    const box = await page.locator('button[type="submit"]').boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= 360, 'button fits on screen');
    // With reduced motion nothing should animate: two frames a moment apart must match
    const a = await page.screenshot();
    await page.waitForTimeout(500);
    const b = await page.screenshot();
    assert.ok(a.equals(b), `${name} still moves with reduced motion`);
    assert.deepEqual(errors, []);
    await context.close();
  });
}

test('passcode: paste fills the boxes, wrong code is explained', async () => {
  const { page, context, errors } = await open('/screens/passcode.html');
  await page.click('#verify');
  assert.match(await page.textContent('#code-error'), /all 6 digits/);

  await page.focus('#boxes input');
  await page.evaluate(() => {
    const dt = new DataTransfer(); dt.setData('text', '000 000');
    document.querySelector('#boxes input').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await page.waitForFunction(() => document.getElementById('code-error').textContent.includes('doesn’t match'));
  assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('#boxes input')), true);

  // Typing moves along the boxes; Backspace goes back
  await page.keyboard.type('12');
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('#boxes input')].indexOf(document.activeElement)), 2);
  await page.keyboard.press('Backspace');
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('#boxes input')].map((b) => b.value).join('')), '1');
  await page.keyboard.type('23456');
  await page.waitForSelector('#done:not([hidden])');
  assert.equal(await page.inputValue('#code'), '123456');
  assert.equal(await page.isDisabled('#resend'), true);
  await noSeriousA11y(page, 'passcode');
  assert.deepEqual(errors, []);
  await context.close();
});

test('steps: three steps with checks at each one', async () => {
  const { page, context, errors } = await open('/screens/steps.html');
  await page.click('#next');
  assert.match(await page.textContent('#email-error'), /email/i);
  await page.fill('#email', 'asha@example.com');
  await page.click('#next');
  assert.equal(await page.textContent('#count'), 'Step 2 of 3');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'password');

  await page.fill('#password', 'aaaaaaaa');
  assert.equal(await page.getAttribute('#meter', 'data-score'), '1');
  await page.fill('#password', 'Coconut trees by the river 7');
  assert.equal(await page.getAttribute('#meter', 'data-score'), '4');
  await page.click('#next');

  await page.fill('#name', 'Asha Menon');
  await page.click('#next');
  assert.match(await page.textContent('#terms-error'), /agree/);
  await page.check('#terms');
  await page.click('#back');
  assert.equal(await page.textContent('#count'), 'Step 2 of 3');
  await page.click('#next');
  await page.click('#next');
  await page.waitForSelector('#done:not([hidden])');
  assert.match(await page.textContent('#step-title'), /Asha/);
  await noSeriousA11y(page, 'steps');
  assert.deepEqual(errors, []);
  await context.close();
});

test('gallery: pick, preview and copy a screen', async () => {
  const { page, context, errors } = await open('/#kasavu');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  assert.equal(await page.getAttribute('#frame', 'src'), 'screens/kasavu.html');
  assert.equal(await page.textContent('#screen-name'), 'Kasavu');

  await page.click('.pick[data-id="terminal"]');
  assert.equal(await page.getAttribute('#frame', 'src'), 'screens/terminal.html');
  assert.equal(await page.getAttribute('.pick[data-id="terminal"]', 'aria-pressed'), 'true');
  assert.equal(new URL(page.url()).hash, '#terminal');
  assert.equal(await page.getAttribute('#download', 'download'), 'terminal.html');

  await page.click('#copy');
  await page.waitForSelector('#toast:not([hidden])');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(copied, /<title>Sign in · Terminal<\/title>/);

  await page.click('[data-width="phone"]');
  assert.equal(await page.getAttribute('#stage', 'data-view'), 'phone');
  assert.equal(await page.locator('.pick').count(), 10);
  await noSeriousA11y(page, 'gallery');
  assert.deepEqual(errors, []);
  await context.close();
});

test('gallery fits a phone', async () => {
  const { page, context, errors } = await open('/', { viewport: { width: 360, height: 740 } });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 0, `gallery scrolls sideways by ${overflow}px`);
  assert.deepEqual(errors, []);
  await context.close();
});

test('no screen loads anything from another site', async () => {
  for (const name of [...formScreens, 'passcode', 'steps']) {
    const html = await readFile(join(root, 'screens', `${name}.html`), 'utf8');
    assert.doesNotMatch(html, /(src|href)=["']https?:/, `${name} links to another site`);
    assert.doesNotMatch(html, /@import|url\(["']?https?:/, `${name} pulls in remote CSS`);
  }
});
