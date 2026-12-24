// Web version: the visitor sets the pace. Inlined into public/index.html by graph_demo_interactive.py.
document.head.insertAdjacentHTML('beforeend',`<style>
  #top{position:sticky;top:0;z-index:1;background:#fff;border-bottom:1px solid #d8dee4}
  #question{display:flex;gap:10px;align-items:center;padding:10px 14px;font-size:18px;font-weight:600;background:#fff8c5}
  #picker{flex:1;min-width:0;padding:4px;font:600 16px system-ui,sans-serif}
  #settings{display:flex;flex-wrap:wrap;align-items:center;gap:18px;padding:8px 14px 0;font-weight:600}
  #settings select{font:inherit}#settings button{padding:4px 10px;cursor:pointer}
  #settings .info{margin-left:6px;padding:0;width:19px;height:19px;border:1px solid #57606a;border-radius:50%;background:#fff;color:#57606a;font:italic 700 12px Georgia,serif}
  .tip{position:fixed;inset:auto;margin:0;box-sizing:border-box;width:280px;max-width:calc(100vw - 16px);padding:10px 12px;border:1px solid #8c959f;border-radius:8px;background:#fff;color:#1b1f24;font:400 13px/1.45 system-ui,sans-serif;box-shadow:0 8px 24px rgba(27,31,36,.25)}
  #notice{padding:8px 14px;background:#ddf4ff;font-weight:600}#notice:empty{display:none}
  #controls{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 14px}
  #controls button{padding:7px 14px;font:600 14px system-ui,sans-serif;cursor:pointer}
  #note{margin-left:auto;font-size:12px;color:#57606a}
  svg{height:50vh}
  #title{display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:8px 14px}
  #title h1{margin:0;font-size:21px}#title button{margin-left:auto;padding:7px 14px;font:600 14px system-ui,sans-serif;cursor:pointer}
  #title #showabout{margin-left:0}
  #about{max-width:820px}#about .scroll{padding:4px 22px 18px;line-height:1.5}#about h3{margin:18px 0 6px}
  #about table{width:100%;margin:0}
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
  <div id="title"><h1>Exploration of MS Graphrag Zero (POC)</h1><button id="showarch">POC Design</button><button id="showprod">Prod-grade design (potential)</button><button id="showabout">About Graphrag Zero</button></div>
  <div id="question"><label for="picker">Question:</label><select id="picker"><option>Loading...</option></select></div>
  <div id="settings"><span><label>Starting points <select id="seedk"></select></label><button class="info" type="button" popovertarget="aboutseedk" aria-label="About starting points">i</button><div class="tip" id="aboutseedk" popover>How many of the chunks closest to the question graph search starts from. It then follows their links one step, so more starting points reach more of the graph.</div></span><span><label>Chunk budget <select id="maxchunks"></select></label><button class="info" type="button" popovertarget="aboutmaxchunks" aria-label="About chunk budget">i</button><div class="tip" id="aboutmaxchunks" popover>The most chunks returned as context, for graph search and for plain search alike. A bigger budget lets in more evidence, and also less relevant chunks.</div></span><span><label><input type="checkbox" id="percommunity"> Best of each community first</label><button class="info" type="button" popovertarget="aboutpercommunity" aria-label="About best of each community first">i</button><div class="tip" id="aboutpercommunity" popover>On: take the top candidate of each community (dot colour) first, so one topic cannot crowd out the rest, then fill by score. Off: just take the highest scores.</div></span><button id="defaults">Reset to defaults</button></div>
  <div id="notice"></div>
  <div id="controls">
    <button id="forward">Next step (Enter)</button><button id="toend">Run to end (E)</button><button id="restart">Restart (R)</button><button id="showchunks">Grounding source</button><button id="showmatrix">Similarity matrix</button><span id="hint"></span>
    <span id="note">Synthetic data. Not a WorkSafeBC app.</span>
  </div>
</div>`);
$('top').insertBefore($('now'),$('controls'));
document.title='Exploration of MS Graphrag Zero (POC)';
document.body.insertAdjacentHTML('beforeend',`
<dialog id="about">
  <div class="bar"><h2>About Graphrag Zero</h2><button data-close>Close (Esc)</button></div>
  <div class="scroll">
    <p><b>This app does not use any proprietary Microsoft code.</b> It is an independent, simplified illustration of the idea, built with open-source libraries. It is not affiliated with or endorsed by Microsoft.</p>
    <h3>What it is</h3>
    <p>GraphRAG Zero is Microsoft's lightweight variant of GraphRAG. It makes no language-model (LLM) calls while indexing: the graph is derived from text embeddings. It can also gather context for a question without an LLM, leaving the model to write the final answer.</p>
    <h3>How it differs from GraphRAG</h3>
    <table>
      <tr><th></th><th>GraphRAG</th><th>GraphRAG Zero</th></tr>
      <tr><td>Building the graph</td><td>An LLM describes entities and relationships and writes community reports</td><td>Derived from embeddings, with no LLM calls</td></tr>
      <tr><td>Gathering context</td><td>Draws on the LLM-written descriptions and reports</td><td>Based on embedding similarity and the graph; optional LLM reasoning can be added</td></tr>
      <tr><td>Main cost</td><td>LLM usage at indexing time</td><td>Embeddings, plus the model that answers</td></tr>
    </table>
    <p>An earlier variant, LazyGraphRAG, moved the LLM work from indexing to query time. That cut indexing cost sharply, but queries could be too slow for interactive use, which GraphRAG Zero addresses.</p>
    <h3>The value it brings</h3>
    <p>These are Microsoft's claims and results for GraphRAG Zero, not measurements of this demo.</p>
    <ul>
      <li><b>Cheap to index</b>, so it is practical for large or frequently changing collections.</li>
      <li><b>Fast:</b> Microsoft reports 0.93 seconds on average to prepare context, not counting answer generation.</li>
      <li><b>Broader coverage:</b> in Microsoft's test on podcast transcripts and news articles (200 synthetic questions, 50-chunk budget), global answer coverage was 57.4% against 53.4% for vector search.</li>
      <li><b>Trade-off:</b> plain vector search returned more precise chunks in the same evaluation.</li>
    </ul>
    <h3>Examples of use cases</h3>
    <p>Microsoft mentions knowledge graphs for agents in Foundry IQ (Azure AI Search), adoption planned in Microsoft Discovery, and Repo Mind Light from GitHub Next, which searches issues, pull requests and code.</p>
    <p>Other situations where the approach could fit (our suggestions):</p>
    <ul>
      <li>Incident and maintenance records, to connect an injury or outage to earlier warnings.</li>
      <li>Software teams, to link design decisions, incidents and pull requests.</li>
      <li>Support desks, to connect a ticket with related known problems and fixes.</li>
      <li>Compliance and audit, to trace a finding to related policies and past cases.</li>
    </ul>
    <h3>What this demo does</h3>
    <p>It only retrieves: it selects the chunks an LLM would be given, and does not write an answer.</p>
    <ul>
      <li><b>Graph:</b> each of the 100 chunks is linked to up to two of its most similar neighbours (more if others pick it), and the chunks are grouped into communities.</li>
      <li><b>Graph search:</b> starts from the best matches to the question (2 by default), follows their links one step, and returns up to a budget of chunks (7 by default). It takes the best candidate of each community first, then fills by score.</li>
      <li><b>Plain search:</b> returns the same budget of chunks, those most similar to the question, so you can compare the two.</li>
    </ul>
    <p>Change <b>Starting points</b>, <b>Chunk budget</b> or <b>Best of each community first</b> to see how the results move. The graph stays the same.</p>
    <p>Microsoft's article does not describe its construction steps, so do not read this as how their implementation works.</p>
    <h3>When the graph helps, and when it does not</h3>
    <p>You can choose from <b>a fixed, hard-coded list of questions</b>; you cannot type your own. The graph helps most when the evidence you need is linked to a good match but worded unlike the question. It adds little when the good matches are already the whole answer, and it can do worse when links lead away from the topic. The list includes all of these, with a note at the end of each walkthrough.</p>
    <p>The data is synthetic, and some of it was written so that the graph helps with the first question. The notes are our own reading of the results at the default settings. The question scores were computed ahead of time; retrieval runs in your browser.</p>
    <h3>Source code</h3>
    <p>The backend code, which creates the graph from the grounding source, is in the repository (it runs ahead of time, not while you use this page): <a href="https://github.com/rdaudt/graphrag-zero-demo" target="_blank" rel="noopener">github.com/rdaudt/graphrag-zero-demo</a>. The grounding source is in <code>chunks.py</code>, graph construction and retrieval are in <code>graph_demo.py</code>, and the questions are in <code>questions.py</code>.</p>
    <h3>Further reading</h3>
    <p><a href="https://www.microsoft.com/en-us/research/story/the-evolution-of-graphrag-advancing-systems-and-evaluation-together/" target="_blank" rel="noopener">Microsoft Research: The evolution of GraphRAG</a></p>
  </div>
</dialog>`);
// Enter and Space press a focused title bar button instead of driving the walkthrough. A mouse click drops focus,
// so that they drive the walkthrough again, also after a dialog closes.
for(const type of ['keydown','keyup'])$('title').addEventListener(type,e=>{if(e.key==='Enter'||e.code==='Space')e.stopPropagation()});
$('title').addEventListener('click',e=>{if(e.detail)e.target.closest('button')?.blur()},true);
$('showarch').onclick=()=>window.open('architecture.html','_blank','noopener');
$('showprod').onclick=()=>window.open('prod-design.html','_blank','noopener');
$('showabout').onclick=()=>{$('about').showModal();$('about').querySelector('.scroll').scrollTop=0};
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

let steps=[],at=0,setup=[],runs=[];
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
  if(e.kind==='done')$('notice').textContent=notice();
  if(e.kind==='done')$('compare').scrollIntoView({behavior:'smooth',block:'end'});
}
// plays every remaining step at once
function toEnd(){while(at<steps.length)forward()}
// back to the built graph, keeping its layout
function restart(){
  if(!steps.length)return;
  at=start;on.query(steps[start]);$('notice').textContent='';
  for(const n of Object.values(nodes))n.g.setAttribute('class','');
  say('Graph built. Retrieval has not started yet.');hint();scrollTo({top:0,behavior:'smooth'});
}
$('forward').onclick=forward;
$('restart').onclick=restart;
$('toend').onclick=toEnd;
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
  if(e.key==='Enter'&&!inSettings(e)){e.preventDefault();if(!e.repeat)forward()}
  if(e.key==='r'||e.key==='R')restart();
  if(e.key==='e'||e.key==='E')toEnd();
});
// retrieval settings; the defaults are those of retrieve_graph_zero() in graph_demo.py
const DEFAULTS={seedK:2,maxChunks:7,perCommunity:true};
const settings=()=>({seedK:+$('seedk').value,maxChunks:+$('maxchunks').value,perCommunity:$('percommunity').checked});
for(const [id,from,to] of [['seedk',1,6],['maxchunks',4,10]])for(let v=from;v<=to;v++)$(id).add(new Option(v));
function showSettings(values){$('seedk').value=values.seedK;$('maxchunks').value=values.maxChunks;$('percommunity').checked=values.perCommunity}
showSettings(DEFAULTS);
function walkthrough(options){
  const run=runs[$('picker').selectedIndex].steps;
  return retrieve(setup.find(e=>e.kind==='graph'),run[0].text,run[1].values,options);
}
// the written note describes the default settings; otherwise say how the selection differs from theirs
function notice(){
  const now=settings();
  if(Object.keys(DEFAULTS).every(k=>now[k]===DEFAULTS[k]))return runs[$('picker').selectedIndex].notice;
  const before=walkthrough(DEFAULTS).at(-1).selected,after=steps.at(-1).selected;
  const names=(ids,other)=>ids.filter(i=>!other.includes(i)).map(i=>label(nodes[i].text)).join(', ');
  const gained=names(after,before),lost=names(before,after);
  return 'Your settings. Compared with the defaults, graph search '+
    (gained||lost?[gained&&'gains '+gained,lost&&'loses '+lost].filter(Boolean).join(' and ')+'.':'selects the same chunks.');
}
function load(){steps=setup.concat(walkthrough(settings()));restart()}
// switching question keeps the graph and starts its walkthrough from the beginning
function choose(){
  load();
  $('picker').blur();  // so that Enter, E and R drive the walkthrough again
}
$('picker').onchange=choose;
// focus is dropped after a mouse change, so that Enter drives the walkthrough again; keyboard users keep theirs
let byMouse=false;
$('settings').addEventListener('pointerdown',()=>byMouse=true);
$('settings').addEventListener('keydown',()=>byMouse=false);
// a finished walkthrough is replayed at once, so the effect of a change shows without stepping again
function change(){
  if(!steps.length)return;
  const finished=at>=steps.length,y=scrollY;
  load();
  if(finished){while(at<steps.length)play();$('notice').textContent=notice();hint();scrollTo({top:y,behavior:'instant'})}
  if(byMouse)document.activeElement.blur();
}
// each explanation opens under its "i" button; its keys and mouse clicks leave the walkthrough alone, as in the title bar
for(const type of ['keydown','keyup'])for(const b of document.querySelectorAll('#settings .info'))b.addEventListener(type,e=>{if(e.key==='Enter'||e.code==='Space')e.stopPropagation()});
for(const b of document.querySelectorAll('#settings .info')){
  const tip=b.popoverTargetElement;
  tip.addEventListener('toggle',e=>{
    if(e.newState!=='open')return;
    const r=b.getBoundingClientRect();
    tip.style.left=Math.max(8,Math.min(r.left-20,document.documentElement.clientWidth-tip.offsetWidth-8))+'px';
    tip.style.top=r.bottom+6+'px';
  });
  b.addEventListener('click',e=>{if(e.detail)b.blur()});
}
$('seedk').onchange=$('maxchunks').onchange=$('percommunity').onchange=change;
$('defaults').onclick=()=>{showSettings(DEFAULTS);change()};
fetch('events.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(data=>{
  setup=data.setup;runs=data.runs;
  $('picker').replaceChildren(...runs.map((run,i)=>new Option((i+1)+'. '+run.steps[0].text)));
  steps=setup.concat(walkthrough(settings()));
  start=setup.length;
  while(at<start)play();
  hint();
}).catch(err=>{console.error(err);$('picker').options[0].text='Could not load the demo data. Reload the page to try again.'});
