// The gate. `npm run deploy` stops if any line fails. Each group in scripts/checks is its own process, four at a time.
// Timing checks run alone afterwards, so other groups can't slow them down. `npm run qa -- home cv` runs only those groups.
import { spawn } from 'node:child_process';
const SHARED = ['sizes', 'fit-small', 'fit-mid', 'fit-large', 'home', 'cv', 'motion', 'phone', 'keyboard', 'features', 'a11y', 'fallback', 'browsers', 'build', 'wording', 'clock', 'inspect', 'trip', 'dash', 'landscape', 'react'];
const ALONE = ['hover', 'slow-cpu', 'lighthouse'];
const only = process.argv.slice(2), unknown = only.filter((n) => ![...SHARED, ...ALONE].includes(n));
if (unknown.length) { console.error('No such group: ' + unknown.join(', ')); process.exit(1); }
const want = (l) => l.filter((n) => !only.length || only.includes(n));
let pass = 0, fail = 0;
const run = (name) => new Promise((end) => {
  let out = ''; const t = Date.now(), c = spawn(process.execPath, [`scripts/checks/${name}.mjs`], { stdio: ['ignore', 'pipe', 'pipe'] });
  const kill = setTimeout(() => c.kill(), 240000);
  c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d));
  c.on('close', (code) => { clearTimeout(kill); const p = (out.match(/^PASS/gm) || []).length; let f = (out.match(/^FAIL/gm) || []).length;
    if (code !== 0 && !f) { f = 1; out += `FAIL  ${name}: the group did not finish (exit ${code})\n`; } // a crash is a failure, never a skip
    pass += p; fail += f; console.log(`\n${name}  (${Math.round((Date.now() - t) / 1000)}s)\n${out.trim()}`); end(); });
});
const queue = want(SHARED); await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length) await run(queue.shift()); }));
for (const n of want(ALONE)) await run(n);
console.log(fail ? `\n${fail} check(s) failed, ${pass} passed. Nothing should be deployed.` : `\nAll checks passed. ${pass} of ${pass}.`); process.exit(fail ? 1 : 0);
