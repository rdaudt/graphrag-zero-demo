// Christmas theme, off by default. Purely decorative: it changes nothing about retrieval or the steps.
// Inlined into public/index.html after tour.js.
// A faded North Pole behind the graph, drawn here so that no image files are needed. The landscape
// stretches to the graph area; the pole keeps its shape in the bottom right corner, out of the way.
const picture=(box,attrs,shapes)=>'url("data:image/svg+xml,'+encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" ${attrs}>${shapes}</svg>`)+'")';
const pine=(x,y,h)=>`<path d="M${x} ${y-h}l${h*.28} ${h*.5}h${-h*.12}l${h*.24} ${h*.5}h${-h*.8}l${h*.24} ${-h*.5}h${-h*.12}z"/>`;
const landscape=picture('0 0 1200 300','preserveAspectRatio="none"',`
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#dbe9f8"/><stop offset="1" stop-color="#f8fbff"/></linearGradient></defs>
  <rect width="1200" height="300" fill="url(#sky)"/>
  <path d="M0 70C200 10 330 100 520 55S880 5 1200 60" fill="none" stroke="#9fe0c4" stroke-width="28" opacity=".22"/>
  <path d="M0 235C160 190 300 250 480 222S820 185 960 230s180 0 240-12V300H0z" fill="#e3eefa"/>
  <g fill="#c3d8d2">${[[60,258,46],[92,262,32],[128,256,38],[410,250,30],[438,254,40],[770,240,34],[800,246,26]].map(t=>pine(...t)).join('')}</g>
  <path d="M0 268C220 236 360 292 640 262s380 4 560-14V300H0z" fill="#f1f7fd"/>`);
const pole=picture('0 0 90 140','',`<g opacity=".5">
  <ellipse cx="45" cy="132" rx="40" ry="8" fill="#d5e4f4"/>
  <rect x="39" y="28" width="12" height="104" rx="3" fill="#fff" stroke="#c9777c"/>
  <path d="M39 44l12-10v12L39 56zM39 70l12-10v12L39 82zM39 96l12-10v12l-12 10zM39 122l12-10v12l-6 6h-6z" fill="#d9646b"/>
  <circle cx="45" cy="20" r="10" fill="#e6bd52"/>
  <path d="M12 52h62l8 9-8 9H12z" fill="#b98d5f"/>
  <text x="45" y="65" font-family="system-ui,sans-serif" font-size="9" font-weight="700" text-anchor="middle" fill="#fff">NORTH POLE</text></g>`);
document.head.insertAdjacentHTML('beforeend',`<style>
  body.xmas #svg{background:${pole} right 2% bottom 4px/auto 46% no-repeat,${landscape} center/100% 100% no-repeat}
  #title #xmas{margin-left:auto;display:flex;align-items:center;gap:8px}#title #showarch,#title #showprod{margin-left:0}
  #xmas i{width:30px;height:16px;border-radius:8px;background:#8c959f;position:relative}
  #xmas i::after{content:'';position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:left .15s}
  #xmas[aria-checked=true] i{background:#c62828}#xmas[aria-checked=true] i::after{left:16px}
  #holly,.deco{display:none}
  #snow{position:fixed;z-index:4;pointer-events:none}

  body.xmas #holly{display:block}
  body.xmas #title{background:#14532d;color:#fff;border-bottom:8px solid transparent;
    border-image:repeating-linear-gradient(90deg,#c62828 0 18px,#e0b23c 18px 36px,#2e7d32 36px 54px) 8}
  body.xmas #controls button:not(:disabled){border:1px solid #14532d;border-radius:6px;background:#f1f8f2;color:#14532d}
  body.xmas #controls #guide{background:#c62828;border-color:#c62828;color:#fff}

  /* links become garland; the ones being walked turn gold */
  body.xmas line{stroke:#aecfb4}
  body.xmas line.walk{stroke:#c99700}

  /* each node keeps its circle (community colour and status ring) and gains a cap, loop and glint */
  body.xmas g circle{r:8px}
  body.xmas g[class]:not([class='']) circle{r:12px}
  body.xmas .deco{display:inline;pointer-events:none}
  body.xmas g[class]:not([class='']) .deco{transform:scale(1.5)}
</style>`);
$('showarch').insertAdjacentHTML('beforebegin','<button id="xmas" role="switch" aria-checked="false">Christmas<i></i></button>');
$('title').insertAdjacentHTML('afterbegin',`<svg id="holly" viewBox="0 0 40 30" style="width:40px;height:30px" aria-hidden="true">
  <g fill="#7cc47f"><path d="M19 17C14 4 6 3 0 8c5 1 3 5 7 6-2 2-2 5 0 8 4-4 8-2 12-5z"/><path d="M21 17C26 4 34 3 40 8c-5 1-3 5-7 6 2 2 2 5 0 8-4-4-8-2-12-5z"/></g>
  <g fill="#e53935"><circle cx="18" cy="18" r="2.6"/><circle cx="23" cy="18" r="2.6"/><circle cx="20.500" cy="14.500" r="2.6"/></g>
</svg>`);
document.body.insertAdjacentHTML('beforeend','<canvas id="snow" aria-hidden="true"></canvas>');

function decorate(){
  for(const n of Object.values(nodes)){
    const deco=make('g',n.g,{class:'deco'});
    make('path',deco,{d:'M -2 -11 C -4 -17 4 -17 2 -11',fill:'none',stroke:'#8d7526','stroke-width':1.200});
    make('rect',deco,{x:-3.500,y:-11.500,width:7,height:4,rx:1,fill:'#d4af37',stroke:'#8d7526','stroke-width':.600});
    make('ellipse',deco,{cx:-2.800,cy:-3,rx:2.400,ry:1.500,fill:'#fff',opacity:.850,transform:'rotate(-40 -2.800 -3)'});
  }
}
// the nodes are created when the graph step plays, after this script has run
const buildGraph=on.graph;
on.graph=e=>{buildGraph(e);decorate()};

// light snow: not drawn during the guided run, and never for people who ask for reduced motion
const calm=matchMedia('(prefers-reduced-motion: reduce)');
let flakes=[],snowing=false;
function snow(){
  const canvas=$('snow'),pen=canvas.getContext('2d');
  // lie exactly over the graph area, and stay under the sticky header when the page scrolls
  const area=$('svg').getBoundingClientRect(),width=Math.round(area.width),height=Math.round(area.height);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  Object.assign(canvas.style,{left:area.left+'px',top:area.top+'px',width:width+'px',height:height+'px',
    clipPath:'inset('+Math.max(0,$('top').getBoundingClientRect().bottom-area.top)+'px 0 0 0)'});
  pen.clearRect(0,0,canvas.width,canvas.height);
  if(!document.body.classList.contains('xmas')){snowing=false;return}
  if(!touring&&!calm.matches){
    pen.fillStyle='rgba(126,170,218,.55)';  // blue-grey, so it shows on white
    for(const f of flakes){
      f.y=(f.y+f.speed)%1;
      pen.beginPath();pen.arc((f.x+.010*Math.sin(f.y*20))*canvas.width,f.y*canvas.height,f.size,0,7);pen.fill();
    }
  }
  requestAnimationFrame(snow);
}
function setChristmas(isOn){
  document.body.classList.toggle('xmas',isOn);
  $('xmas').setAttribute('aria-checked',isOn);
  try{localStorage.setItem('christmas',isOn?'on':'off')}catch{}  // storage can be blocked
  if(isOn&&!snowing){
    snowing=true;
    flakes=Array.from({length:45},()=>({x:Math.random(),y:Math.random(),size:1+2*Math.random(),speed:.0006+.0009*Math.random()}));
    snow();
  }
}
$('xmas').onclick=()=>setChristmas(!document.body.classList.contains('xmas'));
try{if(localStorage.getItem('christmas')==='on')setChristmas(true)}catch{}

// Alt+W: a faded picture behind the graph in the default theme, off until asked for. It evokes preventing
// injury, fair compensation and rehabilitation. It is only downloaded the first time it is shown.
document.head.insertAdjacentHTML('beforeend',`<style>
  body.mission:not(.xmas) #svg{background:url(mission.png) center/cover no-repeat}
</style>`);
addEventListener('keydown',e=>{
  if(!e.altKey||e.ctrlKey||e.metaKey||e.code!=='KeyW')return;
  e.preventDefault();
  if(!e.repeat)document.body.classList.toggle('mission');
});
