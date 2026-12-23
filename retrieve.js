// Web version: retrieve_graph_zero() from graph_demo.py, ported so that visitors can change its parameters.
// It returns the same events the script sends to viz(). graph_demo_interactive.py fails the build if the two
// disagree. perCommunity=false (skip the first selection pass) exists only here.
function retrieve(graph,text,scores,{seedK,maxChunks,perCommunity}){
  const events=[{kind:'query',text},{kind:'scores',values:scores}];
  const weight={},community=[];
  for(const [a,b,w] of graph.edges)weight[a+'-'+b]=weight[b+'-'+a]=w;
  graph.communities.forEach((members,cid)=>members.forEach(i=>community[i]=cid));
  const byScore=[...scores.keys()].sort((a,b)=>scores[b]-scores[a]);
  const plain=byScore.slice(0,maxChunks);

  // vector entry points, then their 1-hop neighbours
  const candidates=new Map();  // a Map keeps insertion order, which settles ties as the script does
  for(const s of byScore.slice(0,seedK)){
    candidates.set(s,scores[s]);
    events.push({kind:'seed',id:s});
    for(const n of graph.neighbors[s]){
      const score=.5*scores[n]+.5*weight[s+'-'+n];
      candidates.set(n,Math.max(candidates.get(n)??0,score));
      events.push({kind:'neighbor',id:n,from:s,score});
    }
  }

  const ranked=[...candidates].sort((a,b)=>b[1]-a[1]);
  events.push({kind:'ranked',items:ranked});
  const selected=[],seen=new Set();
  const select=(id,why)=>{selected.push(id);events.push({kind:'select',id,why})};
  if(perCommunity)for(const [id] of ranked){
    if(!seen.has(community[id])&&selected.length<maxChunks){seen.add(community[id]);select(id,'best in community '+community[id])}
  }
  for(const [id] of ranked){
    if(!selected.includes(id)&&selected.length<maxChunks)select(id,perCommunity?'fills remaining budget':'highest score left');
  }

  events.push({kind:'done',selected,candidates:[...candidates.keys()],plain});
  return events;
}
if(typeof module!=='undefined')module.exports=retrieve;
