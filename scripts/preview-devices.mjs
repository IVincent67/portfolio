// Local-only: shows the built site in phone, tablet and laptop frames side by side.
// Start with `npm run preview:devices` (uses dist/) or `DIST=qa/p3 node scripts/preview-devices.mjs`. Never part of dist/.
import http from 'node:http';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serve.mjs';
const DIST = process.env.DIST || 'dist', PORT = Number(process.env.PORT || process.argv[2] || 4400);
if (!existsSync(join(DIST, 'index.html'))) { console.error(`No build in ${DIST}/. Run "npm run build" first.`); process.exit(1); }
const site = await serve(), target = new URL(site.url);
const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Devices</title>
<style>
:root{--ground:#190A2E;--lift:#2B1547;--rule:#54357A;--ink:#FFF3E6;--muted:#D3C0E0;--amber:#FFB04A;--btn:#FF4F8B}
*{box-sizing:border-box;margin:0}body{background:var(--ground);color:var(--ink);font:16px/1.4 system-ui,sans-serif;min-height:100vh;display:flex;flex-direction:column}
.bar{display:flex;flex-wrap:wrap;gap:.5rem 1.6rem;align-items:center;padding:.7rem 1rem;border-bottom:1px solid var(--rule);background:var(--lift)}
.bar h1{font-size:1rem;font-weight:800;margin-right:.5rem}.grp{display:flex;align-items:center;gap:.35rem}.grp>span{color:var(--muted);font-size:.85rem;margin-right:.2rem}
button{font:inherit;font-size:.9rem;color:var(--ink);background:var(--ground);border:1px solid var(--rule);border-radius:99px;padding:.3rem .85rem;cursor:pointer}
button[aria-pressed=true]{background:var(--btn);border-color:var(--btn);color:#1B0730;font-weight:700}button:focus-visible{outline:3px solid #2FD9C8;outline-offset:2px}
.stage{flex:1;display:flex;gap:40px;justify-content:center;align-items:flex-start;padding:20px;overflow:hidden}
.dev{flex:none}.dev h2{font-size:.8rem;font-weight:600;color:var(--muted);margin-bottom:.4rem}
.box{border:2px solid var(--rule);border-radius:14px;overflow:hidden;background:#000}.box iframe{border:0;display:block;transform-origin:0 0;background:#fff}
</style></head><body>
<div class="bar"><h1>Device preview</h1>
<div class="grp" data-g="size"><span>Size</span><button data-v="360x740">360x740</button><button data-v="390x844">390x844</button><button data-v="430x932">430x932</button><button data-v="768x1024">768x1024</button><button data-v="1440x900">Laptop 1440x900</button><button data-v="all">All three</button></div>
<div class="grp"><button id="turn" type="button">Turn phone</button></div>
<div class="grp" data-g="page"><span>Page</span><button data-v="/">Home</button><button data-v="/cv/">CV</button><button data-v="/cv/plain/">Plain CV</button><button data-v="/nope">404</button></div>
<div class="grp" data-g="sky"><span>Sky</span><button data-v="sunset">Sunset</button><button data-v="day">Day</button></div>
<div class="grp" data-g="motion"><span>Motion</span><button data-v="full">On</button><button data-v="calm">Off</button></div></div>
<div class="stage" id="stage"></div>
<script>
const SIZES={all:[['Phone 390 x 844',390,844],['Tablet 820 x 1180',820,1180],['Laptop 1440 x 900',1440,900]]};
const S={page:'/',size:'390x844',turned:false,sky:localStorage.getItem('theme')==='day'?'day':'sunset',motion:localStorage.getItem('motion')==='calm'?'calm':'full'};
const GAP=40,PAD=40,stage=document.getElementById('stage');let D=[],frames=[],boxes=[];
// Turning swaps width and height of the same iframe. The page is not reloaded, so state stays.
function list(){if(S.size==='all')return SIZES.all;const[w,h]=S.size.split('x').map(Number);return[[(w<=430||h<=430?'Phone ':w>=1440?'Laptop ':'Tablet ')+(S.turned?h:w)+' x '+(S.turned?w:h),S.turned?h:w,S.turned?w:h]]}
function build(){stage.textContent='';frames=[];boxes=[];D=list();for(const[n,w,h]of D){const d=document.createElement('div');d.className='dev';d.innerHTML='<h2></h2><div class="box"><iframe title=""></iframe></div>';d.querySelector('h2').textContent=n;const f=d.querySelector('iframe');f.title=n;f.width=w;f.height=h;stage.append(d);frames.push(f);boxes.push(d.querySelector('.box'))}fit();load()}
function fit(){const sw=D.reduce((a,d)=>a+d[1],0),sh=Math.max(...D.map(d=>d[2])),top=stage.getBoundingClientRect().top;
const k=Math.min(1,(innerWidth-PAD-GAP*(D.length-1))/sw,(innerHeight-top-PAD-30)/sh);
D.forEach((d,i)=>{frames[i].style.transform='scale('+k+')';boxes[i].style.width=d[1]*k+4+'px';boxes[i].style.height=d[2]*k+4+'px'})}
function turn(){S.turned=!S.turned;if(S.size==='all')return;D=list();D.forEach((d,i)=>{frames[i].width=d[1];frames[i].height=d[2]});frames[0].closest('.dev').querySelector('h2').textContent=D[0][0];fit()}
function load(){localStorage.setItem('theme',S.sky);localStorage.setItem('motion',S.motion);sessionStorage.setItem('seen','1');frames.forEach(f=>{f.src=S.page})}
function mark(){document.querySelectorAll('.grp[data-g]').forEach(g=>g.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(S[g.dataset.g]===b.dataset.v))))}
document.querySelector('.bar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='turn'){turn();return}const g=b.closest('.grp').dataset.g;S[g]=b.dataset.v;mark();if(g==='size'){S.turned=false;build()}else load()});
addEventListener('resize',fit);mark();build();
</script></body></html>`;
const srv = http.createServer((q, r) => {
  if (q.url === '/__devices' || q.url === '/__devices/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(PAGE); return; }
  const up = http.request({ host: target.hostname, port: target.port, path: q.url, method: q.method, headers: q.headers }, (s) => { r.writeHead(s.statusCode, s.headers); s.pipe(r); });
  up.on('error', () => { r.writeHead(502); r.end('The site server is not running.'); }); q.pipe(up);
});
srv.listen(PORT, '127.0.0.1', () => console.log(`Devices: http://127.0.0.1:${PORT}/__devices  (serving ${DIST}/)`));
const stop = () => { srv.close(); site.close(); process.exit(0); }; process.on('SIGINT', stop); process.on('SIGTERM', stop);
