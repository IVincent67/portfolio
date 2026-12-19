import { b, close, done, existsSync, join, ok, open, blocked, overlaps, shotDiff, readFileSync, walk, DIST } from './kit.mjs';
{ const t = walk(DIST).filter((f) => /\.(html|js|css|txt)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
  ok('privacy: no phone, Gmail address or street in the build', !/\b09\d{9}\b|@gmail\.com|Meralco Village/i.test(t)); ok('copy: no "virtual assistant"', !/virtual assistant/i.test(t)); ok('assets: CV and share image exist', existsSync(join(DIST, 'Ian-Vincent-Geyrozaga-CV.pdf')) && existsSync(join(DIST, 'share.png'))); }
await done();
