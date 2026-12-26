
const sampleCSV=/*@SAMPLE_CSV@*/;
function parseCSV(src){const lines=[];let row=[],field='',q=false;for(let i=0;i<src.length;i++){const c=src[i];if(q){if(c==='"'&&src[i+1]==='"'){field+='"';i++}else if(c==='"')q=false;else field+=c}else if(c==='"')q=true;else if(c===','){row.push(field);field=''}else if(c==='\n'){row.push(field.replace(/\r$/,''));lines.push(row);row=[];field=''}else field+=c}if(q)throw Error('Unclosed CSV quote');if(field||row.length){row.push(field.replace(/\r$/,''));lines.push(row)}const keys=lines.shift();if(!keys||!keys.includes('kind')||!keys.includes('id'))throw Error('Expected sample CSV headers');return lines.filter(x=>x[0]).map(xs=>{if(xs.length!==keys.length)throw Error('CSV field count mismatch');return Object.fromEntries(keys.map((k,i)=>[k,xs[i]]))})}
let records=parseCSV(sampleCSV), rowsBy={};function indexRows(){rowsBy={};for(const r of records)(rowsBy[r.kind]??=[]).push(r)}
indexRows();
function model(){const fn=rowsBy.FUNCTION.map(r=>({id:r.id,name:r.name,lines:r.description.split('|')}));const st=rowsBy.STAGE.sort((a,b)=>+a.stage-+b.stage);let links=[];for(const r of rowsBy.REFERENCE){let l=links.find(x=>x.f===r.function&&x.s===+r.stage-1);if(!l){l={f:r.function,s:+r.stage-1,ratio:null,pending:0,elements:[],demoM:null};links.push(l)}l.elements.push({id:r.id,type:r.element_type,owner:r.owner,mode:r.mode,lanes:r.applicable_lanes,action:r.description})}links.sort((a,b)=>fn.findIndex(x=>x.id===a.f)-fn.findIndex(x=>x.id===b.f)||a.s-b.s);return {functions:fn,stages:st.map(r=>r.name),stageLines:st.map(r=>r.description.split('|')),links}}
const data=model();
const assessment=(scope,f,s)=>{let n=0;const a=rowsBy.MATURITY.filter(r=>r.maturity_scope===scope&&r.function===(f||'')&&r.stage===(s===null||s===undefined?'':String(s+1)));for(let i=1;i<=5;i++){const r=a.find(x=>+x.level===i);if(!r||r.status!=='DEMO_MET'||!r.evidence_ref)break;n=i}return {m:n||null,records:a}};
let objective='',lane='',cohort=[],visitRows=[],execRows=[],outcomeIds=new Set();
const percentile=(vals,p)=>{const a=vals.filter(Number.isFinite).sort((a,b)=>a-b);return a.length?a[Math.max(0,Math.ceil(a.length*p)-1)]:null};
const average=(a)=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
function compute(){objective=byId('objectiveFilter').value;lane=byId('laneFilter').value;cohort=rowsBy.OUTCOME.filter(o=>(!objective||o.objective_id===objective)&&(!lane||o.lane===lane));outcomeIds=new Set(cohort.map(o=>o.id));visitRows=rowsBy.VISIT.filter(v=>outcomeIds.has(v.outcome_id));execRows=rowsBy.EXECUTION.filter(v=>outcomeIds.has(v.outcome_id));for(const l of data.links){const ev=execRows.filter(e=>e.function===l.f&&+e.stage===l.s+1&&e.status==='COMPLETE'&&+e.target_min>0&&e.wait_min!=='');l.ratio=percentile(ev.map(e=>+e.wait_min/+e.target_min),.95);l.pending=l.f==='IA'?null:visitRows.filter(v=>+v.stage===l.s+1&&v.status!=='PROGRESSED'&&v.pending_queue===l.f).length;l.demoM=assessment('RELATIONSHIP',l.f,l.s).m} }

const levels=[['Defined','Workflow, responsibilities and risk-lane controls documented and adopted.'],
 ['Observable','Correlated execution events, stage transitions and evidence are captured.'],
 ['Measured','Validated measures reveal flow, control effectiveness and constraints.'],
 ['Managed','Accountable intervention results in verified material improvement with safeguards preserved.'],
 ['Optimizing','Repeated, sustained improvement cycles with documented learning and monitoring.']];
const colors={'No data':['#8799a7','#e9eff3','u'],Normal:['#218351','#e0f3e8','n'],Elevated:['#bd7409','#fff0d0','e'],Constrained:['#c33d42','#fce5e4','c']};
const upper=['BS','PO','GRC','LC','PR','ENG','CR','FN'], lower=['EA','IA','DP','QA','HR','SEC','OPS','RM'];
const byId=id=>document.getElementById(id), fs=byId('functionSelect'), ss=byId('stageSelect'), context=byId('context');
const FN=Object.fromEntries(data.functions.map(f=>[f.id,f]));
const stageCenters=Array.from({length:7},(_,i)=>117+i*228);
const fpos={};
const state=r=>r===null?'No data':r>=1.5?'Constrained':r>=1?'Elevated':'Normal';
const fmt=n=>n.toLocaleString();
const S='http://www.w3.org/2000/svg';
function el(tag,attrs={},parent,text){const n=document.createElementNS(S,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;if(parent)parent.appendChild(n);return n}
function tx(parent,x,y,text,size=14,weight=400,fill='#17344b',anchor='start'){return el('text',{x,y,'font-size':size,'font-weight':weight,fill,'text-anchor':anchor},parent,text)}
function addTitle(parent,text){el('title',{},parent,text)}
function roundRoute(x1,y1,x2,y2,mid){const v=Math.sign(y2-y1),h=Math.sign(x2-x1)||1;const r=Math.min(8,Math.abs(x2-x1)/2,Math.abs(mid-y1),Math.abs(y2-mid));return 'M '+x1+' '+y1+' V '+(mid-v*r)+' Q '+x1+' '+mid+' '+(x1+h*r)+' '+mid+' H '+(x2-h*r)+' Q '+x2+' '+mid+' '+x2+' '+(mid+v*r)+' V '+y2}
function o(v,t){const x=document.createElement('option');x.value=v;x.textContent=t;return x}
for (const f of data.functions)fs.appendChild(o(f.id,f.id+' — '+f.name));
data.stages.forEach((s,i)=>ss.appendChild(o(String(i),'S'+(i+1)+' — '+s)));
compute();
const routes=byId('routes'),nodes=byId('nodes'),routeNodes=[],functionNodes={},stageNodes={};
function activate(g,fn){g.addEventListener('click',fn);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}})}
const sy=260, sh=74, sw=212;
function drawMap(){
routes.replaceChildren();nodes.replaceChildren();routeNodes.length=0;for(const m of [functionNodes,stageNodes])for(const k of Object.keys(m))delete m[k];
const step=1588/Math.max(8,upper.length,lower.length),tight=step<198;for(const k of Object.keys(fpos))delete fpos[k];
for (const [row,y] of [[upper,7],[lower,513]]) row.forEach((f,i)=>fpos[f]={x:12+i*step,y,w:step-12.5,h:74});
for(const [row,above] of [[upper,true],[lower,false]]){
 const subset=data.links.filter(l=>row.includes(l.f)).sort((a,b)=>Math.abs(fpos[a.f].x-stageCenters[a.s])-Math.abs(fpos[b.f].x-stageCenters[b.s])||a.s-b.s||a.f.localeCompare(b.f));
 const low=above?99:352,high=above?243:497;
 subset.forEach((l,j)=>{
  const p=fpos[l.f], from=data.links.filter(a=>a.f===l.f).sort((a,b)=>a.s-b.s), to=data.links.filter(a=>row.includes(a.f)&&a.s===l.s).sort((a,b)=>fpos[a.f].x-fpos[b.f].x);
  const x1=p.x+14+(p.w-28)*(from.indexOf(l)+1)/(from.length+1),x2=stageCenters[l.s]-sw*.41+sw*.82*(to.indexOf(l)+1)/(to.length+1);
  const y1=above?p.y+p.h:p.y,y2=above?sy:sy+sh;
  const mid=low+(high-low)*(j+.5)/subset.length;
  const d=roundRoute(x1,y1,x2,y2,mid), group=el('g',{class:'route-select',tabindex:'0',role:'button','aria-label':'Focus '+FN[l.f].name+' at S'+(l.s+1)+' '+data.stages[l.s],'aria-pressed':'false'},routes);
  const path=el('path',{d,fill:'none',stroke:colors[state(l.ratio)][0],class:'route route-visible','stroke-dasharray':l.f==='IA'?'4 4':'none','pointer-events':'none'},group);
  const hit=el('path',{d,class:'route-hit',fill:'none',stroke:'transparent','stroke-width':13,'vector-effect':'non-scaling-stroke','pointer-events':'stroke'},group);
  addTitle(group,FN[l.f].name+' → '+data.stages[l.s]+' · '+state(l.ratio)+' · '+(l.ratio===null?'not measured':l.ratio.toFixed(2)+'× target')+' · click to focus');
  activate(group,()=>selectPair(l.f,l.s));
  routeNodes.push({link:l,path,group,hit});
 });
}
for(const f of data.functions){
 const p=fpos[f.id],ls=data.links.filter(l=>l.f===f.id),st=state(ls.some(l=>l.ratio!==null)?Math.max(...ls.filter(l=>l.ratio!==null).map(l=>l.ratio)):null),[ink,bg]=colors[st];
 const g=el('g',{class:'node function',tabindex:'0',role:'button','aria-label':f.name+', '+st,'aria-pressed':'false'},nodes);functionNodes[f.id]=g;
 el('rect',{x:p.x,y:p.y,width:p.w,height:p.h,rx:7,fill:bg,stroke:ink,'stroke-width':1.3,class:'nodebody'},g);
 const idLabel=tx(g,p.x+10,p.y+19,f.id,16,750,ink);idLabel.setAttribute('data-role','function-id');const heatLabel=tx(g,p.x+p.w-10,p.y+18,st,tight?9.5:11.5,650,ink,'end');heatLabel.setAttribute('data-role','heat');
 f.lines.slice(0,2).forEach((line,i)=>tx(g,p.x+10,p.y+36+i*14,line.length*(tight?7.4:6.6)>p.w-14?line.slice(0,Math.floor((p.w-18)/7.4))+'…':line,12.5,650));
 // Colored stage chips mirror the orthogonal routes.
 ls.forEach((l,i)=>{const x=p.x+10+i*Math.min(23,(p.w-14)/7), y=p.y+58;el('rect',{x,y,width:tight?Math.min(20,(p.w-14)/7-2):20,height:12,rx:2,fill:colors[state(l.ratio)][0],'data-stage':l.s},g);tx(g,x+(tight?Math.min(20,(p.w-14)/7-2)/2:10),y+9,String(l.s+1),8.8,700,'white','middle')});
 activate(g,()=>{fs.value=fs.value===f.id?'':f.id;update()});
}
for(let i=0;i<7;i++){
 const x=stageCenters[i]-sw/2;
 const g=el('g',{class:'node stage',tabindex:'0',role:'button','aria-label':'S'+(i+1)+' '+data.stages[i],'aria-pressed':'false'},nodes);stageNodes[i]=g;
 el('rect',{x,y:sy,width:sw,height:sh,rx:7,fill:'#234e70',stroke:'#234e70',class:'nodebody'},g);
 tx(g,stageCenters[i],sy+16,'S'+(i+1),10.5,750,'#bad8ee','middle');
 const ls=data.stageLines[i];ls.forEach((s,j)=>tx(g,stageCenters[i],sy+(ls.length===3?34:39)+j*15,s,13,700,'white','middle'));
 if(i<6)el('path',{d:'M '+(x+sw+2)+' '+(sy+sh/2)+' h 12',stroke:'#829bad','stroke-width':1.5,fill:'none','marker-end':'url(#arrow)'},nodes);
 activate(g,()=>{ss.value=ss.value===String(i)?'':String(i);update()});
}
}
const match=(l,f,s)=>(!f||l.f===f)&&(s===null||l.s===s);
function scopeName(f,s){return f&&s!==null?FN[f].id+' · S'+(s+1)+' '+data.stages[s]:f?FN[f].id+' · '+FN[f].name:s!==null?'S'+(s+1)+' · '+data.stages[s]:'Enterprise-wide assessment'}
function maturityFor(f,s,ls){return assessment(f&&s!==null?'RELATIONSHIP':f?'FUNCTION':s!==null?'STAGE':'ENTERPRISE',f,s).m}
function selectPair(f,s){fs.value=f;ss.value=String(s);update()}
function td(tr,text){const cell=document.createElement('td');cell.textContent=text;tr.appendChild(cell);return cell}
function update(){
 compute();const f=fs.value,s=ss.value===''?null:Number(ss.value),focused=!!f||s!==null,ls=data.links.filter(l=>match(l,f,s)), scope=scopeName(f,s),m=maturityFor(f,s,ls);
 for(const {link,path,group,hit} of routeNodes){const relevant=match(link,f,s),hidden=focused&&!relevant&&!context.checked,selected=!!f&&s!==null&&relevant;path.setAttribute('stroke',colors[state(link.ratio)][0]);const name=FN[link.f].name+' → S'+(link.s+1)+' '+data.stages[link.s]+' · '+(link.ratio===null?'Not measured':link.ratio.toFixed(2)+'× target');group.setAttribute('aria-label',name+' · select trace');group.setAttribute('aria-pressed',String(selected));group.setAttribute('tabindex',hidden?'-1':'0');group.setAttribute('aria-hidden',String(hidden));group.style.display=hidden?'none':'';path.style.display=hidden?'none':'';path.style.opacity=focused?(relevant?'.98':'.12'):'.68';path.setAttribute('stroke-width',selected?'2.2':focused&&relevant?'1.65':'.85');if(group.children.length>2)group.children[2].textContent=name+' · click to focus'}
 for(const [id,g] of Object.entries(functionNodes)){const selected=f===id,related=ls.some(l=>l.f===id);const owned=data.links.filter(l=>l.f===id),valid=owned.filter(l=>l.ratio!==null),st=state(valid.length?Math.max(...valid.map(l=>l.ratio)):null),[ink,bg]=colors[st];for(const child of g.children){if(child.getAttribute('class')==='nodebody'){child.setAttribute('fill',bg);child.setAttribute('stroke',ink)}if(child.getAttribute('data-role')==='heat'){child.textContent=st;child.setAttribute('fill',ink)}if(child.getAttribute('data-role')==='function-id')child.setAttribute('fill',ink);if(child.getAttribute('data-stage')!==null){const r=owned.find(l=>l.s===+child.getAttribute('data-stage'));if(r)child.setAttribute('fill',colors[state(r.ratio)][0])}}g.classList.toggle('selected',selected);g.classList.toggle('dim',focused&&!related&&!selected);g.setAttribute('aria-pressed',String(selected))}
 for(const [i,g] of Object.entries(stageNodes)){const selected=s===Number(i),related=ls.some(l=>l.s===Number(i));g.classList.toggle('selected',selected);g.classList.toggle('dim',focused&&!related&&!selected);g.setAttribute('aria-pressed',String(selected))}
 byId('scope').textContent=scope;byId('detailScope').textContent=f||s!==null?scope:'Enterprise';
 byId('maturityState').textContent=m?'Illustrative placement · OI-M'+m:'Not applicable';
 byId('maturity').replaceChildren();
 levels.forEach(([title,criterion],i)=>{const d=document.createElement('div');d.className='level'+(m&&i+1===m?' met current':m&&i+1<m?' met':'');d.setAttribute('aria-label','OI-M'+(i+1)+' '+title+(m&&i+1===m?', current illustrative placement':''));const b=document.createElement('b');b.textContent='OI-M'+(i+1);d.append(b,document.createTextNode(title));byId('maturity').append(d)});
 byId('maturityText').textContent=m?levels[m-1][1]:'No configured function-to-stage execution relationship.';
 byId('checks').replaceChildren();
 levels.forEach(([title,criterion],i)=>{const a=assessment(f&&s!==null?'RELATIONSHIP':f?'FUNCTION':s!==null?'STAGE':'ENTERPRISE',f,s).records.find(r=>+r.level===i+1);const li=document.createElement('li'),sym=document.createElement('span'),body=document.createElement('div'),head=document.createElement('strong');sym.className=m&&i<m?'passed':'unmet';sym.textContent=m&&i<m?'✓':'○';head.textContent='OI-M'+(i+1)+' '+title+' — '+(!m?'not applicable':i<m?'demo criterion met':'not yet demonstrated');body.append(head,document.createTextNode(criterion+(a&&a.evidence_ref?' · '+a.evidence_ref:'')));li.append(sym,body);byId('checks').append(li)});
 byId('gap').textContent=!m?'No evidence assessment for this relationship.':m<5?'Next evidence needed: '+levels[m][1]:'All demonstration criteria met; reassess using sustained evidence.';
 byId('statusline').textContent=focused?ls.length+' of '+data.links.length+' relationships in focus'+(context.checked?' · unrelated links faintly visible':' · unrelated links hidden'):'All '+data.links.length+' execution relationships · hover or select a trace line to isolate its exact function + stage';
 const elements=ls.flatMap(l=>l.elements.map(e=>({...e,f:l.f,s:l.s})));
 const pending=ls.filter(l=>l.pending!==null).reduce((s,l)=>s+l.pending,0);
 byId('facts').replaceChildren();
 for(const [n,label] of [[ls.length,'relationships'],[elements.length,'reference C / H / D IDs'],[ls.some(l=>l.pending!==null)?pending:'—','demo pending outcomes']]){const v=document.createElement('div');v.className='fact';const b=document.createElement('b'),sp=document.createElement('span');b.textContent=n;sp.textContent=label;v.append(b,sp);byId('facts').append(v)}
 const tb=byId('relationships');tb.replaceChildren();byId('empty').classList.toggle('hide',!!ls.length);
 ls.forEach(l=>{const tr=document.createElement('tr'),cell=td(tr,''),btn=document.createElement('button');btn.className='link-btn';btn.type='button';btn.textContent=l.f+' · '+FN[l.f].lines.join(' ');btn.setAttribute('aria-label','Focus '+l.f+' at stage '+(l.s+1));btn.onclick=()=>selectPair(l.f,l.s);cell.append(btn);td(tr,'S'+(l.s+1)+' '+data.stages[l.s]);const p=td(tr,''),badge=document.createElement('span');badge.className='pill '+colors[state(l.ratio)][2];badge.textContent=l.ratio===null?'Not measured':l.ratio.toFixed(2)+'× '+state(l.ratio);p.append(badge);td(tr,l.pending===null?'Oversight':l.pending);td(tr,l.elements.length);td(tr,l.demoM?'OI-M'+l.demoM:'Not assessed');tb.append(tr)});
 const et=byId('elementRows');et.replaceChildren();
 elements.forEach(e=>{const tr=document.createElement('tr');td(tr,e.id);td(tr,e.owner);td(tr,e.f);td(tr,e.action);et.append(tr)});
 byId('elementSummary').textContent='Reference control / human / decision IDs ('+elements.length+')'; traceDetails(ls); updateOther();
}
const of=byId('objectiveFilter'),lf=byId('laneFilter'),cf=byId('controlFilter'),ow=byId('ownerFilter'),ef=byId('executorFilter'),os=byId('outcomeState');
let activeTab='pressure',selectedOutcome='',traceOutcomeId='';
for(const r of rowsBy.OBJECTIVE)of.appendChild(o(r.id,r.name));
for(const f of data.functions){ow.appendChild(o(f.id,f.id+' — '+f.name));ef.appendChild(o(f.id,f.id+' — '+f.name))}
for(const r of rowsBy.REFERENCE.filter(r=>r.element_type==='Control'))cf.appendChild(o(r.id,r.id));
for(const s of [...new Set(rowsBy.OUTCOME.map(o=>o.status))].sort())os.appendChild(o(s,s));
function showTab(tab){activeTab=tab;byId('maturityPanel').classList.toggle('hide',tab==='model');if(tab==='model')renderModel();else if(stale){applyModel();update()}document.querySelectorAll('[data-view]').forEach(e=>e.classList.toggle('hide',e.dataset.view!==tab));document.querySelectorAll('[data-tab]').forEach(e=>e.classList.toggle('active',e.dataset.tab===tab));if(tab==='pressure')traceDetails(data.links.filter(l=>match(l,fs.value,ss.value===''?null:+ss.value)));updateOther()}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
function factset(id,items){const box=byId(id);box.replaceChildren();for(const [v,label] of items){const a=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');a.className='fact';b.textContent=v;s.textContent=label;a.append(b,s);box.append(a)}}
function table(id,heads,rows){const host=byId(id);host.replaceChildren();const t=document.createElement('table'),h=document.createElement('thead'),tr=document.createElement('tr');heads.forEach(k=>{const cell=document.createElement('th');cell.textContent=k;tr.appendChild(cell)});h.append(tr);t.append(h);const tb=document.createElement('tbody');rows.forEach(row=>{const tr=document.createElement('tr');row.forEach(v=>{const cell=document.createElement('td');if(v instanceof HTMLElement)cell.append(v);else cell.textContent=v??'—';tr.append(cell)});tb.append(tr)});t.append(tb);host.append(t)}
function link(text,fn){const b=document.createElement('button');b.className='link-btn';b.type='button';b.textContent=text;b.onclick=fn;return b}
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'% ('+n+'/'+d+')':'Not measured';
const minFmt=n=>n===null?'—':(n/60).toFixed(1)+'h';
const sum=(a,k)=>a.reduce((s,r)=>s+(+r[k]||0),0);
const money=(n,u)=>u==='USD'?'$'+Math.round(n).toLocaleString():Math.round(n).toLocaleString()+' '+u;
const selectedStage=()=>ss.value===''?null:+ss.value+1;
function focus(f,s,tab){traceOutcomeId='';if(tab==='outcomes'){byId('outcomeSearch').value='';selectedOutcome='';os.value=''}fs.value=f||'';ss.value=s?String(s-1):'';update();showTab(tab)}
function stageFlowView(){
 const svg=byId('flowSvg');svg.replaceChildren();tx(svg,9,365,'Completed-stage elapsed times: P50 / P95',11,500,'#52697b');const totals=data.stages.map((n,i)=>{let a=visitRows.filter(v=>+v.stage===i+1);let done=a.filter(v=>v.status==='PROGRESSED');let held=a.length-done.length;return {n:a.length,out:done.length,held,p50:percentile(done.map(v=>+v.wait_min+ +v.processing_min),.5),p95:percentile(done.map(v=>+v.wait_min+ +v.processing_min),.95)}});
 const settled=totals[6].out,held=totals.reduce((s,x)=>s+x.held,0),cohortN=cohort.length;
 factset('flowFacts',[[cohortN,'cohort intake'],[settled,'settled'],[held,'not progressed'],[cohortN===settled+held?'Reconciled':'Check','cohort balance']]);
 const xs=Array.from({length:7},(_,i)=>140+i*225),y=133,scale=100/Math.max(1,cohortN);
 el('rect',{x:10,y,width:xs[0]-18,height:cohortN*scale,fill:'#8eb9db'},svg);tx(svg,18,y+27,String(cohortN),18,700);
 totals.forEach((x,i)=>{const cx=xs[i],focusStage=selectedStage()===i+1,g=el('g',{},svg);el('rect',{x:cx-103,y:8,width:206,height:65,rx:6,fill:focusStage?'#137d80':'#234e70'},g);tx(g,cx,23,'S'+(i+1),11,700,'#b9d9f2','middle');const lines=data.stageLines[i];lines.forEach((s,j)=>tx(g,cx,lines.length===3?39+j*13:44+j*15,s,12.5,700,'white','middle'));tx(g,cx,92,x.n+' in → '+x.out+' out',15,700,'#17344b','middle');tx(g,cx,111,(x.n/flowDay()).toFixed(1)+' in / '+(x.out/flowDay()).toFixed(1)+' out per day',12,400,'#52697b','middle');el('rect',{x:cx-8,y,width:16,height:x.n*scale,fill:'#315c88'},g);const end=i===6?1590:xs[i+1]-8;el('rect',{x:cx+8,y,width:Math.max(0,end-cx-8),height:x.out*scale,fill:'#8eb9db'},g);if(x.held){const yy=y+x.out*scale,th=x.held*scale;el('path',{d:'M'+(cx+8)+' '+yy+' C'+(cx+64)+' '+yy+' '+(cx+17)+' 258 '+(cx+17)+' 279 L'+(cx+17+th)+' 279 C'+(cx+17+th)+' 258 '+(cx+64)+' '+(yy+th)+' '+(cx+8)+' '+(yy+th)+'Z',fill:'#e3a04f'},g)}tx(g,cx,300,x.held+' not progressed',14,700,'#925c12','middle');tx(g,cx,319,x.n?(100*x.held/x.n).toFixed(1)+'% inbound':'No inbound',12,400,'#52697b','middle');tx(g,cx,347,minFmt(x.p50)+' / '+minFmt(x.p95),14,700,'#17344b','middle');if(i===6&&x.out>0)tx(g,cx+14,y+Math.min(x.out*scale/2+5,27),String(x.out),14,700,'#17344b')});
 const queueRows=data.functions.map(f=>[link(f.id+' · '+f.name,()=>focus(f.id,null,'outcomes')),...data.stages.map((_,i)=>{const l=data.links.find(l=>l.f===f.id&&l.s===i);return !l?'—':f.id==='IA'?'Oversight':link(String(l.pending),()=>focus(f.id,i+1,'outcomes'))}),f.id==='IA'?'—':data.links.filter(l=>l.f===f.id).reduce((n,l)=>n+(l.pending||0),0)]);
 const noOwner=data.stages.map((_,i)=>visitRows.filter(v=>+v.stage===i+1&&v.status!=='PROGRESSED'&&v.pending_queue==='NONE').length);if(noOwner.some(Boolean))queueRows.push(['No owner in your model',...noOwner,noOwner.reduce((a,b)=>a+b,0)]);queueRows.push(['Total',...totals.map(x=>x.held),held]);table('queueTable',['Responsible queue',...data.stages.map((_,i)=>'S'+(i+1)),'Total'],queueRows);
}
// Functional work flow and unique outcome flow use different units.
// Each EXECUTION sample is one dispatched invocation; status COMPLETE is a completed invocation,
// not an authorization or outcome settlement. No direct team-to-team handoffs are inferred.
let flowMode='function';
const flowPalette={Normal:'#218351',Elevated:'#bd7409',Constrained:'#c33d42','No data':'#8799a7'};
const flowState=(n,w)=>!n?'No data':w/n>=.05?'Constrained':w/n>=.02?'Elevated':'Normal';
const flowDay=()=>{const r=rowsBy.CONFIG&&rowsBy.CONFIG[0];const n=r&&parseFloat(r.period);return n>0?n:5};
const rate=n=>(n/flowDay()).toFixed(1)+'/day';
const fmtNum=n=>n.toLocaleString();
const functionOrder=['BS','EA','PO','GRC','DP','SEC','LC','HR','PR','FN','ENG','QA','CR','OPS','RM','IA'];
function workStats(arr){
 const done=arr.filter(e=>e.status==='COMPLETE'),wait=arr.filter(e=>e.status==='WAITING'),ctrl=done.filter(e=>e.element_type==='Control'),human=done.filter(e=>e.human_touch==='1').length;
 const known=done.filter(e=>e.human_touch==='0'||e.human_touch==='1').length;
 return {in:arr.length,out:done.length,open:wait.length,other:arr.length-done.length-wait.length,p95:percentile(done.filter(e=>+e.target_min>0&&e.wait_min!=='').map(e=>+e.wait_min/+e.target_min),.95),
 human,known,controls:ctrl.length,humanTypes:done.filter(e=>e.element_type!=='Control').length,fail:ctrl.filter(e=>e.result==='FAIL').length,unknown:ctrl.filter(e=>e.result==='UNKNOWN').length,unique:new Set(arr.map(e=>e.outcome_id)).size};
}
function workRow(f){return {id:f,...workStats(deliveryExec().filter(e=>e.function===f))}}
function flowColor(r){return flowPalette[flowState(r.in,r.open)]}
function flowSelection(f){
 fs.value=fs.value===f?'':f; ss.value='';update();
}
function drawWorkRibbon(parent,x1,y1,x2,y2,w,fill,opacity=1){
 if(w<=0)return;
 const xm=(x1+x2)/2;const d='M '+x1+' '+y1+' C '+xm+' '+y1+' '+xm+' '+y2+' '+x2+' '+y2+' L '+x2+' '+(y2+w)+' C '+xm+' '+(y2+w)+' '+xm+' '+(y1+w)+' '+x1+' '+(y1+w)+' Z';
 return el('path',{d,fill,opacity},parent);
}
function drawWorkSankey(rows){
 const svg=byId('workSvg');svg.replaceChildren();
 const delivery=rows.filter(r=>r.id!=='IA'),audit=rows.find(r=>r.id==='IA');
 const total=delivery.reduce((a,r)=>a+r.in,0), completed=delivery.reduce((a,r)=>a+r.out,0),open=delivery.reduce((a,r)=>a+r.open,0);
 const scale=total?Math.min(.085,590/total):.045;
 const head=94;let cursor=head;for(const r of delivery){r.h=Math.max(58,r.in*scale+24);r.y=cursor+r.h/2;cursor+=r.h+7}
 const last=cursor, srcY=head+(last-head-total*scale)/2, doneY=head+(last-head-completed*scale)/2, waitY=last+28;
 const iaH=Math.max(72,(audit?audit.in:0)*scale+24), iaY=last+126, height=iaY+iaH+40;
 svg.setAttribute('viewBox','0 0 1960 '+height);
 const defs=el('defs',{},svg), paths=el('g',{},svg), labels=el('g',{},svg);
 const xSrc=420,xFunc=660,wFunc=450,xDone=1320,xOpen=1320;
 const chosen=fs.value;
 tx(labels,235,23,'APPROVING',14,750,'#234e70','middle');tx(labels,235,43,'S1 · Demand and funding',12,500,'#52697b','middle');
 tx(labels,xFunc+wFunc/2,23,'DEFINING  ·  LETTING  ·  WORKING',14,750,'#234e70','middle');
 tx(labels,xFunc+wFunc/2,43,'Responsible functions · sampled work invocations',12,500,'#52697b','middle');
 tx(labels,1496,23,'ASSESSMENT',14,750,'#234e70','middle');tx(labels,1496,43,'S6 · Intake & assessment',12,500,'#52697b','middle');
 tx(labels,1750,23,'CLOSEOUT',14,750,'#234e70','middle');tx(labels,1750,43,'S7 · Closeout & settle',12,500,'#52697b','middle');
 const leftLabel=(y,n,line)=>{tx(labels,xSrc,y,fmtNum(n),20,750,'#17344b','middle');tx(labels,xSrc,y+18,line,11,500,'#52697b','middle');tx(labels,xSrc,y+34,rate(n),12,650,'#52697b','middle')};
 const rightLabel=(y,n,line,col)=>{tx(labels,xDone,y,fmtNum(n),20,750,col,'middle');tx(labels,xDone,y+18,line,11,500,'#52697b','middle');tx(labels,xDone,y+34,rate(n),12,650,'#52697b','middle')};
 leftLabel(Math.max(70,srcY-44),total,'delivery invocations');rightLabel(Math.max(70,doneY-44),completed,'completed invocations','#176d65');
 if(total)el('rect',{x:xSrc-8,y:srcY,width:8,height:total*scale,rx:2,fill:'#527d9b'},labels);
 if(completed)el('rect',{x:xDone,y:doneY,width:8,height:completed*scale,rx:2,fill:'#268c83'},labels);
 if(open)el('rect',{x:xOpen,y:waitY,width:8,height:open*scale,rx:2,fill:'#b76b14'},labels);
 tx(labels,1328,waitY+open*scale+17,fmtNum(open)+' open at snapshot',13,750,'#925c12','end');
 tx(labels,1328,waitY+open*scale+32,rate(open)+' difference in cohort crossings',11,500,'#925c12','end');
 let si=srcY,di=doneY,wi=waitY;
 for(const r of delivery){
  const h=flowColor(r),state=flowState(r.in,r.open),b=r.in*scale,comp=r.out*scale,w=r.open*scale,cy=r.y-b/2,dim=chosen&&chosen!==r.id?.23:1;
  const id='work-in-'+r.id,id2='work-out-'+r.id;
  for(const [gid,c1,c2] of [[id,'#7dabc8',h],[id2,h,'#2b9587']]){
    const g=el('linearGradient',{id:gid,x1:'0%',x2:'100%',y1:'0%',y2:'0%'},defs);el('stop',{offset:'0%','stop-color':c1},g);el('stop',{offset:'100%','stop-color':c2},g);
  }
  const group=el('g',{class:'work-band',tabindex:'0',role:'button','aria-label':FN[r.id].name+': '+r.in+' in, '+r.out+' completed, '+r.open+' open. Select function.','aria-pressed':String(chosen===r.id)},paths);
  drawWorkRibbon(group,xSrc,si,xFunc,cy,b,'url(#'+id+')',.82*dim);
  drawWorkRibbon(group,xFunc+wFunc,cy,xDone,di,comp,'url(#'+id2+')',.85*dim);
  drawWorkRibbon(group,xFunc+wFunc,cy+comp,xOpen,wi,w,h,.84*dim);
  if(r.other)drawWorkRibbon(group,xFunc+wFunc,cy+comp+w,xOpen,wi+w,r.other*scale,'#8799a7',.6*dim);
  // Function bodies remain visible even when their bands are de-emphasized.
  const hCard=Math.max(54,b+10),y=r.y-hCard/2;
  const card=el('g',{class:'work-node'+(chosen===r.id?' selected':''),tabindex:'0',role:'button','aria-label':'Focus '+FN[r.id].name,'aria-pressed':String(chosen===r.id)},labels);
  el('rect',{x:xFunc,y,width:wFunc,height:hCard,rx:6,fill:'#fff',stroke:chosen===r.id?'#234e70':h,'stroke-width':chosen===r.id?3:1.4},card);
  el('rect',{x:xFunc+1,y:y+4,width:5,height:hCard-8,rx:2,fill:h},card);
  tx(card,xFunc+12,y+16,r.id+' · '+FN[r.id].lines.join(' '),12.8,700);
  tx(card,xFunc+wFunc-10,y+16,state,11,750,h,'end');
  tx(card,xFunc+12,y+34,fmtNum(r.in)+' in  ·  '+fmtNum(r.out)+' completed  ·  '+fmtNum(r.open)+' open',13,700);
  tx(card,xFunc+wFunc-10,y+34,r.in?(100*r.open/r.in).toFixed(1)+'% open':'—',12,750,h,'end');
  tx(card,xFunc+12,y+48,rate(r.in)+' in  ·  '+rate(r.out)+' out',10.8,500,'#52697b');
  addTitle(group,FN[r.id].name+' · '+fmtNum(r.in)+' dispatched · '+fmtNum(r.out)+' completed · '+fmtNum(r.open)+' waiting');
  activate(group,()=>flowSelection(r.id));activate(card,()=>flowSelection(r.id));attachFunctionContext(group,r.id);attachFunctionContext(card,r.id);
  si+=b;di+=comp;wi+=w+r.other*scale;
 }
 // Audit is independent work, not a branch that holds delivery or a mandatory gate.
 el('line',{x1:16,y1:iaY-30,x2:1944,y2:iaY-30,stroke:'#b9cad5','stroke-dasharray':'4 4'},labels);
 tx(labels,24,iaY-10,'INDEPENDENT OVERSIGHT · not an engagement gate',12,700,'#52697b');
 if(audit){
  const a=audit,b=a.in*scale,comp=a.out*scale,open=a.open*scale,ay=iaY+iaH/2+3,cy=ay-b/2,dim=chosen&&chosen!=='IA'?.23:1;
  const g=el('g',{class:'work-band',role:'button',tabindex:'0','aria-label':'Internal Audit independent oversight','aria-pressed':String(chosen==='IA')},paths);
  drawWorkRibbon(g,xSrc,cy,xFunc,cy,b,'#9eb4c4',.72*dim);drawWorkRibbon(g,xFunc+wFunc,cy,xDone,cy,comp,'#9eb4c4',.72*dim);
  if(open)drawWorkRibbon(g,xFunc+wFunc,cy+comp,xDone,cy+comp,open,'#bd7409',.8*dim);
  const c=el('g',{class:'work-node',role:'button',tabindex:'0','aria-label':'Focus Internal Audit','aria-pressed':String(chosen==='IA')},labels);
  el('rect',{x:xFunc,y:ay-iaH/2+4,width:wFunc,height:iaH-8,rx:6,fill:'#eef3f7',stroke:chosen==='IA'?'#234e70':'#829bad','stroke-width':chosen==='IA'?3:1.4,'stroke-dasharray':'5 3'},c);
  tx(c,xFunc+12,ay-12,'IA · Internal Audit',14,750);
  tx(c,xFunc+12,ay+7,fmtNum(a.in)+' sampled in · '+fmtNum(a.out)+' completed · '+fmtNum(a.open)+' open',13,700);
  tx(c,xFunc+12,ay+23,rate(a.in)+' in · '+rate(a.out)+' completed',10.8,500,'#52697b');
  tx(labels,24,ay-7,fmtNum(a.in),20,750);tx(labels,24,ay+12,'oversight invocations',11,500,'#52697b');
  tx(labels,1944,ay-7,fmtNum(a.out),20,750,'#52697b','end');tx(labels,1944,ay+12,'oversight completed','11',500,'#52697b','end');
  activate(g,()=>flowSelection('IA'));activate(c,()=>flowSelection('IA'));attachFunctionContext(g,'IA');attachFunctionContext(c,'IA');
 }
 drawSponsorGates(svg,labels,xSrc,xDone,srcY,doneY,scale,total,completed);
}
function functionalFlow(){
 const rows=functionOrder.map(workRow),delivery=rows.filter(r=>r.id!=='IA'),t=workStats(deliveryExec().filter(e=>e.function!=='IA'));
 byId('approvedProcessingMode').classList.toggle('chosen',sponsorScope==='approved');byId('allStageWorkMode').classList.toggle('chosen',sponsorScope==='all');byId('approvedProcessingMode').setAttribute('aria-pressed',String(sponsorScope==='approved'));byId('allStageWorkMode').setAttribute('aria-pressed',String(sponsorScope==='all'));
 factset('workFacts',[[fmtNum(t.in),'delivery invocations in'],[fmtNum(t.out),'completed invocations out'],[fmtNum(t.open),'open invocations'],[rate(t.in),'inflow per day'],[rate(t.out),'completed per day'],[t.in?(100*t.open/t.in).toFixed(1)+'%':'—','open share of intake']]);
 drawWorkSankey(rows);
 const heads=['Responsible function','Invocations in','Completed out','Open','In / out per day','Open share','P95 queue / target','Human touch (completed, known)','Human action / decision types¹','Control FAIL / UNKNOWN²','Distinct outcomes³'];
 const values=r=>[fmtNum(r.in),fmtNum(r.out),fmtNum(r.open),rate(r.in)+' / '+rate(r.out),r.in?(100*r.open/r.in).toFixed(1)+'% · '+flowState(r.in,r.open):'—',r.p95===null?'—':r.p95.toFixed(2)+'×',pct(r.human,r.known),r.humanTypes+' / '+r.out,r.fail+' / '+r.unknown+' of '+r.controls,fmtNum(r.unique)];
 const focus=rows.find(r=>fs.value===r.id);
 table('workTable',heads,(focus?[focus]:rows).map(r=>[link(r.id+' · '+FN[r.id].name,()=>flowSelection(r.id)),...values(r)]));
 byId('workFocus').textContent=focus?FN[focus.id].name+' · '+scopeNameWork()+(focus.id==='IA'?' · independent oversight':''):'All responsible functions · '+scopeNameWork();
 byId('clearWorkFocus').disabled=!focus;byId('selectedFunctionDetails').disabled=!focus;
 byId('workDetail').classList.toggle('hide',!focus);
 if(focus){
  const a=deliveryExec().filter(e=>e.function===focus.id);
  table('workStageTable',['Workflow relationship',...heads.slice(1)],data.links.filter(l=>l.f===focus.id&&(sponsorScope==='all'||(l.s+1>=2&&l.s+1<=6))).map(l=>[link('S'+(l.s+1)+' · '+data.stages[l.s],()=>{selectPair(l.f,l.s);showTab('pressure')}),...values(workStats(a.filter(e=>+e.stage===l.s+1)))]));
 }
 byId('workBalance').textContent=(t.in===t.out+t.open&&t.other===0?'Reconciled: ':'Check state accounting: ')+fmtNum(t.in)+' in = '+fmtNum(t.out)+' complete + '+fmtNum(t.open)+' open'+(t.other?' + '+fmtNum(t.other)+' other states':'')+'. '+fmtNum(rows.find(r=>r.id==='IA').in)+' independent audit observations reported separately.';
}
function syncFlowMode(){
 byId('functionalFlow').classList.toggle('hide',flowMode!=='function');
 byId('stageFlow').classList.toggle('hide',flowMode!=='stage');
 byId('functionMode').setAttribute('aria-pressed',String(flowMode==='function'));
 byId('stageMode').setAttribute('aria-pressed',String(flowMode==='stage'));
 byId('functionMode').classList.toggle('chosen',flowMode==='function');
 byId('stageMode').classList.toggle('chosen',flowMode==='stage');
}
byId('functionMode').onclick=()=>{flowMode='function';syncFlowMode();flowView()};
byId('stageMode').onclick=()=>{flowMode='stage';syncFlowMode();flowView()};
byId('clearWorkFocus').onclick=()=>{fs.value='';ss.value='';update()};

function traceDetails(ls){
 const host=byId('tracePanel'),one=ls.length===1&&fs.value&&ss.value!=='';
 host.classList.toggle('hide',activeTab!=='pressure'||!one);if(!one||activeTab!=='pressure')return;
 const l=ls[0],ev=execRows.filter(e=>e.function===l.f&&+e.stage===l.s+1);
 const s=workStats(ev),owners=[...new Set(l.elements.map(e=>e.owner))].sort();
 byId('traceTitle').textContent=FN[l.f].name+' ↔ S'+(l.s+1)+' '+data.stages[l.s];
 byId('traceOwnerInfo').textContent='Executing party: '+l.f+' · Accountable ID owners: '+owners.join(', ')+'. '+(l.f==='IA'?'Independent oversight; no delivery-gating queue.':'Work status is separate from outcome progression.');
 factset('traceFacts',[[fmtNum(s.in),'sampled invocations'],[fmtNum(s.out),'completed invocations'],[fmtNum(s.open),'waiting invocations'],[s.p95===null?'—':s.p95.toFixed(2)+'×','P95 queue / target'],[pct(s.human,s.known),'human touch · known completed'],[s.fail+' / '+s.unknown,'control fail / unknown']]);
 const details=l.elements.filter(e=>!lane||e.lanes.split('; ').includes(lane)).map(e=>{const a=ev.filter(x=>x.parent_id===e.id),v=workStats(a);return [e.id,e.owner,e.type,e.mode,a.length,v.out,v.open,v.p95===null?'—':v.p95.toFixed(2)+'×',pct(v.human,v.known),v.fail+' / '+v.unknown,e.action]});
 table('traceReference',['Accountable ID','Owner','Type','Execution mode','In','Complete','Waiting','P95 queue / target','Human touch','FAIL / UNKNOWN','Control / action operation'],details);
 byId('traceSampleCount').textContent=fmtNum(ev.length)+' sampled invocations · showing '+Math.min(150,ev.length)+' (waiting first; then longest completed queue)';
 table('traceSamples',['Outcome','Invocation','Accountable ID','Status','Control result','Queue / target','Human touch','Evidence ref'],ev.slice().sort((a,b)=>Number(b.status==='WAITING')-Number(a.status==='WAITING')||(+b.wait_min||0)-(+a.wait_min||0)||a.id.localeCompare(b.id)).slice(0,150).map(e=>[link(e.outcome_id,()=>openTraceOutcome(e.outcome_id)),e.id,e.parent_id,e.status,e.result||'—',e.wait_min!==''&&+e.target_min>0?(+e.wait_min/+e.target_min).toFixed(2)+'×':'—',e.human_touch==='1'?'Yes':e.human_touch==='0'?'No':'—',e.evidence_ref||'—']));
 const q=visitRows.filter(v=>+v.stage===l.s+1&&v.pending_queue===l.f&&v.status!=='PROGRESSED');
 const g={};for(const v of q)g[v.status+' · '+v.reason]=(g[v.status+' · '+v.reason]||0)+1;
 byId('traceQueueNote').textContent=l.f==='IA'?'Independent oversight does not hold outcomes.':q.length?fmtNum(q.length)+' uniquely attributed pending outcomes: '+Object.entries(g).map(([k,n])=>k+' '+n).join(' · ')+'. These states identify where work waits, not proven causes.':'No outcomes waiting in this responsible queue for the selected cohort.';
}
// A trace can refer to completed work. Keep the pressure context, but temporarily
// bypass pending-queue scope for an exact clicked outcome; preserve all common cohort filters.
function openTraceOutcome(id){
 traceOutcomeId=id;os.value='';byId('outcomeSearch').value=id;selectedOutcome=id;showTab('outcomes');
}

function flowView(){
 syncFlowMode();
 // Always reconcile the outcome boundary and primary queues; render stage Sankey when selected.
 stageFlowView();
 if(flowMode==='function'){sponsorView();functionalFlow()}
}
function controlStats(es){const complete=es.filter(e=>e.status==='COMPLETE'),binary=complete.filter(e=>e.result==='PASS'||e.result==='FAIL'),adj=binary.filter(e=>e.truth==='CONFORMANT'||e.truth==='NONCONFORMANT'),nc=adj.filter(e=>e.truth==='NONCONFORMANT'),con=adj.filter(e=>e.truth==='CONFORMANT');return {complete:complete.length,waiting:es.length-complete.length,unknown:complete.filter(e=>e.result==='UNKNOWN').length,na:complete.filter(e=>e.result==='NOT_APPLICABLE').length,pass:complete.filter(e=>e.result==='PASS').length,fail:complete.filter(e=>e.result==='FAIL').length,adj:adj.length,det:pct(nc.filter(e=>e.result==='FAIL').length,nc.length),fa:pct(nc.filter(e=>e.result==='PASS').length,nc.length),fr:pct(con.filter(e=>e.result==='FAIL').length,con.length),receipt:pct(complete.filter(e=>e.receipt_verified==='1').length,complete.length),touch:pct(complete.filter(e=>e.human_touch==='1').length,complete.length),p95:minFmt(percentile(complete.filter(e=>e.wait_min!=='').map(e=>+e.wait_min),.95))}}
function controlsView(){let es=execRows.filter(e=>e.element_type==='Control'&&(!ow.value||e.owner===ow.value)&&(!cf.value||e.parent_id===cf.value)&&(!ef.value||e.function===ef.value)&&(!selectedStage()||+e.stage===selectedStage()));const t=controlStats(es);
 factset('controlFacts',[[t.complete,'completed samples'],[t.adj,'independently adjudicated binary samples'],[t.unknown,'unknown'],[t.na,'not applicable'],[t.waiting,'waiting observations'],[t.receipt,'verified receipts']]);
 const heads=['Accountable owner','Completed','Pass','Fail','Unknown','N/A','Adjudicated','Detection','False acceptance','False rejection','Receipt verified','Human referral','P95 queue'];
 const rn=data.functions.filter(f=>!ow.value||f.id===ow.value).map(f=>{const a=controlStats(es.filter(e=>e.owner===f.id));return [link(f.id+' · '+f.name,()=>{ow.value=f.id;cf.value='';controlsView()}),a.complete,a.pass,a.fail,a.unknown,a.na,a.adj,a.det,a.fa,a.fr,a.receipt,a.touch,a.p95]});
 table('controlSummary',heads,rn);
 const group={};for(const e of es)(group[e.parent_id]??=[]).push(e);table('controlDetail',['Control ID','Accountable','Responsible','Mode','Completed','Adjudicated','Detection','False acceptance','False rejection','Verified receipts','P95 queue'],Object.entries(group).sort().map(([id,a])=>{const m=controlStats(a);return [link(id,()=>{cf.value=id;controlsView()}),a[0].owner,a[0].function,a[0].mode,m.complete,m.adj,m.det,m.fa,m.fr,m.receipt,m.p95]}));
}
function valueView(){
 const host=byId('objectiveCards');host.replaceChildren();for(const obj of rowsBy.OBJECTIVE.filter(x=>!objective||x.id===objective)){const list=cohort.filter(o=>o.objective_id===obj.id),actual=sum(list,'realized_value'),plan=sum(list,'planned_value'),unrealized=sum(list.filter(o=>o.status!=='REALIZED'),'planned_value'),att=+obj.target?100*actual/+obj.target:0,a=document.createElement('article');a.className='objective-card';const h=document.createElement('h3');h.textContent=obj.name;const v=document.createElement('div');v.className='value';v.textContent=money(actual,obj.unit);const p=document.createElement('p');p.className='muted';p.textContent='Measured sample contribution · full target '+money(+obj.target,obj.unit);const bar=document.createElement('div');bar.className='bar';const inner=document.createElement('span');inner.style.width=Math.min(100,att)+'%';bar.append(inner);const c=document.createElement('p');c.textContent=att.toFixed(1)+'% of full target'+(lane?' (selected lane contribution)':'');const d=document.createElement('p');d.className='muted';d.textContent='Cohort planned '+money(plan,obj.unit)+'; planned value of not-yet-realized outcomes '+money(unrealized,obj.unit);a.append(h,v,p,bar,c,d,link('Focus objective →',()=>{of.value=obj.id;update();showTab('value')}));host.appendChild(a)}
 const states=['PROPOSED','FORMING','DELIVERED','ACCEPTED','ADOPTED','REALIZED'];
 table('stateTable',['Objective','Outcome state','Count','Planned contribution','Measured contribution'],rowsBy.OBJECTIVE.filter(x=>!objective||x.id===objective).flatMap(obj=>states.map(st=>{const a=cohort.filter(o=>o.objective_id===obj.id&&o.status===st);return [obj.name,st,a.length,money(sum(a,'planned_value'),obj.unit),money(sum(a,'realized_value'),obj.unit)]})));
 const groups={};for(const o of cohort.filter(o=>o.pending_queue)){const k=[o.objective_id,o.pending_queue,o.stage].join('|');(groups[k]??=[]).push(o)}
 table('exposureTable',['Objective','Responsible queue / stage','Pending outcomes','Planned contribution (not loss)'],Object.entries(groups).sort((a,b)=>b[1].length-a[1].length).map(([k,a])=>{const [id,f,s]=k.split('|'),obj=rowsBy.OBJECTIVE.find(o=>o.id===id);return [obj.name,link(f+' / S'+s,()=>{of.value=id;focus(f,+s,'outcomes')}),a.length,money(sum(a,'planned_value'),obj.unit)]}));
}
function outcomeView(){const q=byId('outcomeSearch').value.toUpperCase(),stage=selectedStage();const exactTrace=!!traceOutcomeId&&q===traceOutcomeId;let list=cohort.filter(o=>(exactTrace?o.id===traceOutcomeId:(!fs.value||o.pending_queue===fs.value)&&(!stage||(+o.stage===stage&&o.pending_queue)))&&(!os.value||o.status===os.value)&&(!q||o.id.includes(q)));byId('outcomeCount').textContent=list.length+' matching outcomes · showing first '+Math.min(150,list.length)+(exactTrace?' · exact trace-linked outcome (pending-queue scope bypassed)':'');
 table('outcomeTable',['Outcome','Risk lane','Objective','Lifecycle state','Pending queue','Planned','Measured'],list.slice(0,150).map(o=>[link(o.id,()=>{selectedOutcome=o.id;outcomeView()}),o.lane,o.objective_id,o.status,o.pending_queue?o.pending_queue+' / S'+o.stage:'Settled',money(+o.planned_value,o.unit),money(+o.realized_value,o.unit)]));
 const h=byId('outcomeDetail');h.replaceChildren();const o=list.find(o=>o.id===selectedOutcome);if(!o)return;
 const title=document.createElement('h3');title.textContent=o.id+' — '+o.status;h.append(title);const d=document.createElement('p');d.textContent='Outcome state is distinct from stage progression; benefit evidence: '+(o.evidence_ref||'not realized');h.append(d);
 if(sponsorKnown(o)){const panel=document.createElement('div');panel.className='outcome-sponsor-note';const sh=document.createElement('h3');sh.textContent='Sponsor authorization, funding and settlement';panel.append(sh);const entries=[['Approval',o.sponsor_approval_state+' · '+(o.sponsor_approval_ref||'no authorization receipt')],['Approved budget',sponsorMoney([o],'approved_budget_usd')],['Award commitment',sponsorMoney([o],'funding_commitment_usd')+' · '+(o.commitment_ref||'not recorded')],['Delivered / accepted',(o.delivery_ref||'not recorded')+' / '+(o.acceptance_ref||'not recorded')],['Settlement',o.settlement_state+' · '+(o.settlement_ref||'not recorded')],['External paid / internal posted',sponsorMoney([o],'external_paid_usd')+' / '+sponsorMoney([o],'internal_posted_usd')]];for(const [n,v] of entries){const pp=document.createElement('p');pp.textContent=n+': '+v;panel.append(pp)}h.append(panel)}
 for(const [id,label] of [['visitDetail','Stage visits'],['executionDetail','Sampled C/H/D executions']]){const heading=document.createElement('h3');heading.textContent=label;const box=document.createElement('div');box.id=id;box.className='tablescroll';h.append(heading,box)}
 table('visitDetail',['Stage','State','Entered','Completed','Queue mins','Active mins','Responsible queue'],visitRows.filter(v=>v.outcome_id===o.id).map(v=>['S'+v.stage,v.status,v.entered,v.completed||'—',v.wait_min||'—',v.processing_min||'—',v.pending_queue||'—']));
 table('executionDetail',['ID','Control / action','Accountable','Responsible','State','Result','Evidence ref'],execRows.filter(e=>e.outcome_id===o.id).map(e=>[e.id,e.parent_id,e.owner,e.function,e.status,e.result||'—',e.evidence_ref||'—']));
}
function updateOther(){byId('datasetInfo').textContent=cohort.length.toLocaleString()+' of '+rowsBy.OUTCOME.length.toLocaleString()+' outcomes · synthetic';if(activeTab==='flow')flowView();else if(activeTab==='controls')controlsView();else if(activeTab==='value')valueView();else if(activeTab==='outcomes')outcomeView()}
byId('goControl').onclick=()=>{ef.value=fs.value;ow.value=cf.value='';showTab('controls')};byId('goFlow').onclick=()=>showTab('flow');byId('goOutcome').onclick=()=>{traceOutcomeId='';byId('outcomeSearch').value='';selectedOutcome='';os.value='';showTab('outcomes')};
of.onchange=lf.onchange=()=>{selectedOutcome='';traceOutcomeId='';update()};ow.onchange=cf.onchange=ef.onchange=controlsView;os.onchange=outcomeView;byId('outcomeSearch').oninput=()=>{if(byId('outcomeSearch').value.toUpperCase()!==traceOutcomeId)traceOutcomeId='';outcomeView()};
byId('allReset').onclick=()=>{if(stale)applyModel();of.value=lf.value=ow.value=cf.value=ef.value=os.value=fs.value=ss.value='';byId('outcomeSearch').value='';selectedOutcome='';traceOutcomeId='';context.checked=false;flowMode='function';sponsorScope='approved';update();showTab('pressure')};
byId('csvFile').onchange=async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;try{loadActivity(parseCSV(await f.text()));applyModel();selectedOutcome='';traceOutcomeId='';update();if(activeTab==='model')renderModel();byId('datasetInfo').textContent='Loaded '+f.name+' · '+cohort.length+' matching outcomes'}catch(err){byId('datasetInfo').textContent='CSV rejected: '+err.message}};

// Contextual disposition detail: does not mutate the main flow selection, filter or geometry.
const routeKinds=['FORWARDED','RETURNED_FOR_REMEDIATION','REJECTED','HELD','WAITING','COMPLETED','NOT_RECORDED'];
const routeNames={FORWARDED:'Forwarded',RETURNED_FOR_REMEDIATION:'Returned for remediation',REJECTED:'Rejected sub-work',HELD:'Held',WAITING:'Waiting',COMPLETED:'Completed / receipt',NOT_RECORDED:'Not recorded'};
const routeState=e=>routeKinds.includes(e.disposition)&&e.route_event_id?e.disposition:'NOT_RECORDED';
const routeDest=e=>routeState(e)==='NOT_RECORDED'?'':e.destination||'';
function destName(id,kind){
 if(!id)return 'Not recorded';
 if(kind==='HELD'||kind==='WAITING')return (FN[id]?id+' · '+FN[id].name:id)+' (retained)';
 if(id==='WORKFLOW')return 'Workflow / orchestration';
 if(id==='AUDIT_RECORD')return 'Audit evidence register';
 return FN[id]?id+' · '+FN[id].name:id;
}
let detailFunction='',detailDestination='',detailFocus=null,detailAllowedStages=null;
const detailDialog=byId('functionDetailDialog'),detailStage=byId('detailStage'),detailDisposition=byId('detailDisposition');
function attachFunctionContext(node,f,allowedStages=scopeStages()){
 node.setAttribute('aria-haspopup','dialog');
 node.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();openFunctionDetail(f,node,allowedStages)});
 node.addEventListener('keydown',e=>{if(e.key==='ContextMenu'||(e.key==='F10'&&e.shiftKey)){e.preventDefault();e.stopPropagation();openFunctionDetail(f,node,allowedStages)}});
}
function openFunctionDetail(f,trigger,allowedStages=scopeStages()){
 if(!FN[f])return;
 detailFunction=f; detailDestination='';detailFocus=trigger||document.activeElement;detailAllowedStages=allowedStages;detailStage.replaceChildren(o('',allowedStages&&allowedStages.length>1?'S2–S6 processing':allowedStages?'Selected boundary stage':'All stages'));
 data.links.filter(l=>l.f===f&&(!allowedStages||allowedStages.includes(l.s+1))).forEach(l=>detailStage.appendChild(o(String(l.s+1),'S'+(l.s+1)+' · '+data.stages[l.s])));
 detailStage.value=allowedStages&&allowedStages.length===1?String(allowedStages[0]):'';detailDisposition.value='';renderFunctionDetail();
 if(!detailDialog.open){if(typeof detailDialog.showModal==='function')detailDialog.showModal();else detailDialog.setAttribute('open','')}
 if(byId('closeFunctionDetail').focus)byId('closeFunctionDetail').focus();
}
function closeFunctionDetail(){
 if(typeof detailDialog.close==='function')detailDialog.close();else detailDialog.removeAttribute('open');
 if(detailFocus&&detailFocus.isConnected&&detailFocus.focus)detailFocus.focus();
}
function detailFilter(kind,dest=''){
 detailDisposition.value=kind;detailDestination=dest;renderFunctionDetail();
}
function renderFunctionDetail(){
 if(!detailFunction)return;
 const f=detailFunction,a=execRows.filter(e=>e.function===f&&(!detailAllowedStages||detailAllowedStages.includes(+e.stage))&&(!detailStage.value||e.stage===detailStage.value));
 const s=workStats(a),recorded=a.filter(e=>routeState(e)!=='NOT_RECORDED');
 const confirmed=recorded.filter(e=>e.disposition==='FORWARDED'&&e.recipient_execution_id).length;
 byId('functionDetailTitle').textContent=f+' · '+FN[f].name;
 byId('functionDetailScope').textContent=(lane||'All risk lanes')+' · '+(objective?rowsBy.OBJECTIVE.find(o=>o.id===objective)?.name||objective:'All objectives')+' · '+(detailStage.value?'S'+detailStage.value+' '+data.stages[+detailStage.value-1]:detailAllowedStages?'S'+detailAllowedStages[0]+'–S'+detailAllowedStages[detailAllowedStages.length-1]:'All stages')+' · '+flowDay()+' business days';
 factset('detailFacts',[[fmtNum(s.in),'work invocations'],[fmtNum(s.out),'completed work'],[fmtNum(s.open),'open work'],[recorded.length+' / '+a.length,'routing data coverage']]);
 byId('detailSourceNote').textContent=!a.length?'No sampled work for this scope.':!recorded.length?'This CSV does not capture route dispositions. No destination or disposition is inferred from execution status.':recorded.some(e=>e.route_origin==='SYNTHETIC_EXPLICIT')?'Illustrative route records; not live handoff telemetry. Disposition applies to sampled sub-work, not the whole outcome.':'Route records are reported as supplied; recipient correlation does not independently establish acceptance.';
 const krows=routeKinds.map(k=>[k,a.filter(e=>routeState(e)===k)]).filter(([k,x])=>x.length||k!=='NOT_RECORDED');
 table('detailDispositionTable',['Latest disposition','Count','Share','/ business day'],krows.map(([k,x])=>[link(routeNames[k],()=>detailFilter(k)),fmtNum(x.length),pct(x.length,a.length),(x.length/flowDay()).toFixed(1)]));
 const grouped=new Map();
 for(const e of recorded){const k=routeState(e),d=routeDest(e);const key=k+'|'+d;const x=grouped.get(key)||{k,d,n:0,linked:0};x.n++;x.linked+=Number(!!e.recipient_execution_id);grouped.set(key,x)}
 const g=[...grouped.values()].sort((a,b)=>b.n-a.n||a.k.localeCompare(b.k)||a.d.localeCompare(b.d));
 table('detailDestinationTable',['Destination / retained queue','Disposition','Count','Linked recipient'],g.map(x=>[link(destName(x.d,x.k),()=>detailFilter(x.k,x.d)),routeNames[x.k],fmtNum(x.n),x.linked?fmtNum(x.linked):'—']));
 if(!g.length)byId('detailDestinationTable').textContent='No destination records in this scope.';
 byId('detailDestinationNote').textContent=recorded.length?fmtNum(confirmed)+' forwarded records include a correlated receiving invocation. Remediation destinations may be recorded without a sampled recipient receipt. Retained queues are not transfers.':'Destination and disposition records are optional; missing data is shown as not recorded.';
 const filtered=a.filter(e=>(!detailDisposition.value||routeState(e)===detailDisposition.value)&&(!detailDestination||routeDest(e)===detailDestination));
 const xLabel=(detailDisposition.value?routeNames[detailDisposition.value]:'All dispositions')+(detailDestination?' · '+destName(detailDestination,detailDisposition.value):'');
 byId('detailEventScope').textContent=xLabel+' · '+fmtNum(filtered.length)+' records'+(filtered.length>100?' · showing first 100':'');
 byId('clearDetailFilter').disabled=!detailDisposition.value&&!detailDestination;
 table('detailEventTable',['Outcome','Invocation / route ID','Control or action','Disposition','Destination','Recipient invocation','Reason'],filtered.slice().sort((a,b)=>a.stage-b.stage||a.id.localeCompare(b.id)).slice(0,100).map(e=>[
  link(e.outcome_id,()=>{closeFunctionDetail();openTraceOutcome(e.outcome_id)}),e.id+(e.route_event_id?' / '+e.route_event_id:''),e.parent_id,routeNames[routeState(e)],destName(routeDest(e),routeState(e)),e.recipient_execution_id||'—',e.disposition_reason||'—']));
}
for(const k of routeKinds)detailDisposition.appendChild(o(k,routeNames[k]));
detailStage.onchange=()=>{detailDestination='';detailDisposition.value='';renderFunctionDetail()};
detailDisposition.onchange=()=>{detailDestination='';renderFunctionDetail()};
byId('clearDetailFilter').onclick=()=>detailFilter('');
byId('closeFunctionDetail').onclick=closeFunctionDetail;
byId('selectedFunctionDetails').onclick=()=>{if(fs.value)openFunctionDetail(fs.value,byId('selectedFunctionDetails'))};
detailDialog.addEventListener('click',e=>{if(e.target===detailDialog)closeFunctionDetail()});
detailDialog.addEventListener('cancel',e=>{e.preventDefault();closeFunctionDetail()});

// Sponsor outcome bridge uses unique outcomes, never the widths of work invocations.
let sponsorScope='approved',sponsorMilestone='approved',sponsorReturnFocus=null;
const sponsorKnown=o=>!!o.sponsor_record_id&&['APPROVED','NOT_APPROVED'].includes(o.sponsor_approval_state);
const sponsorApproved=o=>sponsorKnown(o)&&o.sponsor_approval_state==='APPROVED'&&!!o.sponsor_approval_ref;
const sponsorDelivered=o=>sponsorApproved(o)&&!!o.delivery_ref;
const sponsorAccepted=o=>sponsorDelivered(o)&&!!o.acceptance_ref;
const sponsorSettled=o=>sponsorAccepted(o)&&!!o.settlement_ref&&['EXTERNAL_PAID','INTERNAL_POSTED'].includes(o.settlement_state);
const sponsorRealized=o=>sponsorSettled(o)&&o.status==='REALIZED'&&!!o.evidence_ref;
const usd=n=>money(n,'USD');
const sponsorSets={
 demand:{title:'Submitted demand',match:()=>true},approved:{title:'Authorized demand',match:sponsorApproved},
 notapproved:{title:'Not authorized / authorization not recorded',match:o=>!sponsorApproved(o)},
 active:{title:'Authorized, not yet settled',match:o=>sponsorApproved(o)&&!sponsorSettled(o)},
 delivered:{title:'Submitted deliverables',match:sponsorDelivered},accepted:{title:'Accepted outcomes',match:sponsorAccepted},
 settled:{title:'Settled outcomes',match:sponsorSettled},external:{title:'Externally paid outcomes',match:o=>sponsorSettled(o)&&o.settlement_state==='EXTERNAL_PAID'},
 internal:{title:'Internally posted outcomes',match:o=>sponsorSettled(o)&&o.settlement_state==='INTERNAL_POSTED'},
 realized:{title:'Settled outcomes with benefit evidence',match:sponsorRealized},
 noevidence:{title:'Settled outcomes without realized benefit evidence',match:o=>sponsorSettled(o)&&!sponsorRealized(o)}
};
const deliveryExec=()=>execRows.filter(e=>sponsorScope==='all'||(+e.stage>=2&&+e.stage<=6));
// S2-S6 is a stage scope. It remains useful with legacy CSV that has no funding data.
const scopeNameWork=()=>sponsorScope==='all'?'all stages':'S2–S6 functional processing';
const scopeStages=()=>sponsorScope==='all'?null:[2,3,4,5,6];
function setSponsorScope(s){sponsorScope=s;functionalFlow()}
function sponsorMoney(rows,k){const a=rows.filter(sponsorApproved);if(!a.length)return '—';return a.every(o=>o[k]!==undefined&&o[k]!==''&&Number.isFinite(+o[k]))?usd(sum(a,k)):'Not recorded'}
function sponsorCost(rows){const a=rows.filter(sponsorApproved);if(!a.length)return '—';return a.every(o=>o.external_paid_usd!==undefined&&o.external_paid_usd!==''&&o.internal_posted_usd!==undefined&&o.internal_posted_usd!=='')?usd(sum(a,'external_paid_usd')+sum(a,'internal_posted_usd')):'Not recorded'}
function sponsorFactsFor(rows){return [[sponsorMoney(rows,'approved_budget_usd'),'approved funding'],[sponsorMoney(rows,'funding_commitment_usd'),'award commitments'],[sponsorMoney(rows,'external_paid_usd'),'external payments'],[sponsorMoney(rows,'internal_posted_usd'),'internal cost posted']]}
// Macro-phase captions, without inventing extra workflow stages or functions.
// The intake/outbound bands count unique outcomes, while the central ribbons count
// work invocations. Breaks between rails explicitly indicate the change of measure.
let macroVisitSets={};
function macroRefresh(){
 macroVisitSets={};
 for(const stage of [1,6,7]){const vs=visitRows.filter(v=>+v.stage===stage);macroVisitSets[stage]={in:new Set(vs.map(v=>v.outcome_id)),out:new Set(vs.filter(v=>v.status==='PROGRESSED').map(v=>v.outcome_id))}}
}
function macroHas(o,stage,dir){return !!macroVisitSets[stage]?.[dir]?.has(o.id)}
Object.assign(sponsorSets,{
 s6_entered:{title:'S6 · Intake and assessment — entered',match:o=>macroHas(o,6,'in')},
 s6_progressed:{title:'S6 · Intake and assessment — progressed',match:o=>macroHas(o,6,'out')},
 s7_entered:{title:'S7 · Closeout and settle — entered',match:o=>macroHas(o,7,'in')},
 s7_progressed:{title:'S7 · Closeout and settle — progressed',match:o=>macroHas(o,7,'out')}
});
function drawSponsorGates(svg,labels,xSrc,xDone,srcY,doneY,scale,total,completed){
 macroRefresh();
 const known=cohort.filter(sponsorKnown),a=cohort.filter(sponsorApproved),accept=cohort.filter(sponsorAccepted),settled=cohort.filter(sponsorSettled),ben=cohort.filter(sponsorRealized);
 const paid=settled.filter(o=>o.settlement_state==='EXTERNAL_PAID').length,posted=settled.filter(o=>o.settlement_state==='INTERNAL_POSTED').length;
 const n=cohort.length,v6=macroVisitSets[6],v7=macroVisitSets[7],s6i=v6.in.size,s6o=v6.out.size,s7i=v7.in.size,s7o=v7.out.size;
 const approved=known.length?a.length:0;
 // Two proportional but independent scales. Same outcome scale at both edges; 
 // the central invocation scale is calculated by drawWorkSankey.
 const oscale=104/Math.max(1,n),midL=srcY+total*scale/2,midR=doneY+completed*scale/2;
 const lx=120,lw=230,ly=midL-62,s6x=1396,sw=200,s7x=1650,ry=midR-72;
 const blue='#527d9b',teal='#247b81',amber='#bd7409';
 const bands=el('g',{'aria-label':'Unique outcome bands; independent scale from functional work'},svg);
 // Place bands before labels to preserve clickable group targets.
 if(svg.insertBefore)svg.insertBefore(bands,labels);
 const label=(x,y,t,sub,k,anchor='start')=>{
  const g=el('g',{class:'sponsor-node',role:'button',tabindex:'0','aria-label':t+' · '+sub+' · outcome details'},labels);
  tx(g,x,y,t,17,750,'#17344b',anchor);tx(g,x,y+17,sub,10.8,600,'#52697b',anchor);activate(g,()=>openSponsorDetail(k,g));return g;
 };
 const line=(parent,x,y,t,size=11,col='#52697b',anchor='start')=>tx(parent,x,y,t,size,600,col,anchor);
 function fnGate(f,y,title,sub){
  const g=el('g',{class:'sponsor-node',role:'button',tabindex:'0','aria-label':FN[f].name+' · '+title+' · S1 details','aria-haspopup':'dialog'},labels);
  el('rect',{x:lx,y,width:lw,height:58,rx:6,fill:'#f1f6f8',stroke:'#658ba5','stroke-width':1.5},g);
  tx(g,lx+12,y+20,f+' · '+(f==='BS'?FN.BS.lines[0]:FN.EA.lines.join(' ')).slice(0,26),13.2,750,'#234e70');
  line(g,lx+12,y+38,sub,11);line(g,lx+12,y+51,'Select for S1 records',9.8);
  activate(g,()=>openFunctionDetail(f,g,[1]));attachFunctionContext(g,f,[1]);return g;
 }
 // One unbranched demand band hits the stack as a whole, not independent mandatory gates.
 drawWorkRibbon(bands,8,midL-n*oscale/2,lx,midL-n*oscale/2,n*oscale,'#7dabc8',.9);
 el('rect',{x:lx-5,y:ly-6,width:lw+10,height:134,rx:9,fill:'#e6eff5',stroke:'#b5c9d7','stroke-width':1.2},labels);
 fnGate('BS',ly,'Sponsor authorization','Demand / delegated funds');
 fnGate('EA',ly+64,'Architecture disposition','Fit / reuse / exceptions');
 label(lx,ly-33,fmtNum(n)+' submitted','Unique outcomes','demand');
 if(known.length){
  // Approval branch terminates at the outcome-to-invocation unit break.
  const ay=midL-approved*oscale/2,retained=n-approved,retY=midL+115;
  drawWorkRibbon(bands,lx+lw,ay,xSrc-24,ay,approved*oscale,blue,.84);
  if(retained>0)drawWorkRibbon(bands,lx+lw,ay+approved*oscale,lx+lw+45,retY,retained*oscale,amber,.85);
  label(lx,ly+163,fmtNum(approved)+' authorized',sponsorMoney(a,'approved_budget_usd')+' budget approved','approved');
  label(lx,ly+205,fmtNum(retained)+' not admitted','Not approved / unknown','notapproved');
 }else{
  label(lx,ly+163,'Authorization unknown','No sponsor approval record','notapproved');
 }
 line(labels,lx,ly+249,'PO executes delegated intake controls.',10.6);
 line(labels,lx,ly+266,'EA input is risk / fit dependent.',10.6);
 // Two little separator strokes make it impossible to read these widths as the same unit.
 for(const [x,cy] of [[xSrc-15,midL],[xDone+19,midR]]){
  el('line',{x1:x-3,y1:cy-58,x2:x-3,y2:cy+58,stroke:'#7592a4','stroke-width':1.4,'stroke-dasharray':'4 4'},labels);
  el('line',{x1:x+2,y1:cy-58,x2:x+2,y2:cy+58,stroke:'#7592a4','stroke-width':1.4,'stroke-dasharray':'4 4'},labels);
 }
 // Single outcome band continues from the completed-work collection to S6, then S7.
 // It is deliberately separated from the invocation rail: work completion != submission.
 drawWorkRibbon(bands,xDone+29,midR-s6i*oscale/2,s6x,midR-s6i*oscale/2,s6i*oscale,blue,.82);
 drawWorkRibbon(bands,s6x+sw,midR-s6o*oscale/2,s7x,midR-s6o*oscale/2,s6o*oscale,teal,.82);
 const s6hold=s6i-s6o,s7hold=s7i-s7o;
 if(s6hold>0)drawWorkRibbon(bands,s6x+sw,midR+s6o*oscale/2,s6x+sw+35,midR+104,s6hold*oscale,amber,.85);
 drawWorkRibbon(bands,s7x+sw,midR-s7o*oscale/2,1938,midR-s7o*oscale/2,s7o*oscale,teal,.84);
 if(s7hold>0)drawWorkRibbon(bands,s7x+sw,midR+s7o*oscale/2,s7x+sw+40,midR+104,s7hold*oscale,amber,.85);
 function stageBox(x,stage,title,enter,out,held,key){
  const g=el('g',{class:'sponsor-node',role:'button',tabindex:'0','aria-label':'S'+stage+' '+title+' · '+enter+' entered, '+out+' progressed, '+held+' retained. Outcome details.','aria-haspopup':'dialog'},labels);
  el('rect',{x,y:ry,width:sw,height:144,rx:7,fill:'#f1f6f8',stroke:'#658ba5','stroke-width':1.6},g);
  tx(g,x+12,ry+21,'S'+stage+' · '+title,12.5,750,'#234e70');
  tx(g,x+12,ry+49,fmtNum(enter)+' entered',19,750,'#17344b');
  tx(g,x+12,ry+75,fmtNum(out)+' progressed',19,750,'#247b81');
  tx(g,x+12,ry+101,fmtNum(held)+' retained',16,700,'#925c12');
  line(g,x+12,ry+125,'Select for outcome details',10.8);
  activate(g,()=>openSponsorDetail(key,g));
  g.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();openSponsorDetail(key,g)});
  return g;
 }
 stageBox(s6x,6,'Intake & assessment',s6i,s6o,s6hold,'s6_entered');
 stageBox(s7x,7,'Closeout & settle',s7i,s7o,s7hold,'s7_entered');
 if(known.length){
  label(s6x,ry+171,fmtNum(cohort.filter(sponsorDelivered).length)+' delivered','Submitted deliverable record','delivered');
  label(s7x,ry+171,fmtNum(accept.length)+' accepted','Acceptance distinct from payment','accepted');
  label(s7x,ry+214,fmtNum(settled.length)+' settled',fmtNum(paid)+' paid · '+fmtNum(posted)+' posted','settled');
  label(s7x,ry+257,fmtNum(ben.length)+' value evidenced',fmtNum(settled.length-ben.length)+' settled, evidence outstanding','realized');
 }else{
  line(labels,s6x,ry+171,'Delivery evidence not recorded',11);
  line(labels,s7x,ry+171,'Financial receipts not recorded',11);
 }
 // Labels are true workflow boundaries, not additional function groups.
 line(labels,xSrc-29,midL-84,'UNIT BREAK',9,'#52697b','end');
 line(labels,xDone+27,midR-88,'UNIT BREAK',9,'#52697b','start');
}

function sponsorView(){
 const a=cohort.filter(sponsorApproved),active=cohort.filter(sponsorSets.active.match),settled=cohort.filter(sponsorSettled),benefit=cohort.filter(sponsorRealized),known=cohort.filter(sponsorKnown);
 const ext=settled.filter(o=>o.settlement_state==='EXTERNAL_PAID'),intr=settled.filter(o=>o.settlement_state==='INTERNAL_POSTED');
 byId('sponsorCoverage').textContent=fmtNum(known.length)+' / '+fmtNum(cohort.length)+' outcomes have recorded sponsor state. '+(known.some(o=>o.sponsor_data_origin==='SYNTHETIC_EXPLICIT')?'All sponsor funding, delivery and settlement records in the supplied sample are synthetic.':'');
 byId('sponsorRecorded').classList.toggle('hide',!known.length);
 byId('sponsorMissing').classList.toggle('hide',!!known.length);
 if(!known.length)return;
 factset('sponsorBudgetFacts',sponsorFactsFor(cohort));
 byId('sponsorActiveCount').textContent=fmtNum(active.length)+' approved, not settled';
 byId('sponsorSettleCounts').textContent=fmtNum(ext.length)+' externally paid · '+fmtNum(intr.length)+' internally posted';
 byId('sponsorBenefit').textContent=fmtNum(benefit.length)+' of '+fmtNum(settled.length)+' settled outcomes have realized benefit evidence · '+fmtNum(settled.length-benefit.length)+' awaiting evidence';
 byId('sponsorBudgetNote').textContent='Award commitments are cumulative illustrative authorized commitments, including settled work. External payment and internal cost posting are distinct settlement forms; neither is ROI. Benefit measures remain in the Strategy & value view.';
}
const sponsorDialog=byId('sponsorDialog'),spSelect=byId('sponsorMilestone'),spSearch=byId('sponsorSearch');
for(const [k,x] of Object.entries(sponsorSets))spSelect.appendChild(o(k,x.title));
function openSponsorDetail(k,trigger){
 sponsorMilestone=k;spSelect.value=k;spSearch.value='';sponsorReturnFocus=trigger||document.activeElement;renderSponsorDetail();
 if(!sponsorDialog.open){if(typeof sponsorDialog.showModal==='function')sponsorDialog.showModal();else sponsorDialog.setAttribute('open','')}
 if(byId('closeSponsorDetail').focus)byId('closeSponsorDetail').focus();
}
function closeSponsorDetail(){if(typeof sponsorDialog.close==='function')sponsorDialog.close();else sponsorDialog.removeAttribute('open');if(sponsorReturnFocus&&sponsorReturnFocus.isConnected&&sponsorReturnFocus.focus)sponsorReturnFocus.focus()}
function renderSponsorDetail(){
 const k=spSelect.value||sponsorMilestone,s=sponsorSets[k]||sponsorSets.approved,arr=cohort.filter(s.match);sponsorMilestone=k;
 byId('sponsorDetailTitle').textContent=s.title;
 byId('sponsorDetailScope').textContent=fmtNum(arr.length)+' unique outcomes · '+(lane||'All risk lanes')+' · '+(objective?rowsBy.OBJECTIVE.find(o=>o.id===objective)?.name||objective:'All objectives');
 factset('sponsorDetailFacts',sponsorFactsFor(arr));
 const groups={};for(const o of arr){const close=sponsorSettled(o),q=close?'Settled':o.pending_queue?('S'+o.stage+' · '+o.pending_queue):'No open queue recorded';(groups[q]??=[]).push(o)}
 table('sponsorQueueTable',['Current outcome state / responsible queue','Outcomes','Approved funding','Committed','Settled cost'],Object.entries(groups).sort((a,b)=>b[1].length-a[1].length).map(([key,a])=>[key,fmtNum(a.length),sponsorMoney(a,'approved_budget_usd'),sponsorMoney(a,'funding_commitment_usd'),sponsorCost(a)]));
 const q=spSearch.value.toUpperCase().trim(),shown=arr.filter(o=>!q||o.id.toUpperCase().includes(q)||String(o.pending_queue||'').toUpperCase()===q);
 byId('sponsorOutcomeCount').textContent=fmtNum(shown.length)+' matching outcomes'+(shown.length>150?' · showing first 150':'');
 table('sponsorOutcomeTable',['Outcome','Lifecycle state','Current queue / stage','Budget approved','Award commitment','External paid','Internal posted','Benefit evidence'],shown.slice(0,150).map(o=>[link(o.id,()=>{closeSponsorDetail();openTraceOutcome(o.id)}),o.status,o.pending_queue?o.pending_queue+' / S'+o.stage:'Settled',sponsorMoney([o],'approved_budget_usd'),sponsorMoney([o],'funding_commitment_usd'),sponsorMoney([o],'external_paid_usd'),sponsorMoney([o],'internal_posted_usd'),o.status==='REALIZED'&&o.evidence_ref?o.evidence_ref:'—']));
}
spSelect.onchange=renderSponsorDetail;spSearch.oninput=renderSponsorDetail;
byId('closeSponsorDetail').onclick=closeSponsorDetail;
byId('approvedProcessingMode').onclick=()=>setSponsorScope('approved');byId('allStageWorkMode').onclick=()=>setSponsorScope('all');
sponsorDialog.addEventListener('click',e=>{if(e.target===sponsorDialog)closeSponsorDetail()});
sponsorDialog.addEventListener('cancel',e=>{e.preventDefault();closeSponsorDetail()});
for(const [id,k] of [['sponsorActive','active'],['sponsorPaid','settled'],['sponsorBenefitLink','noevidence']])byId(id).onclick=()=>openSponsorDetail(k,byId(id));


fs.onchange=ss.onchange=context.onchange=update;
byId('reset').onclick=()=>{fs.value='';ss.value='';context.checked=false;update()};
const seedModel=/*@SEED_MODEL@*/;
const typeIcons=/*@TYPE_ICONS@*/;
// ---------------------------------------------------------------------------
// Factory model editor. The model (functions, elements, RACI) is the source of
// the reference topology; recorded activity is re-attributed to it by element.
// Reference implementation: no sign-in, roles, approval or storage by design.
// ---------------------------------------------------------------------------
const TYPES={P:['Policy',1],C:['Control',2],E:['Evidence',3],A:['AI element',5],H:['Human action',0],D:['Decision',4]};
const CSV_TYPE={C:'Control',H:'Human Action',D:'Decision'};
const LANES=['L1','L2','L3','L4'],LANE_NAME={L1:'Contained',L2:'Limited exposure',L3:'Controlled production',L4:'Critical exposure'};
const LOCKED=['BS','EA','IA'],MAX_FN=24,NO_OWNER='NONE';
const clone=x=>JSON.parse(JSON.stringify(x));
let M=clone(seedModel),undoStack=[],dirty=false,stale=false,modelMode='functions',modelFn='EA',modelLane='',modelSide='r',paint='R',raciLimit=60,excluded=0;
let base=null;
const live=()=>M.elements.filter(e=>!e.retired);
const fByKey=k=>M.functions.find(f=>f.key===k);
const code=k=>{const f=fByKey(k);return f?f.code:'?'};
const finalKey=k=>{let n=0;while(M.merged[k]&&n++<50)k=M.merged[k];return fByKey(k)?k:null};
const h=(tag,props={},...kids)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='class')n.className=v;else if(k in n&&k!=='list')n[k]=v;else n.setAttribute(k,v)}for(const c of kids.flat())if(c!==null&&c!==undefined)n.append(c);return n};
const icon=t=>h('img',{src:'data:image/png;base64,'+typeIcons[TYPES[t][1]],alt:TYPES[t][0],title:TYPES[t][0],class:'ticon'});
const scopeClass=e=>e.lanes.length===1?'chip-'+e.lanes[0]:'chip-common';
const plural=(n,s)=>n.toLocaleString()+' '+s+(n===1?'':'s');

// --- Activity re-attribution ------------------------------------------------
function captureBase(rows,elKey,fnKey){base={rows,elKey,fnKey}}
captureBase(records,Object.fromEntries(M.elements.map(e=>[e.id,e.key])),Object.fromEntries(M.functions.map(f=>[f.code,f.key])));
function applyModel(){
 const E=new Map(M.elements.map(e=>[e.key,e])),execFn=new Map(),held=new Map(),out=[];excluded=0;
 const mapFn=c=>{const k=base.fnKey[c],f=k&&finalKey(k);return f?code(f):null};
 const kept=[];
 for(const r of base.rows){if(r.kind!=='EXECUTION')continue;const e=E.get(base.elKey[r.parent_id]);if(!e||e.retired||!CSV_TYPE[e.type]||!e.lanes.includes(r.lane)){excluded++;continue}
  const n={...r,parent_id:e.id,owner:code(e.a),function:code(e.r),stage:String(e.stage),mode:e.mode};execFn.set(r.id,n.function);if(r.status==='WAITING')held.set(r.outcome_id+'|'+r.stage+'|'+r.function,n.function);kept.push(n)}
 for(const n of kept)if(!['WORKFLOW','AUDIT_RECORD',''].includes(n.destination||''))n.destination=n.disposition==='WAITING'||n.disposition==='HELD'?n.function:execFn.get(n.recipient_execution_id)||mapFn(n.destination)||n.destination;
 const refs=live().filter(e=>CSV_TYPE[e.type]&&e.stage>0),linkSet=new Set(refs.map(e=>code(e.r)+'|'+e.stage));
 const queue=(o,s,q)=>{if(!q)return q;const f=held.get(o+'|'+s+'|'+q)||mapFn(q);return f&&linkSet.has(f+'|'+s)?f:NO_OWNER};
 for(const r of base.rows){
  if(r.kind==='VISIT')out.push({...r,pending_queue:queue(r.outcome_id,r.stage,r.pending_queue)});
  else if(r.kind==='OUTCOME')out.push({...r,pending_queue:queue(r.id,r.stage,r.pending_queue)});
  else if(r.kind==='MATURITY'){if(!r.function){out.push(r);continue}const k=base.fnKey[r.function];if(k&&fByKey(k))out.push({...r,function:code(k)})}
  else if(!['EXECUTION','FUNCTION','REFERENCE'].includes(r.kind))out.push(r)}
 for(const f of M.functions)out.push({kind:'FUNCTION',id:f.code,name:f.short||f.name,description:f.lines.join('|')});
 for(const e of refs)out.push({kind:'REFERENCE',id:e.id,function:code(e.r),stage:String(e.stage),description:e.text,element_type:CSV_TYPE[e.type],owner:code(e.a),mode:e.mode,applicable_lanes:e.lanes.join('; ')});
 records=out.concat(kept);indexRows();for(const k of ['EXECUTION','REFERENCE'])rowsBy[k]??=[];Object.assign(data,model());
 for(const k of Object.keys(FN))delete FN[k];for(const f of data.functions)FN[f.id]=f;
 const rest=M.functions.map(f=>f.code),known=['BS','EA','PO','GRC','DP','SEC','LC','HR','PR','FN','ENG','QA','CR','OPS','RM'].map(k=>fByKey(k)?.code).filter(Boolean);
 functionOrder.splice(0,functionOrder.length,...known,...rest.filter(c=>!known.includes(c)&&c!=='IA'),'IA');
 const up=['BS','PO','GRC','LC','PR','ENG','CR','FN'].map(k=>fByKey(k)?.code).filter(Boolean),lo=['EA','IA','DP','QA','HR','SEC','OPS','RM'].map(k=>fByKey(k)?.code).filter(Boolean);
 for(const c of rest)if(!up.includes(c)&&!lo.includes(c))(up.length<=lo.length?up:lo).push(c);
 upper.splice(0,upper.length,...up);lower.splice(0,lower.length,...lo);
 const refill=(s,first,items)=>{const v=s.value;s.replaceChildren(o('',first),...items);s.value=v;if(s.selectedIndex<0)s.value=''};
 const names=()=>data.functions.map(f=>o(f.id,f.id+' — '+f.name));
 refill(fs,'All functions',names());refill(ow,'All owners',names());refill(ef,'All executors',names());refill(cf,'All controls',rowsBy.REFERENCE.filter(r=>r.element_type==='Control').map(r=>o(r.id,r.id)));
 byId('mapFacts').textContent='Seven workflow stages · '+data.functions.length+' accountable / executing functions · '+data.links.length+' execution relationships';
 const orphan=rowsBy.OUTCOME.filter(x=>x.pending_queue===NO_OWNER).length,changed=diffModel().total;
 const bits=[];if(changed)bits.push('Showing a customized model ('+plural(changed,'change')+' from the reference). Recorded activity is the same sample, re-attributed to your model.');if(excluded)bits.push(plural(excluded,'activity record')+' left out because the element was retired or no longer applies to that lane.');if(orphan)bits.push(plural(orphan,'pending outcome')+' no longer '+(orphan===1?'has':'have')+' a function performing work at that stage.');
 byId('modelBanner').textContent=bits.join(' ');byId('modelBanner').classList.toggle('hide',!bits.length);
 compute();drawMap();stale=false;
}
// --- Model operations -------------------------------------------------------
function change(fn){const before=JSON.stringify(M);const msg=fn();if(typeof msg==='string'){say(msg,true);renderModel();return false}undoStack.push(before);if(undoStack.length>30)undoStack.shift();dirty=stale=true;say('');renderModel();return true}
function say(t,bad){const n=byId('modelMsg');n.textContent=t;n.classList.toggle('bad',!!bad)}
function nextId(c,t){let n=M.reserved[c+'-'+t]||0;const p=c+'-'+t+'-';for(const e of M.elements)for(const id of [e.id,...e.former])if(id.startsWith(p))n=Math.max(n,+id.slice(p.length)||0);return p+String(n+1).padStart(3,'0')}
function setOwner(e,k){if(e.a===k)return;e.former.push(e.id);e.a=k;e.id=nextId(code(k),e.type);tidy(e)}
function tidy(e){e.i=[...new Set(e.i)].filter(k=>k!==e.a&&k!==e.r);e.c=[...new Set(e.c)].filter(k=>k!==e.a&&k!==e.r&&!e.i.includes(k))}
function setRole(e,k,role){
 if(role==='A'){setOwner(e,k);return}
 if(role==='R'){e.r=k;tidy(e);return}
 if(role===''&&(e.a===k||e.r===k))return 'Every element needs one accountable and one responsible function. Assign that role to another function instead.';
 if((role==='C'||role==='I')&&(e.a===k||e.r===k))return code(k)+' is already accountable or responsible for '+e.id+', which covers being consulted or informed.';
 e.c=e.c.filter(x=>x!==k);e.i=e.i.filter(x=>x!==k);if(role==='C')e.c.push(k);if(role==='I')e.i.push(k)}
function splitName(n){const w=n.replace(/ \/ /g,' ').split(' ');if(n.length<=22||w.length<2)return [n];let a='',i=0;while(i<w.length-1&&(a+' '+w[i]).trim().length<=Math.max(20,n.length/2)){a=(a+' '+w[i]).trim();i++}return [a||w[0],w.slice(a?i:1).join(' ')]}
const okCode=c=>/^[A-Z][A-Z0-9]{1,4}$/.test(c);
function renameCode(f,c){c=c.trim().toUpperCase();if(c===f.code)return '';if(LOCKED.includes(f.key))return f.code+' is fixed: the dashboard drawings use it for intake or independent oversight. You can change its name.';if(!okCode(c)||c===NO_OWNER)return 'Use 2 to 5 letters or digits, starting with a letter.';if(M.functions.some(x=>x.code===c))return c+' is already in use.';
 const own=M.elements.filter(e=>e.a===f.key);f.code=c;for(const e of own){const id=c+'-'+e.type+'-'+e.id.split('-').pop();e.former.push(e.id);e.id=M.elements.some(x=>x!==e&&x.id===id)?nextId(c,e.type):id}}
function removeFn(k,to){for(const e of M.elements){if(e.a===k)setOwner(e,to);if(e.r===k)e.r=to;e.c=e.c.map(x=>x===k?to:x);e.i=e.i.map(x=>x===k?to:x);tidy(e)}M.merged[k]=to;M.functions=M.functions.filter(f=>f.key!==k);modelFn=to}
function checks(){
 const out=[],L=live(),ids=new Map(M.elements.map(e=>[e.key,e]));
 for(const e of L){
  if(e.type!=='P'&&!e.stage)out.push(['Fix',e,'No workflow stage, so it cannot appear in the workflow.']);
  if(!e.lanes.length)out.push(['Fix',e,'Applies to no risk lane.']);
  if(!e.text.trim())out.push(['Fix',e,'No description.']);
  if(e.type==='C'&&!e.links.some(k=>ids.get(k)?.type==='E'&&!ids.get(k).retired))out.push(['Fix',e,'Control has no active evidence receipt.']);
  if(e.type==='D'&&/^triggered/i.test(e.mode)&&!e.trigger.trim())out.push(['Review',e,'Decision has no trigger.']);
  for(const k of e.links)if(!ids.has(k)||ids.get(k).retired){out.push(['Review',e,'Linked to '+(ids.get(k)?.id||k)+', which is not active.']);break}
  if(e.r==='IA'&&e.a!=='IA')out.push(['Review',e,'Internal Audit performs work owned by '+code(e.a)+'. That can weaken audit independence.']);
  if(e.a==='IA'&&e.r!=='IA')out.push(['Review',e,'Audit work is performed by '+code(e.r)+', not by Internal Audit.']);
 }
 if(finalKey('QA')&&finalKey('QA')===finalKey('ENG'))out.push(['Review',null,'Quality Assurance and Engineering are now the same function ('+code(finalKey('ENG'))+'). The model relies on whoever verifies work being independent of whoever produces it.']);
 for(const f of M.functions)if(!L.some(e=>e.a===f.key||e.r===f.key))out.push(['Review',null,f.code+' owns and performs nothing yet.']);
 return out}
function diffModel(){
 const S=new Map(seedModel.elements.map(e=>[e.key,e])),F=new Map(seedModel.functions.map(f=>[f.key,f])),rows=[];
 for(const f of M.functions){const s=F.get(f.key);if(!s)rows.push(['Function added',f.code,f.name]);else{const d=[];if(s.code!==f.code)d.push('code '+s.code+' → '+f.code);if(s.name!==f.name)d.push('name');for(const k of ['owner','performer','accountability'])if(s[k]!==f[k])d.push(k==='owner'?'policy owner':k);if(d.length)rows.push(['Function changed',f.code,d.join(', ')])}}
 for(const s of seedModel.functions)if(!fByKey(s.key))rows.push(['Function removed',s.code,'Work moved to '+code(finalKey(s.key))]);
 const at=k=>{const f=fByKey(k)||F.get(k);return f?f.code:k};
 for(const e of M.elements){const s=S.get(e.key);if(!s){if(!e.retired)rows.push(['Element added',e.id,e.text]);continue}if(e.retired){rows.push(['Element retired',e.id,e.text]);continue}
  const d=[];if(s.a!==e.a)d.push('accountable '+F.get(s.a).code+' → '+at(e.a)+' (was '+s.id+')');else if(s.id!==e.id)d.push('ID was '+s.id);if(s.r!==e.r)d.push('responsible '+F.get(s.r).code+' → '+at(e.r));for(const [k,n] of [['c','consulted'],['i','informed']])if([...s[k]].sort().join()!==[...e[k]].sort().join())d.push(n);if(s.stage!==e.stage)d.push('stage '+(s.stage?'S'+s.stage:'policy')+' → '+(e.stage?'S'+e.stage:'policy'));if(s.lanes.join()!==e.lanes.join())d.push('lanes '+(e.lanes.join(', ')||'none'));for(const k of ['text','trigger','adverse','mode'])if(s[k]!==e[k])d.push(k==='text'?'description':k==='adverse'?'adverse result':k);if([...s.links].sort().join()!==[...e.links].sort().join())d.push('links');if(d.length)rows.push(['Element changed',e.id,d.join('; ')])}
 return {rows,total:rows.length}}
// --- Files ------------------------------------------------------------------
function download(name,text,type){const u=URL.createObjectURL(new Blob([text],{type})),a=h('a',{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
const stamp=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const modelJSON=()=>JSON.stringify({...M,savedOn:stamp()},null,1);
function readModel(text){
 const x=JSON.parse(text);if(!x||x.format!=='openedf-model'||x.schema!==1)throw Error('This is not an openEDF™ model file.');
 const str=(v,n)=>{if(typeof v!=='string'||v.length>4000)throw Error('Unexpected value in '+n+'.');return v},arr=(v,n)=>{if(!Array.isArray(v))throw Error('Expected a list in '+n+'.');return v};
 const key=v=>{if(!/^[A-Za-z0-9-]{1,40}$/.test(str(v,'a key')))throw Error('Invalid key.');return v};
 const fnRows=arr(x.functions,'functions');if(!fnRows.length||fnRows.length>MAX_FN)throw Error('A model needs 1 to '+MAX_FN+' functions.');if(arr(x.elements,'elements').length>10000)throw Error('Too many elements.');
 const functions=fnRows.map(f=>{const c=str(f.code,'function code');if(!okCode(c)||c===NO_OWNER)throw Error('Invalid function code '+c.slice(0,12)+'.');const r={key:key(f.key),code:c,name:str(f.name,c),lines:arr(f.lines,c).slice(0,2).map(v=>str(v,c)),owner:str(f.owner,c),performer:str(f.performer,c),accountability:str(f.accountability,c),modes:arr(f.modes,c).slice(0,4).map(v=>str(v,c))};if(f.short!==undefined)r.short=str(f.short,c);return r});
 const K=new Set(functions.map(f=>f.key));if(K.size!==functions.length||new Set(functions.map(f=>f.code)).size!==functions.length)throw Error('Function codes must be unique.');
 for(const k of LOCKED)if(!functions.some(f=>f.key===k&&f.code===k))throw Error('The model must keep '+k+'.');
 const refs=(v,n)=>{const a=arr(v,n);for(const k of a)if(!K.has(k))throw Error(n+' names an unknown function.');return [...a]};
 const elements=x.elements.map(e=>{const id=str(e.id,'element ID');if(!/^[A-Z][A-Z0-9]{1,4}-[PCEAHD]-\d{3,5}$/.test(id))throw Error('Invalid element ID '+id.slice(0,20)+'.');if(!TYPES[e.type])throw Error(id+' has an unknown type.');if(!Number.isInteger(e.stage)||e.stage<0||e.stage>7)throw Error(id+' has an invalid stage.');const r=refs([e.a,e.r],id),lanes=arr(e.lanes,id);if(lanes.some(l=>!LANES.includes(l)))throw Error(id+' has an unknown lane.');
  if(id.split('-')[0]!==functions.find(f=>f.key===e.a).code||id.split('-')[1]!==e.type)throw Error(id+' does not match its accountable function and type.');
  return {key:key(e.key),id,type:e.type,a:r[0],r:r[1],c:refs(e.c,id),i:refs(e.i,id),stage:e.stage,lanes:LANES.filter(l=>lanes.includes(l)),mode:str(e.mode,id),text:str(e.text,id),trigger:str(e.trigger,id),adverse:str(e.adverse,id),links:arr(e.links,id).map(key),basis:str(e.basis,id),former:arr(e.former,id).map(v=>str(v,id)),retired:e.retired===true}});
 if(new Set(elements.map(e=>e.id)).size!==elements.length||new Set(elements.map(e=>e.key)).size!==elements.length)throw Error('Element IDs must be unique.');
 const merged={},reserved={};for(const [k,v] of Object.entries(x.merged||{}))merged[key(k)]=key(v);for(const [k,v] of Object.entries(x.reserved||{}))if(Number.isInteger(v))reserved[key(k)]=v;
 return {format:'openedf-model',schema:1,name:str(x.name,'the model name'),functions,elements,merged,reserved}}
function modelMarkdown(){
 const t=s=>String(s).replace(/\|/g,'\\|').replace(/\s*\n\s*/g,' ').replace(/</g,'&lt;'),out=[],idOf=new Map(M.elements.map(e=>[e.key,e])),L=live(),d=diffModel();
 out.push('# '+t(M.name),'','Saved '+stamp()+'. '+plural(M.functions.length,'function')+', '+plural(L.length,'active element')+', '+plural(d.total,'change')+' from the openEDF™ reference model v0.2.','','The ID prefix is the accountable function. R = responsible, A = accountable, C = consulted, I = informed.','');
 for(const f of M.functions){out.push('## '+f.code+' | '+t(f.name),'',t(f.accountability),'','- Policy owner: '+t(f.owner),'- Typical performer: '+t(f.performer),'');
  for(const ty of Object.keys(TYPES)){const a=L.filter(e=>e.a===f.key&&e.type===ty).sort((x,y)=>x.id.localeCompare(y.id));if(!a.length)continue;out.push('### '+TYPES[ty][0],'','| ID | Stage | Lanes | R | C | I | Description | Trigger | Linked |','|---|---|---|---|---|---|---|---|---|');for(const e of a)out.push('| '+[e.id,e.stage?'S'+e.stage:'Policy',e.lanes.join(', '),code(e.r),e.c.map(code).join(', '),e.i.map(code).join(', '),t(e.text),t(e.trigger),e.links.map(k=>idOf.get(k)?.id).filter(Boolean).join(', ')].join(' | ')+' |');out.push('')}}
 if(d.total){out.push('## Changes from the reference model','','| Change | Item | Detail |','|---|---|---|');for(const r of d.rows)out.push('| '+r.map(t).join(' | ')+' |');out.push('')}
 return out.join('\n')}
function activityCSV(){if(stale)applyModel();const keys=sampleCSV.slice(0,sampleCSV.indexOf('\n')).replace('\r','').split(','),q=v=>{v=v===undefined||v===null?'':String(v);return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};return keys.join(',')+'\n'+records.map(r=>keys.map(k=>q(r[k])).join(',')).join('\n')+'\n'}
function loadActivity(rows){
 const by={};for(const r of rows)(by[r.kind]??=[]).push(r);
 for(const k of ['OUTCOME','VISIT','EXECUTION','MATURITY','OBJECTIVE','CONFIG','STAGE'])if(!by[k])throw Error('Missing record type '+k);
 if(by.OUTCOME.some(x=>!by.OBJECTIVE.some(y=>y.id===x.objective_id)))throw Error('Unresolved objective link');
 if(by.EXECUTION.some(e=>!['COMPLETE','WAITING'].includes(e.status)))throw Error('Expected COMPLETE or WAITING execution states');
 const id=new Map(live().map(e=>[e.id,e])),fc=Object.fromEntries(M.functions.map(f=>[f.code,f.key])),bad=[];
 for(const x of by.EXECUTION){const e=id.get(x.parent_id);if(!e)bad.push(x.parent_id+' is not an active element in your model');else if(code(e.r)!==x.function||String(e.stage)!==x.stage)bad.push(x.parent_id+' is performed by '+code(e.r)+' at S'+e.stage+' in your model, but the file says '+x.function+' at S'+x.stage)}
 if(bad.length)throw Error(plural(bad.length,'activity row')+' do not match the current model. First: '+bad[0]+'. Load the matching model first.');
 captureBase(rows,Object.fromEntries([...id].map(([i,e])=>[i,e.key])),fc)}
// --- Rendering --------------------------------------------------------------
function options(sel,list,val){sel.replaceChildren(...list.map(([v,t])=>o(v,t)));sel.value=val;return sel}
const fnOptions=()=>M.functions.map(f=>[f.key,f.code+' — '+f.name]);
function renderModel(){
 for(const b of document.querySelectorAll('[data-mode]')){b.classList.toggle('chosen',b.dataset.mode===modelMode);b.setAttribute('aria-pressed',String(b.dataset.mode===modelMode))}
 for(const s of document.querySelectorAll('[data-mview]'))s.classList.toggle('hide',s.dataset.mview!==modelMode);
 const c=checks(),d=diffModel(),fix=c.filter(x=>x[0]==='Fix').length;
 byId('modelStatus').textContent=plural(M.functions.length,'function')+' · '+plural(live().length,'active element')+' · '+plural(d.total,'change')+' from reference · '+(fix?plural(fix,'item')+' to fix':'no errors')+(dirty?' · unsaved':'');
 byId('modelUndo').disabled=!undoStack.length;if(document.activeElement!==byId('modelName'))byId('modelName').value=M.name;
 if(modelMode==='functions')renderFunctions();else if(modelMode==='raci')renderRaci();else renderChecks(c,d)}
function renderFunctions(){
 if(!fByKey(modelFn))modelFn=M.functions[0].key;const L=live(),f=fByKey(modelFn);
 byId('fnList').replaceChildren(...M.functions.map(x=>h('button',{type:'button',class:'fnbtn'+(x.key===modelFn?' chosen':''),onclick:()=>{modelFn=x.key;say('');renderModel()}},h('b',{},x.code),h('span',{},x.name),h('small',{},'owns '+L.filter(e=>e.a===x.key).length+' · performs '+L.filter(e=>e.r===x.key).length))));
 const text=(label,k,area)=>{const n=h(area?'textarea':'input',{value:f[k],maxLength:1000,onchange:()=>change(()=>{const v=n.value.trim();if(k==='name'){if(!v)return 'A function needs a name.';if(v!==f.name){f.name=v;delete f.short;f.lines=splitName(v)}}else f[k]=v})});if(area)n.rows=2;return h('label',{class:'field'},label,n)};
 const cd=h('input',{value:f.code,maxLength:5,disabled:LOCKED.includes(f.key),onchange:()=>change(()=>renameCode(f,cd.value))});
 const to=options(h('select',{}),[['','Choose who takes over'],...fnOptions().filter(([k])=>k!==f.key&&k!=='IA')],'');
 const rm=h('button',{type:'button',onclick:()=>{if(!to.value){say('Choose which function takes over '+f.code+'’s work before removing it.',true);return}const k=f.key,t=to.value,n=code(t);if(change(()=>removeFn(k,t)))say(f.code+' removed. Its work moved to '+n+' with new IDs; the former IDs are kept on each element.')}},'Remove function');
 byId('fnForm').replaceChildren(h('div',{class:'fngrid'},h('label',{class:'field codefield'},'Code',cd),text('Name','name'),text('Policy owner','owner'),text('Typical performer','performer')),text('Accountability','accountability',true),LOCKED.includes(f.key)?h('p',{class:'muted'},f.code+' keeps its code and cannot be removed, because the dashboard drawings use it for '+(f.key==='IA'?'independent oversight':'intake')+'. Everything else about it can change.'):h('div',{class:'toolbar'},h('label',{class:'field'},'Remove and move work to',to),rm));
 options(byId('modelLane'),[['','All risk lanes'],...LANES.map(l=>[l,l+' '+LANE_NAME[l]])],modelLane);
 byId('sideR').classList.toggle('chosen',modelSide==='r');byId('sideA').classList.toggle('chosen',modelSide==='a');byId('sideR').setAttribute('aria-pressed',String(modelSide==='r'));byId('sideA').setAttribute('aria-pressed',String(modelSide==='a'));
 const mine=M.elements.filter(e=>e[modelSide]===f.key&&(!modelLane||e.lanes.includes(modelLane))&&(!e.retired||byId('showRetired').checked)),order='CADHEP';
 const cols=[0,1,2,3,4,5,6,7].map(s=>{const a=mine.filter(e=>e.stage===s).sort((x,y)=>order.indexOf(x.type)-order.indexOf(y.type)||x.id.localeCompare(y.id));return h('div',{class:'wcol'},h('div',{class:'whead'+(s?'':' policy')},s?'S'+s+' '+data.stages[s-1]:'Policy (outside the flow)'),...(a.length?a.map(card):[h('p',{class:'muted'},'Nothing here')]))});
 byId('worksheet').replaceChildren(...cols)}
function card(e){const other=modelSide==='r'?(e.a!==e.r?'owned by '+code(e.a):''):(e.a!==e.r?'performed by '+code(e.r):'');return h('button',{type:'button',class:'wcard type-'+e.type+(e.retired?' retired':''),onclick:()=>openElement(e)},h('span',{class:'wid'},icon(e.type),h('span',{class:'chip '+scopeClass(e)},e.id),e.retired?h('small',{},'retired'):null),h('span',{},e.text),h('small',{},[e.lanes.length===4?'All lanes':e.lanes.join(', ')||'No lane',other].filter(Boolean).join(' · ')))}
function raciRows(){const s=byId('raciStage').value,l=byId('raciLane').value,t=byId('raciType').value,f=byId('raciFn').value;return live().filter(e=>(s===''||String(e.stage)===s)&&(!l||e.lanes.includes(l))&&(!t||e.type===t)&&(!f||[e.a,e.r,...e.c,...e.i].includes(f)))}
function renderRaci(){
 const keep=byId('raciFn').value;options(byId('raciFn'),[['','All functions'],...fnOptions()],keep);if(byId('raciFn').selectedIndex<0)byId('raciFn').value='';
 for(const b of document.querySelectorAll('[data-paint]')){b.classList.toggle('chosen',b.dataset.paint===paint);b.setAttribute('aria-pressed',String(b.dataset.paint===paint))}
 const rows=raciRows(),F=M.functions,tb=h('tbody',{});
 for(const e of rows.slice(0,raciLimit)){const tr=h('tr',{},h('th',{scope:'row',class:'rid'},h('button',{type:'button',class:'link-btn',onclick:()=>openElement(e)},e.id),h('small',{title:e.text},(e.stage?'S'+e.stage+' ':'Policy ')+e.text)));
  for(const f of F){const r=[e.r===f.key?'R':'',e.a===f.key?'A':'',e.c.includes(f.key)?'C':'',e.i.includes(f.key)?'I':''].join('');tr.append(h('td',{},h('button',{type:'button',class:'rc'+(r?' rc-'+r:''),'aria-label':e.id+', '+f.code+': '+(r||'no role'),onclick:()=>{const was=e.id;if(change(()=>{return setRole(e,f.key,paint)})&&was!==e.id)say(was+' is now '+e.id+', because the ID prefix names the accountable function.')}},r.split('').join('/'))))}tb.append(tr)}
 byId('raciTable').replaceChildren(h('table',{class:'raci'},h('thead',{},h('tr',{},h('th',{},'Element'),...F.map(f=>h('th',{title:f.name},f.code)))),tb));
 byId('raciCount').textContent='Showing '+Math.min(raciLimit,rows.length).toLocaleString()+' of '+plural(rows.length,'element');byId('raciMore').classList.toggle('hide',rows.length<=raciLimit);
 const L=live();table('raciRoll',['Function','Accountable','Responsible','Consulted','Informed',...data.stages.map((_,i)=>'S'+(i+1)+' performs')],F.map(f=>[link(f.code+' · '+f.name,()=>{modelFn=f.key;modelMode='functions';renderModel()}),L.filter(e=>e.a===f.key).length,L.filter(e=>e.r===f.key).length,L.filter(e=>e.c.includes(f.key)).length,L.filter(e=>e.i.includes(f.key)).length,...data.stages.map((_,i)=>L.filter(e=>e.r===f.key&&e.stage===i+1).length||'—')]))}
function renderChecks(c,d){
 byId('checkNote').textContent=c.length?plural(c.length,'finding')+'. "Fix" items leave the model incomplete; "Review" items may be intentional.':'No findings.';
 table('checkTable',['Level','Item','Finding'],c.slice(0,200).map(([l,e,t])=>[l,e?link(e.id,()=>openElement(e)):'—',t]));
 byId('diffNote').textContent=d.total?plural(d.total,'change')+' from the openEDF™ reference model v0.2.':'This is the unmodified openEDF™ reference model v0.2.';
 table('diffTable',['Change','Item','Detail'],d.rows.slice(0,300).map(r=>r))}
// --- Element dialog ---------------------------------------------------------
const elDialog=byId('elementDialog');let editing=null;
function openElement(e){
 editing=e;const isNew=!e;byId('elTitle').textContent=isNew?'New element':e.id;byId('elFormer').textContent=e&&e.former.length?'Former IDs: '+e.former.join(', '):'';
 options(byId('elType'),Object.entries(TYPES).map(([k,v])=>[k,v[0]]),e?e.type:'C');byId('elType').disabled=!isNew;
 options(byId('elStage'),[['0','Policy (outside the flow)'],...data.stages.map((s,i)=>[String(i+1),'S'+(i+1)+' '+s])],String(e?e.stage:2));
 options(byId('elA'),fnOptions(),e?e.a:modelFn);options(byId('elR'),fnOptions(),e?e.r:modelFn);
 const box=(id,items,on)=>byId(id).replaceChildren(...items.map(([v,t])=>h('label',{class:'check'},h('input',{type:'checkbox',value:v,checked:on.includes(v)}),' '+t)));
 box('elLanes',LANES.map(l=>[l,l]),e?e.lanes:LANES);box('elC',M.functions.map(f=>[f.key,f.code]),e?e.c:[]);box('elI',M.functions.map(f=>[f.key,f.code]),e?e.i:[]);
 for(const [id,k] of [['elText','text'],['elTrigger','trigger'],['elAdverse','adverse'],['elMode','mode']])byId(id).value=e?e[k]:'';
 byId('elLinks').value=e?e.links.map(k=>M.elements.find(x=>x.key===k)?.id).filter(Boolean).join(', '):'';
 byId('elReceiptWrap').classList.toggle('hide',!isNew);byId('elReceipt').checked=true;byId('elRetire').classList.toggle('hide',isNew);byId('elRetire').textContent=e&&e.retired?'Restore':'Retire';byId('elError').textContent='';
 if(!elDialog.open)elDialog.showModal();byId(isNew?'elText':'elClose').focus()}
const picked=id=>[...byId(id).querySelectorAll('input:checked')].map(x=>x.value);
function saveElement(){
 const type=byId('elType').value,stage=+byId('elStage').value,text=byId('elText').value.trim(),lanes=picked('elLanes'),err=t=>{byId('elError').textContent=t};
 if(!text)return err('Describe what this element does.');if(!lanes.length)return err('Choose at least one risk lane.');if(type!=='P'&&!stage)return err('Only a policy sits outside the workflow. Choose a stage.');if(type==='P'&&stage)return err('A policy sits outside the workflow. Choose "Policy (outside the flow)".');
 const names=byId('elLinks').value.split(/[,;\s]+/).filter(Boolean).map(s=>s.toUpperCase()),keys=[];for(const n of names){const x=M.elements.find(e=>e.id===n);if(!x)return err(n+' is not an element in this model.');if(x!==editing)keys.push(x.key)}
 const vals={r:byId('elR').value,c:picked('elC'),i:picked('elI'),stage,lanes,text,trigger:byId('elTrigger').value.trim(),adverse:byId('elAdverse').value.trim(),mode:byId('elMode').value.trim(),links:[...new Set(keys)]},owner=byId('elA').value;let note='';
 const ok=change(()=>{
  if(editing){const e=editing,was=e.id;Object.assign(e,vals);setOwner(e,owner);tidy(e);if(was!==e.id)note=was+' is now '+e.id+', because the ID prefix names the accountable function.'}
  else{const make=(t,v)=>{const id=nextId(code(owner),t);let k='X-'+id,n=1;while(M.elements.some(x=>x.key===k))k='X'+(++n)+'-'+id;const e={key:k,id,type:t,a:owner,basis:'Added locally',former:[],retired:false,...v};M.elements.push(e);tidy(e);return e};const e=make(type,{...vals,mode:vals.mode||{P:'Standing policy (outside flow)',C:'Automated rule / evidence check',E:'Automated evidentiary receipt',A:'AI-assisted preparation / analysis',H:'Conditional human execution',D:'Human decision'}[type]});note=e.id+' added.';
   if(type==='C'&&byId('elReceipt').checked){const r=make('E',{r:vals.r,c:[],i:[],stage,lanes:[...lanes],text:'Records the result of '+e.id+' with source, version, time and verifier.',trigger:'When '+e.id+' runs',adverse:'Missing or unverifiable receipt is not a pass',mode:'Automated evidentiary receipt',links:[e.key]});e.links.push(r.key);note=e.id+' and its evidence receipt '+r.id+' added.'}}});
 if(ok){elDialog.close();say(note)}}
// --- Wiring -----------------------------------------------------------------
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{modelMode=b.dataset.mode;say('');renderModel()};
for(const b of document.querySelectorAll('[data-paint]'))b.onclick=()=>{paint=b.dataset.paint;renderModel()};
options(byId('raciStage'),[['','All stages'],['0','Policy (outside the flow)'],...data.stages.map((s,i)=>[String(i+1),'S'+(i+1)+' '+s])],'2');options(byId('raciLane'),[['','All risk lanes'],...LANES.map(l=>[l,l+' '+LANE_NAME[l]])],'');options(byId('raciType'),[['','All elements'],...Object.entries(TYPES).map(([k,v])=>[k,v[0]])],'C');
for(const id of ['raciStage','raciLane','raciType','raciFn'])byId(id).onchange=()=>{raciLimit=60;renderModel()};
byId('raciMore').onclick=()=>{raciLimit+=120;renderModel()};
byId('modelLane').onchange=()=>{modelLane=byId('modelLane').value;renderModel()};byId('showRetired').onchange=renderModel;
byId('sideR').onclick=()=>{modelSide='r';renderModel()};byId('sideA').onclick=()=>{modelSide='a';renderModel()};
byId('modelName').onchange=()=>change(()=>{const v=byId('modelName').value.trim();if(!v)return 'Give the model a name.';M.name=v});
byId('addFn').onclick=()=>{const c=byId('newCode').value.trim().toUpperCase(),n=byId('newName').value.trim();if(change(()=>{if(M.functions.length>=MAX_FN)return 'This reference build draws up to '+MAX_FN+' functions.';if(!okCode(c)||c===NO_OWNER)return 'Use a code of 2 to 5 letters or digits, starting with a letter.';if(M.functions.some(f=>f.code===c))return c+' is already in use.';if(!n)return 'Give the function a name.';let k=c,i=1;while(fByKey(k)||M.merged[k]||seedModel.functions.some(f=>f.key===k))k=c+'-'+(++i);M.functions.push({key:k,code:c,name:n,lines:splitName(n),owner:'',performer:'',accountability:'',modes:['','','','']});modelFn=k})){byId('newCode').value=byId('newName').value='';say(c+' added. Add its elements, or assign it work in the RACI view.')}};
byId('addEl').onclick=()=>openElement(null);
byId('elSave').onclick=saveElement;byId('elClose').onclick=()=>elDialog.close();
byId('elRetire').onclick=()=>{const e=editing;if(change(()=>{e.retired=!e.retired})){elDialog.close();say(e.id+(e.retired?' retired. Its ID will not be reused.':' restored.'))}};
byId('modelUndo').onclick=()=>{if(!undoStack.length)return;M=JSON.parse(undoStack.pop());dirty=stale=true;say('Last change undone.');renderModel()};
byId('modelReset').onclick=()=>{if(change(()=>{M=clone(seedModel)}))say('Back to the reference model. Undo restores your version.')};
const fileBase=()=>M.name.replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,60)||'openEDF_model';
byId('modelSave').onclick=()=>{download(fileBase()+'.json',modelJSON(),'application/json');dirty=false;renderModel();say('Model saved to your downloads. Load the .json file to continue later.')};
byId('modelMd').onclick=()=>{download(fileBase()+'.md',modelMarkdown(),'text/markdown');say('Markdown saved. It is for reading and review; only the .json file can be loaded again.')};
byId('modelCsv').onclick=()=>{download(fileBase()+'_activity.csv',activityCSV(),'text/csv');say('Activity CSV saved in the format this dashboard loads. Use it as a template for your own records.')};
byId('modelFile').onchange=async ev=>{const f=ev.target.files&&ev.target.files[0];ev.target.value='';if(!f)return;try{if(f.size>2e7)throw Error('The file is too large.');const m=readModel(await f.text());if(change(()=>{M=m})){dirty=false;renderModel();say('Loaded '+f.name+'.')}}catch(e){say('Model not loaded. '+(e instanceof SyntaxError?'The file is not valid JSON.':e.message),true)}};
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
applyModel();
update();
