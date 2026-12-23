// Guided run: walks through the same steps as "Next step", pointing at what changed and explaining it.
// Inlined into public/index.html after interactive.js, whose step player it drives.
document.head.insertAdjacentHTML('beforeend',`<style>
  #guide{background:#0969da;color:#fff;border:1px solid #0969da}
  #blocker{position:fixed;inset:0;z-index:5}
  #spot{position:fixed;z-index:6;pointer-events:none;border:2px solid #0969da;border-radius:10px;box-shadow:0 0 0 200vmax rgba(27,31,36,.38)}
  #callout{position:fixed;z-index:7;box-sizing:border-box;width:360px;max-width:calc(100vw - 16px);background:#fff;border:2px solid #0969da;border-radius:10px;box-shadow:0 8px 24px rgba(27,31,36,.3);font-size:14px;line-height:1.45}
  #callout .body{padding:10px 14px;max-height:42vh;overflow:auto}
  #callout h4{margin:0 0 4px;font-size:15px;display:flex;justify-content:space-between;gap:10px}
  #callout h4 small{font-weight:400;color:#57606a;white-space:nowrap}
  #callout p{margin:6px 0}#callout .chunk{padding:5px 8px;background:#f6f8fa;border-left:3px solid #8c959f;font-size:13px}
  #callout .buttons{display:flex;gap:8px;padding:0 14px 10px}
  #callout button{padding:6px 14px;font:600 13px system-ui,sans-serif;cursor:pointer}#callout .exit{margin-left:auto}
  #arrow{position:fixed;z-index:8;width:14px;height:14px;background:#fff;border:solid #0969da;border-width:2px 0 0 2px;pointer-events:none}
  .peek circle{stroke:#0969da;stroke-width:5}
  tr.tour-mark{outline:3px solid #0969da;outline-offset:-3px}
</style>`);
$('forward').insertAdjacentHTML('beforebegin','<button id="guide">Guided run</button>');
document.body.insertAdjacentHTML('beforeend',`<div id="tour" hidden>
  <div id="blocker"></div><div id="spot"></div><div id="arrow"></div>
  <div id="callout" role="dialog" aria-live="polite">
    <div class="body"></div>
    <div class="buttons"><button id="tourback">Back</button><button id="tournext">Next</button><button id="tourexit" class="exit">Exit (Esc)</button></div>
  </div>
</div>`);

const INTRO=3;  // stops that explain the picture before retrieval starts
let stop=0,touring=false,wasPaused=false,target=()=>[];
const total=()=>INTRO+steps.length-start;
const circle=i=>nodes[i].g.querySelector('circle');
const name=i=>label(nodes[i].text);
const chunk=i=>({chunk:nodes[i].text});
const list=ids=>ids.length?ids.map(name).join(', '):'none';

// what to point at and what to say, once the step for stop n has been applied
function describe(n){
  const graph=steps.find(e=>e.kind==='graph');
  if(n===0)return {title:'The question',at:()=>[$('question')],text:[
    'This run shows how the graph is searched to collect context for this question. The graph is already built from 100 chunks, short pieces of text.',
    'Use Next or Enter to move on, Back or the left arrow to return, and Esc to leave.']};
  if(n===1)return {title:'A dot is a chunk',at:()=>[circle(0)],peek:[0],text:[
    'Each of the '+graph.nodes.length+' dots is one chunk. This one is:',chunk(0),
    'Colours mark communities: groups of chunks that are closely linked. There are '+graph.communities.length+'.']};
  if(n===2){
    const [a,b,w]=graph.edges.reduce((best,e)=>e[2]>best[2]?e:best);
    return {title:'A line is a link',at:()=>[circle(a),circle(b)],peek:[a,b],text:[
      'A line joins chunks with similar meaning. These two have the strongest link in the graph, '+w.toFixed(2)+' (cosine similarity; 1 means identical).',chunk(a),chunk(b),
      'There are '+graph.edges.length+' links. No LLM was used to create them.']};
  }
  const i=start+n-INTRO,e=steps[i],past=steps.slice(start,i);
  const scores=(past.find(x=>x.kind==='scores')||e).values;
  const byScore=scores&&[...scores.keys()].sort((a,b)=>scores[b]-scores[a]);
  if(e.kind==='query')return {title:'Retrieval starts',at:()=>[$('question')],text:[
    'The question is turned into an embedding, the same kind of numeric fingerprint of meaning that every chunk has.']};
  if(e.kind==='scores'){
    const top=byScore.slice(0,3);
    return {title:'Every chunk is compared with the question',at:()=>top.map(circle),peek:top,text:[
      'The closest are '+top.map(t=>name(t)+' ('+scores[t].toFixed(2)+')').join(', ')+'.',
      'Plain search would stop here and return the closest '+steps.at(-1).plain.length+'. Graph search uses only the closest '+(settings().seedK>1?settings().seedK+' as starting points':'one as its starting point')+', then follows their links.']};
  }
  if(e.kind==='seed')return {title:'Starting point: '+name(e.id),at:()=>[circle(e.id)],text:[
    'This chunk is number '+(byScore.indexOf(e.id)+1)+' for closeness to the question, with a score of '+scores[e.id].toFixed(3)+'.',chunk(e.id),
    'Graph search now follows every link from it, one step.']};
  if(e.kind==='neighbor'){
    const link=edges[key(e.from,e.id)],seeded=past.some(x=>x.kind==='seed'&&x.id===e.id);
    const again=past.some(x=>x.kind==='neighbor'&&x.id===e.id);
    const first=!past.some(x=>x.kind==='neighbor');
    const sum='Hop score '+e.score.toFixed(3)+' = half its own closeness to the question ('+scores[e.id].toFixed(3)+') + half the link strength ('+link.w.toFixed(3)+').';
    const text=[name(e.from)+' is linked to '+name(e.id)+'.',chunk(e.id),sum];
    if(first)text.push('A chunk worded unlike the question can still score well if it is strongly linked to a good match.');
    if(seeded||again)text.push(name(e.id)+(seeded?' is already a starting point':' is already a candidate')+', so it keeps whichever score is higher.');
    return {title:'Following a link',at:()=>[circle(e.from),circle(e.id)],text};
  }
  if(e.kind==='ranked')return {title:'The candidates are ranked',at:()=>[$('rows').parentElement],below:true,text:[
    'Starting points and their neighbours make '+e.items.length+' candidates. Each is ranked by its highest score, shown in the Status column. The rest of the graph was never reached.']};
  if(e.kind==='select'){
    const count=past.filter(x=>x.kind==='select').length+1;
    const all=past.concat(steps.slice(i)).filter(x=>x.kind==='select').length;
    const best=e.why.startsWith('best');
    return {title:'Selected: '+name(e.id),at:()=>[circle(e.id)],row:e.id,text:[
      'Pick '+count+' of '+all+'.',chunk(e.id),
      best?'It is the highest-ranked candidate in its community. Taking the best of each community first stops one topic from crowding out the rest.'
          :e.why==='highest score left'?'Communities are being ignored, so this is simply the highest-ranked candidate not yet picked.'
          :'Each community among the candidates already has its best chunk in, so this one fills a remaining place by score.']};
  }
  const graphOnly=e.selected.filter(x=>!e.plain.includes(x)),plainOnly=e.plain.filter(x=>!e.selected.includes(x));
  const left=e.candidates.filter(x=>!e.selected.includes(x));
  return {title:'Result: graph search and plain search',at:()=>[$('compare')],below:true,text:[
    'Only graph search returned: '+list(graphOnly)+'.',
    'Only plain search returned: '+list(plainOnly)+'.',
    ...(left.length?['Candidates left out because the budget was full: '+list(left)+'.']:[]),
    notice()]};
}

function show(n){
  stop=n;
  for(const node of Object.values(nodes))if(node.g.getAttribute('class')==='peek')node.g.setAttribute('class','');
  for(const tr of document.querySelectorAll('.tour-mark'))tr.classList.remove('tour-mark');
  // bring the picture to the state of this stop, replaying from the start when going back
  const wanted=n<INTRO?start:start+n-INTRO+1;
  if(wanted<at)restart();
  while(at<wanted)forward();
  const d=describe(n);
  for(const i of d.peek||[])if(!nodes[i].g.getAttribute('class'))nodes[i].g.setAttribute('class','peek');
  if(d.row!==undefined)row(nodes[d.row])[0].parentElement.classList.add('tour-mark');
  target=d.at;

  const body=$('callout').querySelector('.body');body.replaceChildren();body.scrollTop=0;
  el(el(body,'h4',d.title),'small',(n+1)+' of '+total());
  for(const t of d.text){const p=el(body,'p',t.chunk||t);if(t.chunk)p.className='chunk'}
  $('tourback').disabled=n===0;
  $('tournext').textContent=n===total()-1?'Finish':'Next';
  $('tournext').focus({preventScroll:true});

  // the graph sits at the top of the page; tables below it are scrolled up to just under the header
  const to=d.below?scrollY+target()[0].getBoundingClientRect().top-$('top').offsetHeight-12:0;
  scrollTo({top:to,behavior:'instant'});
}

// runs every frame, so the highlight follows scrolling, resizing and moving nodes
function follow(){
  if(!touring)return;
  const boxes=target().map(x=>x.getBoundingClientRect()),pad=10;
  const left=Math.max(4,Math.min(...boxes.map(b=>b.left))-pad),top=Math.max(4,Math.min(...boxes.map(b=>b.top))-pad);
  const right=Math.min(innerWidth-4,Math.max(...boxes.map(b=>b.right))+pad),bottom=Math.min(innerHeight-4,Math.max(...boxes.map(b=>b.bottom))+pad);
  Object.assign($('spot').style,{left:left+'px',top:top+'px',width:Math.max(0,right-left)+'px',height:Math.max(0,bottom-top)+'px'});

  // beside, below or above the target, whichever fits; otherwise docked at the bottom
  const c=$('callout'),w=c.offsetWidth,h=c.offsetHeight,gap=14;
  const clamp=(v,max)=>Math.max(8,Math.min(v,max-8));
  const midX=(left+right)/2,midY=(top+bottom)/2;
  let x,y,side='';
  if(innerWidth<700);
  else if(right+gap+w<innerWidth-8){side='right';x=right+gap;y=clamp(midY-h/2,innerHeight-h)}
  else if(left-gap-w>8){side='left';x=left-gap-w;y=clamp(midY-h/2,innerHeight-h)}
  else if(bottom+gap+h<innerHeight-8){side='below';x=clamp(midX-w/2,innerWidth-w);y=bottom+gap}
  else if(top-gap-h>8){side='above';x=clamp(midX-w/2,innerWidth-w);y=top-gap-h}
  if(!side){x=innerWidth<700?8:innerWidth-w-16;y=innerHeight-h-8}
  c.style.left=x+'px';c.style.top=y+'px';

  const arrow=$('arrow');arrow.hidden=!side;
  if(side){
    const turn={right:-45,left:135,below:45,above:225}[side];
    const ax=side==='right'?x-6:side==='left'?x+w-8:Math.max(x+12,Math.min(midX,x+w-12))-7;
    const ay=side==='below'?y-6:side==='above'?y+h-8:Math.max(y+12,Math.min(midY,y+h-12))-7;
    Object.assign(arrow.style,{left:ax+'px',top:ay+'px',transform:'rotate('+turn+'deg)'});
  }
  requestAnimationFrame(follow);
}

function startTour(){
  if(!steps.length||touring)return;
  restart();
  wasPaused=paused;if(!paused)togglePause();
  touring=true;$('tour').hidden=false;
  show(0);follow();
}
function endTour(){
  touring=false;$('tour').hidden=true;
  for(const node of Object.values(nodes))if(node.g.getAttribute('class')==='peek')node.g.setAttribute('class','');
  for(const tr of document.querySelectorAll('.tour-mark'))tr.classList.remove('tour-mark');
  if(paused!==wasPaused)togglePause();
  document.activeElement.blur();
}
const nextStop=()=>stop<total()-1?show(stop+1):endTour();
const previousStop=()=>{if(stop>0)show(stop-1)};
$('guide').onclick=startTour;
$('tournext').onclick=nextStop;$('tourback').onclick=previousStop;$('tourexit').onclick=endTour;

// while touring, the keys belong to the tour: capture them before the step player sees them
addEventListener('keydown',e=>{
  if(!touring||e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab')return;
  e.stopPropagation();
  const onButton=e.target.closest&&e.target.closest('#callout button');
  if(onButton&&(e.key==='Enter'||e.key===' ')){if(e.repeat)e.preventDefault();return}  // the button clicks itself
  e.preventDefault();
  if(e.repeat)return;
  if(e.key==='Enter'||e.key==='ArrowRight')nextStop();
  if(e.key==='ArrowLeft')previousStop();
  if(e.key==='Escape')endTour();
},true);
addEventListener('keyup',e=>{if(touring&&e.code==='Space')e.stopPropagation()},true);
