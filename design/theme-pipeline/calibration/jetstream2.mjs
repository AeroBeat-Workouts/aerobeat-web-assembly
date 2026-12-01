// One-off CPU calibration: runs JetStream 2 (browserbench.org) in the same headless Chromium the
// Quest 2 gate uses, with no CPU throttling, and prints the score. Compare it with the published
// Snapdragon 865 / Quest 2 scores in ../README.md ("CPU throttle rate") to pick the throttle rate.
//   node design/theme-pipeline/calibration/jetstream2.mjs [--rate N]   (--rate: measure under throttling)
import { pw, launchGpu } from '../lib.mjs';
const i = process.argv.indexOf('--rate'), rate = i > 0 ? Number(process.argv[i + 1]) : 1;
const browser = await launchGpu();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
if (rate > 1) { const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate }); }
await page.goto('https://browserbench.org/JetStream2.0/', { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => document.querySelector('#status a.button, #status .button, a.start-tests-button') || document.body.innerText.includes('Start Test'), null, { timeout: 120000 });
await page.evaluate(() => JetStream.start());
await page.waitForFunction(() => /\d/.test(document.querySelector('#result-summary .score')?.textContent ?? ''), null, { timeout: 1800000, polling: 2000 });
const score = await page.evaluate(() => document.querySelector('#result-summary .score').textContent.trim());
console.log(JSON.stringify({ benchmark: 'JetStream 2.0', throttleRate: rate, score: Number(score), ua: await page.evaluate(() => navigator.userAgent) }));
await browser.close();
