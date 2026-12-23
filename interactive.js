// Web version: the visitor sets the pace. Inlined into public/index.html by graph_demo_interactive.py.
document.head.insertAdjacentHTML('beforeend',`<style>
  #top{position:sticky;top:0;z-index:1;background:#fff;border-bottom:1px solid #d8dee4}
  #question{padding:10px 14px;font-size:18px;font-weight:600;background:#fff8c5}
  #controls{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 14px}
  #controls button{padding:7px 14px;font:600 14px system-ui,sans-serif;cursor:pointer}
  #note{margin-left:auto;font-size:12px;color:#57606a}
  svg{height:54vh}
  dialog{width:94vw;height:88vh;padding:0;border:1px solid #8c959f;border-radius:8px}
  dialog[open]{display:flex;flex-direction:column}
  .bar{display:flex;flex-wrap:wrap;gap:14px;align-items:center;padding:10px 14px;border-bottom:1px solid #d8dee4}
  .bar h2{margin:0;font-size:17px}.bar button{margin-left:auto;padding:6px 14px;cursor:pointer}
  .scroll{flex:1;overflow:auto}
  #chunktable table{width:100%;margin:0}#chunktable th{position:sticky;top:0;background:#f6f8fa;cursor:pointer;user-select:none;white-space:nowrap}
  #chunktable th button{border:0;background:none;padding:0;font:inherit;font-weight:700;cursor:pointer}
  #chunktable tr.used{background:#dafbe1}
  #matrixview table{width:auto;margin:0;border-collapse:separate;border-spacing:0;font-size:11px}
  #matrixview th,#matrixview td{padding:3px 4px;border:0;text-align:center;white-space:nowrap}
  #matrixview th{position:sticky;background:#f6f8fa}
  #matrixview thead th{top:0;z-index:1}#matrixview thead th:first-child{left:0;z-index:2}
  #matrixview thead span{writing-mode:vertical-rl}
  #matrixview tbody th{left:0;text-align:left}
  #matrixview td.edge{box-shadow:inset 0 0 0 2px #e8890c;font-weight:700}
  #pair{padding:8px 14px;border-top:1px solid #d8dee4;min-height:54px;font-size:13px}
</style>`);
document.body.insertAdjacentHTML('afterbegin',`<div id="top">
  <div id="question">Loading...</div>
  <div id="controls">
    <button id="forward">Next step (Enter)</button><button id="toend">Run to end (E)</button><button id="restart">Restart (R)</button><button id="showchunks">Grounding source</button><button id="showmatrix">Similarity matrix</button><span id="hint"></span>
    <span id="note">Sample data is invented. Not affiliated with WorkSafeBC.</span>
  </div>
</div>`);
$('top').insertBefore($('now'),$('controls'));
document.body.insertAdjacentHTML('beforeend',`
<dialog id="chunkview">
  <div class="bar"><h2>Grounding source</h2><label><input type="checkbox" id="onlyused"> Only the grounding chunks</label><span id="chunknote"></span><button data-close>Close (Esc)</button></div>
  <div class="scroll" id="chunktable"></div>
</dialog>
<dialog id="matrixview">
  <div class="bar"><h2>Cosine similarity, chunk by chunk</h2><span>Darker is more similar. Orange outline: an edge in the graph.</span><button data-close>Close (Esc)</button></div>
  <div class="scroll" id="matrixbody">Loading...</div>
  <div id="pair">Point at or tap a cell to read the two chunks.</div>
</dialog>`);
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
const el=(parent,tag,text)=>{const e=parent.appendChild(document.createElement(tag));if(text!==undefined)e.textContent=text;return e};

let sortColumn=null,sortDirection=1;  // null: corpus order
// numbers compare as numbers; empty cells stay at the bottom in both directions
function compare(a,b){
  const x=a[sortColumn],y=b[sortColumn];
  if(x===''||y==='')return (x==='')-(y==='');
  return sortDirection*(typeof x==='number'?x-y:x.localeCompare(y,undefined,{numeric:true}));
}
// every chunk, with what retrieval has found out about it up to the current step
function drawChunks(){
  const graph=steps.find(e=>e.kind==='graph'),done=steps.slice(0,at),score={},community={},used=new Set();
  let plain=[];
  graph.communities.forEach((members,cid)=>members.forEach(i=>community[i]=cid));
  for(const e of done){
    if(e.kind==='scores')e.values.forEach((v,i)=>score[i]=v);
    if(e.kind==='select')used.add(e.id);
    if(e.kind==='done')plain=e.plain;
  }
  $('chunknote').textContent=used.size?used.size+' grounding chunks selected so far (green).':'No grounding chunks yet: step through the retrieval to select them.';
  $('chunktable').replaceChildren();
  const table=el($('chunktable'),'table'),head=el(el(table,'thead'),'tr'),body=el(table,'tbody');
  ['Node','Chunk','Community','Query score','Grounding (graph search)','Plain search'].forEach((h,column)=>{
    const th=el(head,'th'),sorted=sortColumn===column;
    el(th,'button',h+(sorted?(sortDirection>0?' \u25b2':' \u25bc'):''));
    if(sorted)th.setAttribute('aria-sort',sortDirection>0?'ascending':'descending');
    // first click sorts, the next one reverses
    th.onclick=()=>{sortDirection=sorted?-sortDirection:1;sortColumn=column;drawChunks();
      document.querySelectorAll('#chunktable th button')[column].focus()};
  });
  const rows=[];
  graph.nodes.forEach((text,i)=>{
    if($('onlyused').checked&&!used.has(i))return;
    const cells=[label(text),text.slice(text.indexOf(':')+2),community[i],i in score?score[i]:'',used.has(i)?'Yes':'',plain.includes(i)?plain.indexOf(i)+1:''];
    cells.used=used.has(i);rows.push(cells);
  });
  if(sortColumn!==null)rows.sort(compare);
  for(const cells of rows){
    const tr=el(body,'tr');if(cells.used)tr.className='used';
    cells.forEach((v,column)=>el(tr,'td',v===''?'':column===3?v.toFixed(3):column===5?'Rank '+v:v));
  }
}
$('showchunks').onclick=()=>{if(!steps.length)return;drawChunks();$('chunkview').showModal()};
$('onlyused').onchange=drawChunks;

// the matrix is fetched and drawn the first time it is opened
let drawn=false;
async function drawMatrix(){
  const response=await fetch('matrix.json');
  if(!response.ok)throw new Error(response.status);
  const matrix=await response.json(),graph=steps.find(e=>e.kind==='graph'),ids=graph.nodes.map(label);
  const linked=new Set(graph.edges.map(([a,b])=>key(a,b)));
  $('matrixbody').replaceChildren();
  const table=el($('matrixbody'),'table'),head=el(el(table,'thead'),'tr'),body=el(table,'tbody');
  el(head,'th');for(const id of ids)el(el(head,'th'),'span',id);
  matrix.forEach((row,i)=>{
    const tr=el(body,'tr');el(tr,'th',ids[i]);
    row.forEach((v,j)=>{
      const td=el(tr,'td',v.toFixed(2)),a=Math.max(0,Math.min(1,v));
      td.style.background=`rgba(9,105,218,${a})`;if(a>.55)td.style.color='#fff';
      if(i!==j&&linked.has(key(i,j)))td.className='edge';
      td.dataset.pair=i+','+j;
    });
  });
  const show=e=>{
    const td=e.target.closest('td');if(!td)return;
    const [i,j]=td.dataset.pair.split(',');
    $('pair').replaceChildren();
    el($('pair'),'b','Similarity '+matrix[i][j].toFixed(3)+(td.className?' (graph edge)':''));
    el($('pair'),'div',graph.nodes[i]);el($('pair'),'div',graph.nodes[j]);
  };
  table.onmouseover=show;table.onclick=show;
}
$('showmatrix').onclick=()=>{
  if(!steps.length)return;
  $('matrixview').showModal();
  if(!drawn){drawn=true;drawMatrix().catch(err=>{console.error(err);drawn=false;$('matrixbody').textContent='Could not load the matrix. Close and try again.'})}
};

let steps=[],at=0;
function play(){const e=steps[at++];on[e.kind](e)}
function hint(){
  const over=at>=steps.length;
  $('forward').disabled=$('toend').disabled=over;
  $('hint').textContent=over?'Finished. Press R to watch again.':
    at===start?'Press Enter to start the retrieval.':'Press Enter for step '+(at-start+1)+' of '+(steps.length-start)+'.';
}
let start=0;  // index of the first retrieval step
function forward(){
  if(at>=steps.length)return;
  const e=steps[at];play();hint();
  if(e.kind==='done')$('compare').scrollIntoView({behavior:'smooth',block:'end'});
}
// plays every remaining step at once
function toEnd(){while(at<steps.length)forward()}
// back to the built graph, keeping its layout
function restart(){
  if(!steps.length)return;
  at=start;on.query(steps[start]);
  for(const n of Object.values(nodes))n.g.setAttribute('class','');
  say('Graph built. Retrieval has not started yet.');hint();scrollTo({top:0,behavior:'smooth'});
}
$('forward').onclick=forward;
$('restart').onclick=restart;
$('toend').onclick=toEnd;
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
  if(e.key==='Enter'){e.preventDefault();if(!e.repeat)forward()}
  if(e.key==='r'||e.key==='R')restart();
  if(e.key==='e'||e.key==='E')toEnd();
});
fetch('events.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(data=>{
  steps=data;
  start=steps.findIndex(e=>e.kind==='query');
  while(at<start)play();
  $('question').textContent='Question: '+steps[start].text;
  hint();
}).catch(err=>{console.error(err);$('question').textContent='Could not load the demo data. Reload the page to try again.'});
