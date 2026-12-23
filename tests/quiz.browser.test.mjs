// Whole quiz sessions in a real browser, with a simulated voice and microphone.
// Setup: npm install playwright && npx playwright install chromium
// Run from the project folder: npm run test:browser
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const DECK = '#flashcards\n\nCapital of France?::Paris\n\nSky color?::Blue\n\nTwo plus two?::4';
let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser?.close());

// Runs a session where the "user" says each reply in turn. Returns everything the page spoke.
async function session(mode, replies) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(replies => {
    window.spoken = []; window.replies = replies;
    Object.defineProperty(window, 'speechSynthesis', { value: {
      speak(u) { spoken.push(u.text.trim()); setTimeout(() => u.onend?.(), 10); }, cancel() {} } });
    window.SpeechSynthesisUtterance = function (text) { this.text = text; };
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() { this.t = setTimeout(() => { const r = window.replies.shift(); if (r) this.onresult?.({ results: [[{ transcript: r }]] }); }, 30); }
      abort() { clearTimeout(this.t); }
    };
  }, replies);
  await page.goto(new URL('../index.html', import.meta.url).href);
  await page.fill('#deck', DECK);
  await page.check(`input[value=${mode}]`);
  await page.uncheck('#shuffle');
  await page.$eval('#pause', e => { e.value = 1; e.oninput(); });
  await page.click('#start');
  await page.waitForSelector('#quiz:not([hidden])');
  await page.waitForSelector('#setup:not([hidden])', { timeout: 30000 });
  const out = await page.evaluate(() => ({ spoken: spoken.join(' '), left: replies.length, width: document.documentElement.scrollWidth }));
  await page.close();
  assert.deepEqual(errors, []);
  assert.equal(out.left, 0, 'every reply was used');
  assert.ok(out.width <= 390, 'no sideways scroll on a phone');
  return out.spoken;
}

test('free answer: repeat, a miss, "count it" and a review round', async () => {
  const s = await session('open', ['paris', 'repeat', 'wrong thing', 'count it', 'blue', 'four', 'no']);
  assert.match(s, /Sky color\? Sky color\?/);
  assert.match(s, /Not quite\. It's: Blue/);
  assert.match(s, /Counted\./);
  assert.match(s, /You got 2 of 3\. Let's go over the one you missed\. Two plus two\? Right\. You got 1 of 1\. All done\./);
});
test('multiple choice: reads the options and asks again when it hears neither', async () => {
  const s = await session('choice', ['paris', 'banana', 'blue', 'four', 'no']);
  assert.match(s, /1: .+ ; 2: .+ ; 3: /);
  assert.match(s, /I heard: banana\. Say a number from 1 to 3\./);
  assert.match(s, /You got 3 of 3\. All done\./);
});
test('switching modes by voice takes effect on the next card', async () => {
  const s = await session('choice', ['free answer', 'paris', 'multiple choice', 'blue', 'four', 'no']);
  assert.match(s, /Free answer from the next card\. Capital of France\? 1: /);
  assert.match(s, /Right\. Sky color\? Multiple choice from the next card\./);
  assert.match(s, /Two plus two\? 1: /);
  assert.match(s, /You got 3 of 3\./);
});
test('going again: yes restarts the whole deck, no ends it', async () => {
  const s = await session('open', ['paris', 'blue', 'four', 'yes please', 'paris', 'blue', 'four', 'no thanks']);
  assert.equal(s.match(/Capital of France\?/g).length, 2);
  assert.equal(s.match(/You got 3 of 3\. All done\. Do you want to go again\?/g).length, 2);
  assert.match(s, /Okay, stopping\.$/);
});
test('going again: an unclear answer is asked once more', async () => {
  const s = await session('open', ['paris', 'blue', 'four', 'banana', 'nope']);
  assert.equal(s.match(/Do you want to go again\?/g).length, 2);
});
