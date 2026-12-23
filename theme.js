// Christmas theme, off by default. Purely decorative: it changes nothing about retrieval or the steps.
// Inlined into public/index.html after tour.js.
document.head.insertAdjacentHTML('beforeend',`<style>
  #title #xmas{margin-left:auto;display:flex;align-items:center;gap:8px}#title #showabout{margin-left:0}
  #xmas i{width:30px;height:16px;border-radius:8px;background:#8c959f;position:relative}
  #xmas i::after{content:'';position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:left .15s}
  #xmas[aria-checked=true] i{background:#c62828}#xmas[aria-checked=true] i::after{left:16px}
  #holly,.deco{display:none}
  #snow{position:fixed;inset:0;z-index:4;pointer-events:none}

  body.xmas #holly{display:block}
  body.xmas #title{background:#14532d;color:#fff;border-bottom:8px solid transparent;
    border-image:repeating-linear-gradient(90deg,#c62828 0 18px,#e0b23c 18px 36px,#2e7d32 36px 54px) 8}
  body.xmas #controls button:not(:disabled){border:1px solid #14532d;border-radius:6px;background:#f1f8f2;color:#14532d}
  body.xmas #controls #guide{background:#c62828;border-color:#c62828;color:#fff}

  /* links become garland; the ones being walked turn gold */
  body.xmas line{stroke:#bcd8bf}
  body.xmas line.walk{stroke:#c99700}

  /* each node keeps its circle (community colour and status ring) and gains a cap, loop and glint */
  body.xmas g circle{r:8px}
  body.xmas g[class]:not([class='']) circle{r:12px}
  body.xmas .deco{display:inline;pointer-events:none}
  body.xmas g[class]:not([class='']) .deco{transform:scale(1.5)}
</style>`);
$('showabout').insertAdjacentHTML('beforebegin','<button id="xmas" role="switch" aria-checked="false">Christmas<i></i></button>');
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
  if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight}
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
