// Charts fill their cards: no empty space on the right of a chart, on every demo page, phone to desktop.
// For each widget: its figures (the largest svg or canvas and any of at least half its size, as in small multiples or
// a row of KPI tiles) plus everything beside them (side legends, labels). A chart fails when the space on its right is
// over 8% of the card and not matched on the left (a centered round chart is fine).
// Run: npm run dev   (another terminal)   npm run chartfill     MC_BASE=http://host:port/ to point elsewhere.
// Needs Playwright with Chromium (not a dependency of this package): npm i -D playwright && npx playwright install chromium
let chromium;
try { ({ chromium } = await import(process.env.PLAYWRIGHT || 'playwright')); }
catch { console.error('chartfill: Playwright is not installed (npm i -D playwright), or set PLAYWRIGHT to its path'); process.exit(2); }
const BASE=process.env.MC_BASE||'http://localhost:5173/';
const b=await chromium.launch();const bad=[];let n=0;
for(const u of ['','selected.html','taller.html'])for(const w of [390,820,1280]){
  const p=await b.newPage({viewport:{width:w,height:900},reducedMotion:'reduce'});await p.goto(BASE+u);await p.waitForTimeout(3500);
  await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)});await p.waitForTimeout(2500);
  const r=await p.evaluate(()=>{const out=[];
    document.querySelectorAll('section.fft-widget').forEach(sec=>{const body=sec.querySelector('.fft-body')||sec;const bs=getComputedStyle(body);const br=body.getBoundingClientRect();
      const L=br.left+parseFloat(bs.paddingLeft),R=br.right-parseFloat(bs.paddingRight),iw=R-L;if(iw<150)return;
      const figs=[...body.querySelectorAll('svg,canvas')].filter(e=>!e.closest('button,.fft-sr-only')).map(e=>[e,e.getBoundingClientRect()]).filter(x=>x[1].width>60).sort((x,y)=>y[1].width*y[1].height-x[1].width*x[1].height);
      if(!figs.length)return;const [main,mr]=figs[0];
      const ma=mr.width*mr.height,peers=figs.filter(x=>x[1].width*x[1].height>=0.5*ma).map(x=>x[0]);
      const parts=peers.flatMap(f=>f.tagName==='canvas'?[f]:[...f.querySelectorAll('rect,path,circle,line,polyline,polygon,text,ellipse')]);
      const beside=[...body.querySelectorAll('*')].filter(x=>!peers.some(f=>f.contains(x))&&!x.closest('.fft-sr-only')&&x.children.length===0&&!x.closest('svg')).filter(x=>{const q=x.getBoundingClientRect();const cy=q.top+q.height/2;return q.width>0&&q.height>0&&peers.some(f=>{const fr=f.getBoundingClientRect();return cy>fr.top&&cy<fr.bottom})});
      let l=1e9,rr=-1e9;parts.concat(beside).forEach(x=>{const q=x.getBoundingClientRect();if(q.width<=0&&q.height<=0)return;l=Math.min(l,q.left);rr=Math.max(rr,q.right)});
      if(rr<0)return;const lg=Math.max(0,l-L),rg=Math.max(0,R-rr);
      out.push({id:sec.querySelector('h2,h3,.fft-title')?.textContent?.slice(0,40)||'?',iw:Math.round(iw),lg:Math.round(lg),rg:Math.round(rg),kind:main.getAttribute('class')||main.tagName})});return out});
  for(const c of r){n++;if(c.rg>0.08*c.iw&&c.rg>c.lg+0.06*c.iw)bad.push((u||'index')+' @'+w+': '+c.id+' ['+c.kind+'] right gap '+c.rg+'px of '+c.iw+' (left '+c.lg+')')}
  await p.close()}
await b.close();console.log('charts measured: '+n+'\n'+(bad.length?bad.join('\n'):'none with right whitespace'));
console.log(bad.length?'chartfill: FAIL':'chartfill: ok');process.exit(bad.length?1:0);
