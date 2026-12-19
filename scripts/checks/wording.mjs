// The approved wording, the two PDFs, the privacy rules and the size budget.
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { DIST, done, join, ok, open, readFileSync, walk } from './kit.mjs';
// Newest first: company, role, bullets
const CV = [
  ['ReSource Pro', 'Analyst / Onboarding Specialist', ['Analyze existing workflows and convert them into one standardized procedure format', 'Improve consistency and compliance across operational procedures', 'Support smoother transitions for new employees and accounts']],
  ['MicroSourcing', 'Analyst', ['Processed high-volume data entries with 99% accuracy', 'Evaluated business processes to identify inefficiencies', 'Trained and audited agents to verify compliance', 'Supported cross-departmental operations under tight deadlines']],
  ['Infosys', 'Process Specialist / Contact Center Team Lead', ['Managed daily operations, monitored KPIs and checked process compliance', 'Coached and developed team members and resolved escalations', 'Improved performance while maintaining service and quality standards']],
  ['Cognizant', 'Senior Process Executive / Trainer', ['Managed personal insurance accounts across auto, home and property portfolios', 'Coached teams to deliver customer interactions aligned with company goals', 'Taught methods for strengthening customer trust and improving retention']],
  ['Concentrix', 'Subject Matter Expert / Assistant Team Leader / Trainer', ['Led and mentored a team focused on resolving customer queries on the first call', 'Trained prospective team leads for Sprint/T-Mobile', 'Provided hands-on guidance to raise team performance and service quality']],
  ['Sitel', 'Retention / Email / Chat Agent', ['Managed nationwide news distribution and addressed reader feedback directly', 'Built customer trust through clear communication and responsive support, contributing to improved retention']],
];
const SUMMARY = 'Analyst and onboarding specialist with BPO experience since 2018 in customer support, personal insurance, training, team leadership and process documentation. Trained agents and prospective team leads, monitored KPIs, and processed high-volume data entries with 99% accuracy.';
const SKILLS = [
  ['Team supervision', 'I supervised teams and managed performance, first as an assistant team leader, then as a contact center team lead.'],
  ['Coaching and mentoring', 'I developed agents and trained prospective team leads.'],
  ['Hitting KPIs', 'I monitored the numbers and motivated teams to reach them.'],
  ['Procedure conversion', 'I convert non-standard procedures into one standard format.'],
  ['Communication', 'I worked through email, chat and training.'],
  ['Adaptability', 'I worked to tight deadlines across departments.'],
  ['Problem-solving', 'I handled escalations and looked for inefficiencies.'],
  ['Insurance knowledge', 'I know how personal and commercial insurance work.'],
];
const SKILL_TALK = SKILLS.map((s) => s[1]);
// The site's own lines per job, newest first (the boards show these, not the CV bullets)
const TALK = [
  'This is where I am now. I analyze existing workflows and convert them into one standard procedure.', 'I improve consistency and compliance.', 'I help new employees and accounts settle in.',
  'I processed high-volume data entries with 99% accuracy.', 'I evaluated processes to find inefficiencies.', 'I trained and audited agents for compliance.', 'I supported other departments on tight deadlines.',
  'I managed daily operations, monitored KPIs and checked process compliance.', 'I coached and developed the team, and I handled escalations.', 'I improved performance while keeping service and quality standards up.',
  'I managed personal insurance accounts for auto, home and property.', 'I coached teams on customer interactions that matched company goals.', 'I taught ways to strengthen customer trust and improve retention.',
  'I led and mentored a team that worked to solve queries on the first call.', 'I trained prospective team leads for Sprint/T-Mobile.', "I gave hands-on guidance to raise the team's performance and service quality.",
  'My first stop. I managed nationwide news distribution and dealt with reader feedback directly.', 'I built trust through clear communication and responsive support, which helped retention.',
];
const HOME = [
  "Call me Vince. I've worked at six companies since 2018 as an agent, trainer, team lead and analyst. Today I turn existing workflows into one standard procedure.", 'Start the drive', 'My 60-second version', 'View my CV', 'Six stops, one road', 'This is my route so far. Scroll, swipe or hold the gas.',
  "I've been in BPO since", 'Companies on my route', 'My data entry accuracy at MicroSourcing', 'What I do, and where I learned it on the job', 'Where I used it',
  ...SKILLS.flat(),
  'Fix my procedure', 'This is close to what I do at work. Five steps, all out of order. Put them right.', "What I'm looking for", 'An organization that recognizes hard work and trusts me with responsibility and challenge.',
  'Flag me down', "Write me a short message and I'll reply by email.", 'Find me on LinkedIn', 'Read my full CV', "Got it. I'll reply by email.", 'Message sent',
  "Hi, I'm Ian Vincent Geyrozaga. Call me Vince. I'm an analyst and onboarding specialist at ReSource Pro, and I've worked in BPO since 2018: customer support, personal insurance, training, team leadership and process work. At Infosys I managed daily operations and monitored KPIs. At MicroSourcing I processed high-volume data entries with 99% accuracy. I have a BS in Office Administration, major in Medical Transcription, from the Polytechnic University of the Philippines. I speak English and Filipino.",
];
const JOB = CV.flatMap(([c, r, l]) => [c, r, ...l]), BULLETS = CV.flatMap((j) => j[2]);
const flat = (s) => s.replace(/[’‘]/g, "'").replace(/\s+/g, ' '), miss = (t, l) => l.filter((x) => !t.includes(flat(x)));
// All words on the page, hidden panels and dialogs included
const text = async (path) => { const p = await open(path); const t = flat(await p.evaluate(() => [...document.body.querySelectorAll('*')].filter((e) => !e.closest('script,style')).flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent)).join(' '))); await p.context().close(); return t; };
const home = await text('/'), cv = await text('/cv/'), plain = await text('/cv/plain/');
{ const m = miss(home, [...HOME, ...CV.flatMap(([c, r]) => [c, r]), ...TALK]); ok('wording: home matches the approved text', !m.length, m); }
for (const [n, t] of [['CV', cv], ['plain CV', plain]]) { const m = miss(t, [SUMMARY, ...JOB]); ok(`wording: ${n} matches the approved text`, !m.length, m); }
const nope = await text('/nope'), miss404 = [...miss(home, SKILL_TALK), ...miss(nope, ['Wrong turn.', "I don't have a page on this road."])];
ok('wording: no he, his, him or "Ian will" on the home or 404 page', !/\b(he|his|him)\b|Ian will/i.test(home + ' ' + nope));
ok('wording: every skill line and the 404 text are in the build', !miss404.length, miss404);
const files = walk(DIST), own = files.filter((f) => /\.(html|js|css|txt|svg)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
ok('wording: no em dash in any page or script', !/\u2014|&mdash;|\\u2014/.test(own));
ok('wording: en dashes only in CV date ranges', !/\u2013/.test(home) && !(cv + plain).replace(/[A-Z][a-z]{2} \d{4} \u2013 ([A-Z][a-z]{2} \d{4}|Present)/g, '').includes('\u2013'));
ok('wording: no exclamation marks on the pages', !/!/.test(home + cv + plain)); ok('wording: "Present" for the current job on both CVs', [cv, plain].every((t) => /Mar 2026 \u2013 Present/.test(t)));

// The CV files are approved as they are. A changed byte means they were regenerated: restore them, or approve a new CV and update these.
{ const sha = { 'Ian-Vincent-Geyrozaga-CV.pdf': '56beb4d6095bc394eeabe745b397dcbbfa56301438e896c37c2acd8809b39868', 'Ian-Vincent-Geyrozaga-CV-Plain.pdf': '84419484d15b607db2dd677c30b3febb129350351f1bc9b2b7e8162a943705ba' }; for (const [f, h] of Object.entries(sha)) ok(`PDF: ${f} is unchanged`, createHash('sha256').update(readFileSync(join(DIST, f))).digest('hex') === h); }
const pdf = (f, ...a) => execFileSync('pdftotext', ['-enc', 'UTF-8', ...a, join(DIST, f), '-'], { encoding: 'utf8' }), A = 'Ian-Vincent-Geyrozaga-CV.pdf', B = 'Ian-Vincent-Geyrozaga-CV-Plain.pdf', pages = (pdf(A).match(/\f/g) || []).length;
const lost = (t, l) => { let i = -1; return l.filter((x) => { const k = t.indexOf(flat(x), i + 1); if (k < 0) return true; i = k; return false; }); }; // strings missing or out of order
ok('PDF: the designed CV is one page', pages === 1, pages); for (const f of [A, B]) { const m = miss(flat(pdf(f)), [SUMMARY, ...BULLETS]); ok(`PDF: ${f} has the summary and every bullet`, !m.length, m); }
{ const t = flat(pdf(B)), x = t.indexOf('Experience '), h = lost(t, ['Summary', 'Experience', 'Skills', 'Education', 'Languages']), m = lost(t.slice(Math.max(0, x)), CV.flatMap(([c, , l]) => [c, ...l])); ok('PDF: plain headings are standard and in order', !h.length, h); ok('PDF: plain text keeps every job and its bullets in order', x > 0 && !m.length, m); }
const all = own + pdf(A) + pdf(B);
ok('wording: the CV and both PDFs use no first person "I" or "my"', ![cv, plain, pdf(A), pdf(B)].some((t) => /\b(i|my)\b/i.test(t)));
ok('privacy: nothing private in pages, scripts or PDFs', !/(\+63|\b0)9\d{2}[ -]?\d{3}[ -]?\d{4}\b|[\w.+-]+@(gmail|yahoo|outlook|hotmail)\.|Meralco/i.test(all)); ok('wording: no "virtual assistant" in pages or PDFs', !/virtual assistant/i.test(all)); ok('build: the device preview page is not published', !files.some((f) => /devices/i.test(f)));
const gz = (re) => files.filter((f) => re.test(f)).reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0) / 1024, js = gz(/\.js$/) - gz(/trip[^/\\]*\.js$/), game = gz(/trip[^/\\]*\.js$/), css = gz(/\.css$/), html = readFileSync(join(DIST, 'index.html'), 'utf8');
const pre = [...html.matchAll(/<link[^>]+rel="preload"[^>]*>/g)].map((m) => m[0].match(/href="([^"]+)"/)[1]), font = pre.reduce((n, f) => n + readFileSync(join(DIST, f)).length, 0) / 1024; // woff2 is already compressed
console.log(`      gzipped: JavaScript ${js.toFixed(1)} KB, game chunk ${game.toFixed(1)} KB, CSS ${css.toFixed(1)} KB (every file counted), fonts ${font.toFixed(1)} KB`); ok('budget: JavaScript within 58 KB (the game chunk counted apart)', js <= 58, js); ok('budget: game chunk within 20 KB', game <= 20, game); ok('budget: CSS within 14 KB', css <= 14, css); ok('budget: two fonts preloaded, within 95 KB', pre.length === 2 && font <= 95, [pre, font]);
await done();
