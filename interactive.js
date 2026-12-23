// Web version: the visitor sets the pace. Inlined into public/index.html by graph_demo_interactive.py.
document.head.insertAdjacentHTML('beforeend',`<style>
  #top{position:sticky;top:0;z-index:1;background:#fff;border-bottom:1px solid #d8dee4}
  #question{padding:10px 14px;font-size:18px;font-weight:600;background:#fff8c5}
  #controls{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 14px}
  #controls button{padding:7px 14px;font:600 14px system-ui,sans-serif;cursor:pointer}
  #note{margin-left:auto;font-size:12px;color:#57606a}
  svg{height:54vh}
</style>`);
document.body.insertAdjacentHTML('afterbegin',`<div id="top">
  <div id="question">Loading...</div>
  <div id="controls">
    <button id="forward">Next step (Enter)</button><button id="restart">Restart (R)</button><span id="hint"></span>
    <span id="note">Sample data is invented. Not affiliated with WorkSafeBC.</span>
  </div>
</div>`);
$('top').insertBefore($('now'),$('controls'));

let steps=[],at=0;
function play(){const e=steps[at++];on[e.kind](e)}
function hint(){
  const over=at>=steps.length;
  $('forward').disabled=over;
  $('hint').textContent=over?'Finished. Press R to watch again.':
    at===start?'Press Enter to start the retrieval.':'Press Enter for step '+(at-start+1)+' of '+(steps.length-start)+'.';
}
let start=0;  // index of the first retrieval step
function forward(){
  if(at>=steps.length)return;
  const e=steps[at];play();hint();
  if(e.kind==='done')$('compare').scrollIntoView({behavior:'smooth',block:'end'});
}
// back to the built graph, keeping its layout
function restart(){
  if(!steps.length)return;
  at=start;on.query(steps[start]);
  for(const n of Object.values(nodes))n.g.setAttribute('class','');
  say('Graph built. Retrieval has not started yet.');hint();scrollTo({top:0,behavior:'smooth'});
}
$('forward').onclick=forward;
$('restart').onclick=restart;
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Enter'){e.preventDefault();if(!e.repeat)forward()}
  if(e.key==='r'||e.key==='R')restart();
});
fetch('events.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(data=>{
  steps=data;
  start=steps.findIndex(e=>e.kind==='query');
  while(at<start)play();
  $('question').textContent='Question: '+steps[start].text;
  hint();
}).catch(err=>{console.error(err);$('question').textContent='Could not load the demo data. Reload the page to try again.'});
