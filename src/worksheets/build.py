from pathlib import Path
from collections import defaultdict, Counter
import csv, json, base64, re, sys, textwrap
from lxml import etree as ET
from PIL import Image, ImageFont
root=Path(__file__).resolve().parent
# Writes to Function_Views/ unless another folder is given: python3 src/worksheets/build.py /tmp/out
out=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root.parent.parent/'Function_Views'
for d in ('SVG','DrawIO','Register'): (out/d).mkdir(exist_ok=True,parents=True)
types={'H':'Human Action','P':'Policy','C':'Control','E':'Evidence','D':'Decision','A':'AI Task'}
icon={k:base64.b64encode((root/f'icon{i}.png').read_bytes()).decode() for i,k in enumerate(types)}
stages={1:'GAP & Priority / APQC Business Alignment',2:'Definition of Done',3:'Risk Lane Determination',4:'Form & Post Outcome-Based Contract',5:'Qualification & Award',6:'Intake & Assessments',7:'Closeout & Settle'}
caps={1:'C01 / C08',2:'C01',3:'C09',4:'C02',5:'C02 / C03 / C09',6:'C03 / C04 / C05 / C06 / C09',7:'C07 / C08 / C09'}
lanes={'L1':'Contained','L2':'Limited exposure','L3':'Controlled production','L4':'Critical exposure'}
lane_desc={'L1':'Verified containment; permitted public/synthetic or approved low-sensitivity noncustomer data; no productive path.',
'L2':'Approved non-sensitive internal exposure; no sensitive/customer data or privileged production.',
'L3':'Bounded production change without critical trigger; enhanced applicable assurance.',
'L4':'Critical services, regulated sensitive data, privileged infrastructure or systemic exposure; explicit required designated authorities.'}
pal={'Common':'#dce2e7','L1':'#b9e0a5','L2':'#99ffff','L3':'#ffd966','L4':'#f19c99'}
def readcsv(p): return list(csv.DictReader((root/p).open(encoding='utf-8-sig')))
def writecsv(p, rows, fields=None):
 if not rows and fields is None: return
 with (out/'Register'/p).open('w',newline='',encoding='utf-8-sig') as fo:
  w=csv.DictWriter(fo,fieldnames=fields or list(rows[0])); w.writeheader(); w.writerows(rows)
def rows(p):return [l.split('|') for l in (root/p).read_text().splitlines() if l.strip() and not l.startswith('#')]
ix={r['Prefix']:r for r in readcsv('original_index.csv')}
old=readcsv('original_register.csv')
byold={i['ID']:i for i in old}
cs={a[0]:a[1:] for a in rows('controls.psv')}
ds={a[0]:a[1:] for a in rows('decisions.psv')}
hs={a[0]:a[1:] for a in rows('humans.psv')}
ais={a[0]:a[1] for a in rows('ai.psv')}
ps={a[0]:a[1:] for a in rows('policies.psv')}
# Stage & lane applicability overlays. The original common ID/color is retained even when a check is
# applicable only in certain lanes. Human alternatives prevent duplicated decision gates.
limited={
 'QA-C-006':['L2','L3','L4'],'QA-A-006':['L2','L3','L4'],'QA-E-006':['L2','L3','L4'],
 'CR-C-005':['L2','L3','L4'],'CR-C-006':['L2','L3','L4'],'CR-C-007':['L2','L3','L4'],
 'OPS-C-005':['L2','L3','L4'],'OPS-C-006':['L3','L4'],'OPS-C-007':['L2','L3','L4'],
 'PO-D-007':['L1','L2','L3'],'FN-D-007':['L1','L2','L3'],
}
def applicable(id,scope):
 if id in limited:return limited[id]
 if id.split('-')[1] in ('A','E') and id.replace('-'+id.split('-')[1]+'-','-C-') in limited:return limited[id.replace('-'+id.split('-')[1]+'-','-C-')]
 return list(lanes) if scope=='Common' else [scope]
assert set(cs)=={i['ID'].replace('-C-','-') for i in old if i['Element type']=='Control'}
assert set(ais)<=set(cs)
assert all(x[1] in ('AUTO','AUG','IND') for x in cs.values())
assert all(x[0] in ix for x in cs.values())
for f in ix:
 assert len(ps[f])==sum(i['Element type']=='Policy' and i['Function']==f for i in old)
mode_labels={'AUTO':'Automated rule / evidence check','AUG':'AI-assisted + verified rule / evidence check','IND':'Independent automated/qualified verification','HUMAN':'Conditional human execution','DECISION':'Human decision','POLICY':'Standing policy (outside flow)','EVIDENCE':'Automated evidentiary receipt','AI':'AI-assisted preparation / analysis'}
internal={}
for r in old:
 id=r['ID']; owner,k,n=id.split('-'); key=owner+'-'+n; stage=next((s for s,name in stages.items() if name==r['Workflow stage']),0)
 scope=r['Scope']; item=dict(id=id,owner=owner,kind=k,scope=scope,stage=stage,old=r['Description'],source=r['Design basis'],lanes=applicable(id,scope),active=True)
 exec_,mode,check,fail=cs.get(key,('','','','')) if k!='P' else ('','','','')
 if k=='P':
  item.update(executor=owner,mode='POLICY',desc=ps[owner][int(n)-1],invocation='Policy-time; only applicable lane(s); not an engagement-stage action',failure='',superseded='')
 elif k=='C':
  invocation=('Only for selected audit sample under independent audit plan; never engagement gate' if owner=='IA' else 'When control applicable to outcome, scope and stage; evaluate documented trigger and current policy')
  if owner in ('CR','OPS') and n in ('005','006','007','010','011','012','013','014','015','016'):invocation+='; only for applicable authorized operational change/transition'
  if id in limited: invocation+='; applies only '+', '.join(item['lanes'])
  item.update(executor=exec_,mode=mode,desc=check,invocation=invocation,failure=fail,superseded='')
 elif k=='E':
  item.update(executor=exec_,mode='EVIDENCE',desc='Captures '+r['Description'][0].lower()+r['Description'][1:].rstrip('.')+'; emits evaluation receipt with outcome, source/version references and exceptions. Links actual authoritative records only.',invocation='Generated as a receipt/output of '+owner+'-C-'+n+'; missing proof is explicitly logged, never fabricated',failure='',superseded='')
 elif k=='A':
  if key in ais: item.update(executor=exec_,mode='AI',desc=ais[key],invocation='When semantic extraction, synthesis, analysis or evidence triage adds value; verified sources and independent checks required; no AI authority',failure='Unverified or conflicting AI result is not conformance evidence; route uncertainty to responsible verifier',superseded='')
  else: item.update(executor='',mode='RETIRED',active=False,desc=r['Description'],invocation='Superseded by deterministic control / receipt; no separate AI task',failure='',superseded=owner+'-C-'+n)
 elif k=='H':
  if id in hs:
   ex,trigger,desc=hs[id];item.update(executor=ex,mode='HUMAN',desc=desc,invocation=trigger,failure='Record actual result; unresolved evidence remains HOLD or referral, not automatic pass',superseded='')
  else:
   item.update(executor='',mode='RETIRED',active=False,desc=r['Description'],invocation='Routine human processing removed; objective checks/evidence automated or AI-assisted; judgment routed only as required',failure='',superseded=owner+'-C-'+n+'; '+owner+'-E-'+n+(' ; '+owner+'-A-'+n if key in ais else ''))
 elif k=='D':
  if id in ds:
   ex,trigger,desc=ds[id];item.update(executor=ex,mode='DECISION',desc=desc,invocation=trigger,failure='Record named authority, decision, scope, rationale and expiry; hold affected progression when applicable authorization absent; non-gating oversight actions remain separate',superseded='')
  else:
   item.update(executor='',mode='RETIRED',active=False,desc=r['Description'],invocation='No standalone human decision: rule result/receipt or route to existing authorized decision when substantive judgment is needed',failure='',superseded=owner+'-C-'+n+'; '+owner+'-E-'+n)
 internal[id]=item
active={k:i for k,i in internal.items() if i['active']}
# Consolidated decision references are not universally serial. These edges map related receipts and applicable decision authority.
# Map any superseded individual decision to the actual retained decision(s), where a specific authority exists.
decision_routes={
'EA':{3:['EA-D-001','EA-D-002'],4:['EA-D-002','EA-D-014'],5:['EA-D-005','EA-D-015'],6:['EA-D-006','EA-D-016'],7:['EA-D-017']},
'BS':{1:['BS-D-001'],2:['BS-D-001'],4:['BS-D-005','BS-D-014'],5:['BS-D-005'],7:['BS-D-007']},
'PO':{1:['PO-D-002'],2:['PO-D-002'],4:['PO-D-002','PO-D-014'],5:['PO-D-002'],6:['PO-D-006'],7:['PO-D-007','PO-D-015']},
'PR':{4:['PR-D-004'],5:['PR-D-005','PR-D-014'],6:['PR-D-006','PR-D-015'],7:['PR-D-007']},
'LC':{1:['LC-D-003'],2:['LC-D-003'],3:['LC-D-003'],4:['LC-D-004','LC-D-014'],5:['LC-D-005','LC-D-015'],6:['LC-D-006'],7:['LC-D-007']},
'FN':{1:['FN-D-001'],2:['FN-D-001'],3:['FN-D-001','FN-D-005'],4:['FN-D-001','FN-D-005'],5:['FN-D-005','FN-D-014'],6:['FN-D-006'],7:['FN-D-007','FN-D-015']},
'GRC':{1:['GRC-D-003'],2:['GRC-D-003'],3:['GRC-D-003','GRC-D-014'],4:['GRC-D-003'],5:['GRC-D-005','GRC-D-012','GRC-D-015'],6:['GRC-D-006','GRC-D-013','GRC-D-016'],7:['GRC-D-007','GRC-D-017']},
'SEC':{1:['SEC-D-006'],2:['SEC-D-006'],3:['SEC-D-005'],4:['SEC-D-006'],5:['SEC-D-005','SEC-D-014'],6:['SEC-D-006','SEC-D-015'],7:['SEC-D-016']},
'DP':{1:['DP-D-003'],2:['DP-D-003'],3:['DP-D-003'],4:['DP-D-005'],5:['DP-D-005','DP-D-014'],6:['DP-D-006','DP-D-015'],7:['DP-D-006']},
'QA':{1:['QA-D-006'],2:['QA-D-006'],3:['QA-D-006'],4:['QA-D-014'],5:['QA-D-006','QA-D-014'],6:['QA-D-006','QA-D-015'],7:['QA-D-006','QA-D-015']},
'ENG':{5:['ENG-D-006','ENG-D-015'],6:['ENG-D-006','ENG-D-015']},
'CR':{5:['CR-D-005'],6:['OPS-D-011','OPS-D-013','OPS-D-015']},
'OPS':{5:['OPS-D-011','OPS-D-013','OPS-D-015'],6:['OPS-D-011','OPS-D-013','OPS-D-015'],7:['OPS-D-007']},
'IA':{1:['IA-D-001'],2:['IA-D-007'],3:['IA-D-007'],4:['IA-D-007'],5:['IA-D-007'],6:['IA-D-007','IA-D-013'],7:['IA-D-007','IA-D-013']},
'HR':{1:['HR-D-005'],2:['HR-D-005'],3:['HR-D-005'],4:['HR-D-005'],5:['HR-D-005','HR-D-012'],6:['HR-D-006'],7:['HR-D-006']},
'RM':{1:['RM-D-007'],2:['RM-D-007'],3:['RM-D-007'],4:['RM-D-007'],5:['RM-D-007'],6:['RM-D-007','RM-D-016'],7:['RM-D-007','RM-D-016']}
}
def related_decisions(i):
 o,k,n=i['id'].split('-')
 if k=='P':return []
 ids=decision_routes.get(o,{}).get(i['stage'],[])
 if o+'-D-'+n in ds:ids=list(dict.fromkeys([o+'-D-'+n]+ids))
 return [j for j in ids if j in active and j!=i['id'] and set(active[j]['lanes'])&set(i['lanes'])]
def bundle_ids(i,k):
 o,_,n=i['id'].split('-')
 if i['kind']=='P':return []
 base=f'{o}-{k}-{n}'
 refs=[base] if base in active and base!=i['id'] else []
 if i['scope']!='Common':
  # Lane-specific item uses the common objective at the same stage when relevant.
  refs += [a['id'] for a in active.values() if a['owner']==o and a['kind']==k and a['scope']=='Common' and a['stage']==i['stage'] and a['id']!=i['id'] and set(a['lanes'])&set(i['lanes'])]
 return list(dict.fromkeys(refs))
def policy_ids(i):
 return [j['id'] for j in active.values() if j['owner']==i['owner'] and j['kind']=='P' and j['id']!=i['id'] and set(j['lanes'])&set(i['lanes']) and (i['scope']!='Common' or j['scope']=='Common')]
def join(a): return '; '.join(a)
for i in internal.values():
 if not i['active'] and i['kind']=='D':
  ds2=related_decisions(i)
  if ds2:i['superseded']+='; '+join(ds2)
def record(i):
 return {'ID':i['id'],'Accountable function (ID prefix)':i['owner'],'Accountable function name':ix[i['owner']]['Function'],'Element type':types[i['kind']],'Status':'ACTIVE' if i['active'] else 'RETIRED / CONSOLIDATED','Scope / color':i['scope'],'Applicable risk lanes':join(i['lanes']),'Workflow stage':stages.get(i['stage'],'Policy-time / outside flow'),'Capability reference':caps.get(i['stage'],'C09'),'Responsible executing function':i['executor'],'Responsible executing function name':ix[i['executor']]['Function'] if i['executor'] else 'Not an active step','Execution mode':mode_labels.get(i['mode'],i['mode']),'Action / control operation / output':i['desc'],'Activation / decision trigger':i['invocation'],'Adverse or unknown result / escalation':i['failure'],'Related governing policy IDs':join(policy_ids(i)),'Associated control IDs':join(bundle_ids(i,'C')),'Associated evidence IDs':join(bundle_ids(i,'E')),'Associated AI IDs':join(bundle_ids(i,'A')),'Associated human task IDs':join(bundle_ids(i,'H')),'Related decision / referral IDs (conditional, alternatives)':join(related_decisions(i)),'v0.1 wording':i['old'],'Superseded by / disposition':i['superseded'],'Design basis':i['source']}
allrows=[record(i) for i in internal.values()]
writecsv('EDF_Element_Register_v0.2.csv',[record(i) for i in active.values()])
writecsv('EDF_v0.1_to_v0.2_Traceability.csv',allrows)
exec_items=[i for i in active.values() if i['kind']!='P']
writecsv('EDF_Execution_Register.csv',[record(i) for i in sorted(exec_items,key=lambda i:(i['executor'],i['stage'],i['scope'],i['owner'],i['kind'],i['id']))])
writecsv('EDF_Delegation_Register.csv',[{'ID':i['id'],'Accountable function':i['owner'],'Responsible function':i['executor'],'Stage':stages[i['stage']],'Lane scope':i['scope'],'Applicable lanes':join(i['lanes']),'Execution mode':mode_labels[i['mode']],'Operation':i['desc'],'Control owner remains accountable':'Yes','Required adoption':'Confirm actual delegation, authority, independence and access restrictions before enabling'} for i in exec_items if i['executor']!=i['owner']])
writecsv('EDF_Control_Execution_Specification.csv',[{'Control ID':i['id'],'Accountable function':i['owner'],'Responsible executing function':i['executor'],'Stage':stages[i['stage']],'Scope':i['scope'],'Applicable lanes':join(i['lanes']),'Mode':mode_labels[i['mode']],'Validation operation':i['desc'],'Invocation':i['invocation'],'PASS':'All applicable stated criteria are verified against authorized current sources; applicable required specific human decisions exist; record source-bound receipt','FAIL / UNKNOWN':i['failure'],'NOT APPLICABLE':'Record authorized applicability predicate, profile/policy version and rationale; unknown is not N/A','Evidence receipt ID':i['id'].replace('-C-','-E-'),'AI support ID':join(bundle_ids(i,'A')),'Decision referrals, not extra gates':join(related_decisions(i)),'Policy IDs':join(policy_ids(i))} for i in active.values() if i['kind']=='C'])
# Reconcile old handoffs to active responsible control/decision, not a retired human task.
handoffs=[]
for r in readcsv('original_handoffs.csv'):
 a,b=r['Evidence ID'],r['Recipient action/decision ID']
 assert a in active
 oldb=b
 if b not in active:
  b=b.replace('-H-','-C-').replace('-D-','-C-').replace('-A-','-C-')
 assert b in active,(oldb,b)
 handoffs.append({'Evidence ID':a,'Accountable evidence owner':active[a]['owner'],'Responsible producing function':active[a]['executor'],'Recipient active ID':b,'Recipient accountable owner':active[b]['owner'],'Recipient executing function':active[b]['executor'],'Former recipient ID':oldb,'Relationship':r['Relationship'],'Notes':'Reference to verified evidence, not a new serial review; apply when relevant and never infer authority.'})
# Add existing decision alternatives and relevant evidence paths, illustrating reuse rather than serial gates.
extra=[
 ('GRC-E-003','PO-C-003','Current classified profile is matched to original scope declaration at end of risk determination; prior source declaration is available before the check, not dependent on its final receipt.'),
 ('EA-E-001','PO-C-001','Architecture capability match and duplicate/boundary evidence enriches authorized outcome drafting.'),
 ('EA-E-004','PR-C-004','Verified architecture obligation references are included in RFQ automatically; no separate EA posting review.'),
 ('EA-E-005','EA-D-005','Only unresolved material proposed design deviation or required expert determination is referred; otherwise reuse rule result.'),
 ('EA-E-006','EA-D-006','Only consequential actual-version design ambiguity/deviation triggers architecture decision.'),
 ('EA-E-015','EA-D-015','Critical architecture design decision only where specifically required; dossier assembled by Procurement before decision.'),
 ('EA-E-016','EA-D-016','Critical as-built independent evidence informs specifically required architecture concurrence; Engineering retains admission responsibility.'),
 ('EA-E-016','ENG-C-015','Exact critical architecture evidence and actual required concurrence inform critical admission prerequisites.'),
 ('QA-E-008','PO-C-007','Contained independent verification from delegated Engineering supports commercial acceptance prerequisite; no separate QA gate.'),
 ('QA-E-009','PO-D-007','Contained quality dossier supports named acceptor decision.'),
 ('QA-E-015','PO-D-015','Critical independent QA result and mandated dispositions inform L4 acceptor.'),
 ('GRC-E-012','PR-D-005','L3 enhanced residual-risk evidence informs authorized commercial signatory; no automatic Award.'),
 ('GRC-E-015','PR-D-014','Critical residual-risk dossier and actual required authorization support designated Award signatory.'),
 ('OPS-E-012','OPS-D-013','Verified production readiness/recovery evidence informs service authority; no additional CR release decision.'),
 ('CR-E-013','OPS-D-013','Verified bounded progression or triggered breach evidence informs service authority if fresh decision required.'),
 ('OPS-E-014','OPS-D-015','Critical verified operational readiness dossier informs designated service release authority.'),
 ('GRC-E-016','OPS-D-015','Actual critical risk decision when required, with independent control evidence, supports separate service decision.'),
 ('PO-E-015','FN-D-015','Actual authorized critical acceptance is independent settlement input, not Finance authorization.'),
 ('FN-E-015','RM-C-016','Critical settlement decision and reconciliation retained separately from release/acceptance.')]
for a,b,rel in extra:
 assert a in active and b in active
 handoffs.append({'Evidence ID':a,'Accountable evidence owner':active[a]['owner'],'Responsible producing function':active[a]['executor'],'Recipient active ID':b,'Recipient accountable owner':active[b]['owner'],'Recipient executing function':active[b]['executor'],'Former recipient ID':'New explicit link','Relationship':rel,'Notes':'Dossier references may be assembled before decision; linkage of the signed authority is verified after decision. Not a new serial gate.'})
for h in handoffs:
 if h['Evidence ID']=='PO-E-003' and h['Recipient active ID']=='GRC-C-003':
  h['Relationship']='Verified original scope/exposure declaration (source fields, available before final profile check) informs deterministic risk classification. Receipt of profile-reference check follows classification; no cyclic prerequisite.'
 if h['Evidence ID']=='BS-E-002' and h['Recipient active ID']=='FN-C-001':
  h['Relationship']='Verified benefit case and funding inputs support automated budget availability, cost-center and authorized delegation validation under Product; Finance retains funding control ownership.'
writecsv('EDF_Cross_Function_Handoffs_v0.2.csv',handoffs)
stats=[]
for f,r in ix.items():
 owned=[i for i in active.values() if i['owner']==f]; executed=[i for i in exec_items if i['executor']==f]
 stats.append({'Prefix':f,'Function':r['Function'],'Accountability':r['Accountability'],'Active owned IDs':len(owned),'Owned controls':sum(i['kind']=='C' for i in owned),'Controls executed here':sum(i['kind']=='C' for i in executed),'Controls delegated out':sum(i['kind']=='C' and i['executor']!=f for i in owned),'Controls delegated in':sum(i['kind']=='C' and i['owner']!=f for i in executed),'Active decisions executed here':sum(i['kind']=='D' for i in executed),'Triggered/specific human action types executed here':sum(i['kind']=='H' for i in executed),'Retired/consolidated owned IDs':sum(not i['active'] and i['owner']==f for i in internal.values())})
writecsv('EDF_Function_Index_v0.2.csv',stats)
(out/'Register'/'EDF_Model_v0.2.json').write_text(json.dumps({'functions':ix,'elements':allrows,'handoffs':handoffs,'stage_names':stages,'lanes':lanes},indent=2,ensure_ascii=False))
# Verify IDs and all reference targets before rendering.
for i in active.values():
 assert i['executor'] in ix
 assert i['kind']=='P' or i['stage'] in stages
 for ref in policy_ids(i)+related_decisions(i)+sum([bundle_ids(i,k) for k in 'CEAH'],[]): assert ref in active
assert len(internal)==1313
assert len(cs)==sum(i['kind']=='C' for i in active.values())==243
assert all(i['mode'] in ('AUTO','AUG','IND') for i in active.values() if i['kind']=='C')
print('Active types:',Counter(i['kind'] for i in active.values()),'Retired:',len(internal)-len(active))
print('Control modes:',Counter(i['mode'] for i in active.values() if i['kind']=='C'))
print('Delegated controls:',sum(i['kind']=='C' and i['owner']!=i['executor'] for i in exec_items))

FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font_cache={}
def measure(s,size,bold=False):
 key=(size,bold)
 if key not in font_cache: font_cache[key]=ImageFont.truetype(BOLD if bold else FONT,size)
 return font_cache[key].getlength(s)
def wrap(s,width,size,bold=False):
 lines=[]; cur=''
 for word in s.split():
  trial=(cur+' '+word).strip()
  if cur and measure(trial,size,bold)>width: lines.append(cur); cur=word
  else: cur=trial
 if cur: lines.append(cur)
 return lines
NS='http://www.w3.org/2000/svg'; XL='http://www.w3.org/1999/xlink'
class Canvas:
 def __init__(self,w,name):
  self.w=w; self.svg=ET.Element('{%s}svg'%NS,nsmap={None:NS,'xlink':XL}); self.svg.set('width',str(w)); self.svg.set('role','img')
  ET.SubElement(self.svg,'{%s}title'%NS).text=name
  self.model=ET.Element('mxGraphModel',dx='1000',dy='800',grid='0',guides='1',connect='1',arrows='1',fold='1',page='0',background='#FFFFFF')
  self.mxroot=ET.SubElement(self.model,'root'); ET.SubElement(self.mxroot,'mxCell',id='0'); ET.SubElement(self.mxroot,'mxCell',id='1',parent='0'); self.n=1
 def cell(self,x,y,w,h,val='',style=''):
  self.n+=1; c=ET.SubElement(self.mxroot,'mxCell',id=str(self.n),value=val,style=style,vertex='1',parent='1')
  ET.SubElement(c,'mxGeometry',x=str(x),y=str(y),width=str(w),height=str(h),**{'as':'geometry'})
  return c
 def rect(self,x,y,w,h,fill='white',stroke='#0c2136',r=0,sw=1):
  ET.SubElement(self.svg,'{%s}rect'%NS,x=str(x),y=str(y),width=str(w),height=str(h),rx=str(r),fill=fill,stroke=stroke,**{'stroke-width':str(sw)})
  self.cell(x,y,w,h,style=f'rounded={int(r>0)};whiteSpace=wrap;html=1;fillColor={fill};strokeColor={stroke};strokeWidth={sw};arcSize=12;')
 def text(self,x,y,w,s,size=16,bold=False,color='#10253c',align='left',lines=None):
  lines=wrap(s,w,size,bold) if lines is None else lines
  for i,line in enumerate(lines):
   tx=x if align=='left' else x+w/2
   e=ET.SubElement(self.svg,'{%s}text'%NS,x=str(tx),y=str(y+size+i*(size+5)),fill=color,**{'font-family':'DejaVu Sans, Arial, sans-serif','font-size':str(size),'font-weight':'700' if bold else '400','text-anchor':'middle' if align=='center' else 'start'})
   e.text=line
  h=len(lines)*(size+5)
  self.cell(x,y,w,max(h,1),'\n'.join(lines),style=f'text;html=0;whiteSpace=wrap;overflow=visible;align={align};verticalAlign=top;spacing=0;fontSize={size};fontFamily=DejaVu Sans;fontColor={color};fontStyle={1 if bold else 0};strokeColor=none;fillColor=none;')
  return h
 def image(self,x,y,k,size=46):
  im=Image.open(root/f'icon{list(types).index(k)}.png'); w,h=im.size; ww=size; hh=size*h/w
  ET.SubElement(self.svg,'{%s}image'%NS,x=str(x),y=str(y),width=str(ww),height=str(hh),**{'{%s}href'%XL:'data:image/png;base64,'+icon[k]})
  self.cell(x,y,ww,hh,style='shape=image;aspect=fixed;imageAspect=0;image=data:image/png,'+icon[k]+';')
 def chip(self,x,y,item,width=120):
  self.rect(x,y,width,22,pal[item['scope']],'#536272',5,1); self.text(x+2,y+1,width-4,item['id'],13,True,align='center',lines=[item['id']])
 def step(self,x,y,w,h,label,common=False,lane=None,first=False,last=False):
  fill='#647687' if common else '#0050ef'
  if first or last: self.rect(x,y,w,h,fill,'#101d31',0,1)
  else:
   ET.SubElement(self.svg,'{%s}polygon'%NS,points=f'{x},{y} {x+w-16},{y} {x+w},{y+h/2} {x+w-16},{y+h} {x},{y+h} {x+16},{y+h/2}',fill=fill,stroke='#101d31')
   self.cell(x,y,w,h,style=f'shape=step;perimeter=stepPerimeter;fixedSize=1;size=16;fillColor={fill};strokeColor=#101d31;')
  lines=wrap(label,w-44,17,True)
  self.text(x+20,y+(h-len(lines)*22)/2,w-40,label,17,True,'#ffffff','center',lines)
 def finish(self,h,path):
  self.svg.set('height',str(h)); self.svg.set('viewBox',f'0 0 {self.w} {h}'); self.svg.set('style','background:#fff')
  bg=ET.Element('{%s}rect'%NS,x='0',y='0',width=str(self.w),height=str(h),fill='white'); self.svg.insert(1,bg)
  self.model.set('pageWidth',str(self.w)); self.model.set('pageHeight',str(h))
  path.write_bytes(ET.tostring(self.svg,xml_declaration=True,encoding='UTF-8'))
  return self.model

# Revised SVG design: owner catalogue separated from actual execution.
def small(s,maxchars=110):
 if len(s)<=maxchars:return s
 return s[:maxchars].rsplit(' ',1)[0]+'…'
def item_lines(i,overview=False):
 if i['kind']=='P':return i['desc']
 s=i['desc']
 if i['kind']=='C':s+= ' On fail/unknown: '+i['failure']
 if i['kind'] in ('D','H'):s=i['invocation']+'. '+s
 return s
def headline(c,f,lane):
 w=c.w; row=ix[f]
 c.rect(28,22,w-56,100,'#f4f7fa','#0c2136',3)
 c.text(48,33,w-96,row['Function']+' — '+('All risk lanes' if lane is None else lane+' '+lanes[lane]),28,True)
 c.text(48,75,w-96,'openEDF™ | The open Enterprise Delivery Factory framework | Originated by SprintBench™ | '+f+' • Accountability catalogue and responsible execution view v0.2',18,True)
 y=137
 y+=c.text(42,y,w-84,row['Accountability'],19)+10
 y+=c.text(42,y,w-84,'ID prefix = accountable function. The executing function is shown beside each item and in its own workflow; automated and AI-assisted actions run under that function’s governed execution responsibility.',16,True)+8
 if lane:y+=c.text(42,y,w-84,lane+': '+lane_desc[lane],16)+6
 if f=='EA':
  y+=c.text(42,y,w-84,'EA has no routine engagement-stage control execution. All 17 EA-owned controls run in the assigned responsible workflows; EA handles only applicable consequential architecture judgment or prescribed independent critical assurance/decisions.',16,True)+7
 y+=c.text(42,y,w-84,'Grey = common / pre-risk assessment; green L1, cyan L2, amber L3, red L4 = lane-specific. Controls apply only when relevant; unknown or missing evidence is not a pass. Policy is outside the delivery sequence.',16)+8
 y+=c.text(42,y,w-84,'AUTO = deterministic checks; AUG = AI-assisted extraction/analysis plus verified evaluation; IND = independent automated or qualified verification; H/D = invoked human action/decision only. E = generated evidence receipt, not a serial task.',16)+8
 if f=='IA': y+=c.text(42,y,w-84,'INDEPENDENT AUDIT OVERLAY: mapped stages indicate sample subject matter, not live engagement gates. Audit performs work only under its independent plan and cannot remediate management controls.',17,True)+8
 if lane=='L1' and f in ('CR','OPS'): y+=c.text(42,y,w-84,'No routine productive change/release involvement; L1 detection runs under delegated PO/GRC/ENG controls in their own workflows.',16,True)+8
 return y+8
def catalogue(c,f,lane,y):
 w=c.w; c.text(36,y,w-72,'2. Accountable element catalogue',24,True); y+=35
 y+=c.text(36,y,w-72,'Elements owned by '+f+' (their original IDs). “Exec” identifies the responsible team; this list is not a workflow or a requirement for this team to act.',16)+10
 for k in types:
  owned=[i for i in active.values() if i['owner']==f and i['kind']==k and (lane is None or lane in i['lanes'])]
  x=28; totalw=w-56; inner=x+95; usable=totalw-111
  cols=5 if lane is None else 2
  cw=(usable-(cols-1)*12)/cols
  groups=[[i for i in owned if i['scope']==s] for s in ['Common','L1','L2','L3','L4']] if lane is None else [owned[:(len(owned)+1)//2],owned[(len(owned)+1)//2:]]
  parts=[]; heights=[]
  for g in groups:
   rr=[]
   for i in g:
    title=(('Exec: '+i['executor']+' | '+i['mode']) if k!='P' else 'Standing policy')
    if i['scope']=='Common' and len(i['lanes'])<4:title+=' | '+','.join(i['lanes'])
    desc=item_lines(i,lane is None); size=14 if lane is None else 15
    lines=wrap(desc,cw-10,size)
    rr.append((i,title,desc,lines,25+len(lines)*(size+5)+13))
   parts.append(rr); heights.append(sum(x[-1] for x in rr))
  head=56 if lane is None else 28
  bh=max(105,head+max(heights,default=0)+13)
  c.rect(x,y,totalw,bh,'#fff','#0c2136',0); c.image(x+14,y+10,k,50); c.text(x+7,y+63,78,types[k],12,True,align='center')
  c.text(inner,y+4,usable,types[k],18,True)
  if not owned:c.text(inner,y+35,usable,'No active owned '+types[k].lower()+' items for this view.',15)
  for j,g in enumerate(parts):
   xx=inner+j*(cw+12); yy=y+head
   if lane is None:
    sc=['Common','L1','L2','L3','L4'][j]
    c.rect(xx,y+28,cw,23,pal[sc],'none',2); c.text(xx+4,y+29,cw-8,sc,13,True,align='center')
   for i,title,desc,lines,rh in g:
    c.chip(xx+2,yy,i,116)
    c.text(xx+124,yy+2,cw-132,title,12,True)
    c.text(xx+4,yy+25,cw-8,desc,14 if lane is None else 15,lines=lines)
    yy+=rh
  y+=bh+8
 return y+18
def action_card(c,x,y,w,i):
 # active control/AI/receipt are a bundle; H and D are conditional human actions physically assigned here.
 if i['kind']=='C':
  o,_,n=i['id'].split('-'); a=active.get(o+'-A-'+n); e=active[o+'-E-'+n]
  label=i['desc']; size=13; ls=wrap(label,w-16,size)
  ar=wrap(a['desc'],w-16,12) if a else []
  h=54+len(ls)*(size+5)+10+(18+len(ar)*17 if a else 0)+(18 if i['scope']=='Common' and len(i['lanes'])<4 else 0)
  c.rect(x,y,w,h,'#fff','#8d9cab',3)
  c.chip(x+5,y+5,i,114); c.text(x+124,y+7,w-130,i['mode'],13,True)
  c.text(x+8,y+31,w-16,label,size,lines=ls)
  zy=y+31+len(ls)*(size+5)
  if a:
   c.text(x+8,zy+1,w-16,'AI '+a['id'],12,True,'#0b7770'); zy+=18
   c.text(x+8,zy,w-16,a['desc'],12,False,'#0b7770',lines=ar); zy+=len(ar)*17
  c.text(x+8,zy+1,w-16,'Receipt '+e['id'],11,False,'#435972')
  if i['scope']=='Common' and len(i['lanes'])<4:c.text(x+8,zy+16,w-16,'Only '+', '.join(i['lanes']),11,True)
 elif i['kind'] in ('H','D'):
  label=i['desc']; trig=i['invocation']; ls=wrap(label,w-16,13); ts=wrap(trig,w-16,12)
  h=35+len(ls)*18+len(ts)*17+8
  c.rect(x,y,w,h,'#fff8e9','#b77b28',3)
  c.chip(x+5,y+5,i,114); c.text(x+124,y+7,w-130,'HUMAN '+('DECISION' if i['kind']=='D' else 'ACTION'),12,True,'#7c4b08')
  c.text(x+8,y+31,w-16,label,13,lines=ls)
  c.text(x+8,y+31+len(ls)*18,w-16,trig,12,False,'#7c4b08',lines=ts)
 else: raise ValueError(i)
 return h+7
def flowrow(c,f,scope,lane,y):
 w=c.w; x0=28; cw=(w-56-6*8)/7; h=82
 selected=[i for i in active.values() if i['executor']==f and i['kind'] in ('C','H','D') and (i['scope']==scope if lane is None else lane in i['lanes'])]
 if lane is None:
  c.rect(x0,y,w-56,32,pal[scope],'#536272',2); 
  c.text(x0+12,y+3,w-80,'Common / pre-risk and reusable post-classification execution' if scope=='Common' else scope+' '+lanes[scope]+' — lane-specific additions only',17,True); y+=40
 for j,s in enumerate(stages):
  xx=x0+j*(cw+8); pre=s<=3
  label=stages[s] if (lane is None or pre) else lane+' '+stages[s]
  c.step(xx,y,cw,h,label,common=pre or (lane is None and scope=='Common'),first=s==1,last=s==7)
 yy=y+h+7; maxy=yy
 for j,s in enumerate(stages):
  xx=x0+j*(cw+8); z=yy
  c.text(xx,z,cw,caps[s],12,True,align='center'); z+=24
  ss=[i for i in selected if i['stage']==s]
  ss.sort(key=lambda i:(0 if i['kind']=='C' else 1 if i['kind']=='H' else 2, i['scope']!='Common',i['owner'],i['id']))
  if not ss:
   z+=c.text(xx+7,z,cw-14,'No assigned '+('lane-specific execution' if lane is None and scope!='Common' else 'execution')+' here.',13,False,'#536272','center')+6
  for i in ss:z+=action_card(c,xx+2,z,cw-4,i)
  maxy=max(maxy,z)
 return maxy+17
def workflow(c,f,lane,y):
 w=c.w; c.text(36,y,w-72,'1. Responsible execution workflow — '+f,24,True); y+=36
 y+=c.text(36,y,w-72,'Only actions actually allocated to this executing function appear. Cross-prefix IDs are delegated controls/tasks: ownership remains with the prefix function. Control panels combine check, optional AI support and generated receipt; these are not multiple approvals. Reuse one governed extraction, parallel/batched rule evaluation and common evidence across applicable checks. IDs are logical responsibilities, not one AI call each or stage-internal sequencing. Human panels apply only on the stated trigger or mandate; related decisions are alternatives where specified.',16)+10
 y+=c.text(36,y,w-72,'Stage 5 → 6 includes protected outcome execution after valid authority, quarantine, admission and independent assurance; release is separate from commercial acceptance and settlement. Detect changes and reassess risk; L1 has no production path. Evaluate objective prerequisites before a human decision, then verify the actual signed disposition for progression; no circular approval requirement. The register contains complete adverse/unknown response, applicability and decision references.',15)+12
 if lane is None:
  for sc in ['Common',*lanes]:y=flowrow(c,f,sc,None,y)
 else:y=flowrow(c,f,'Common',lane,y)
 return y
def render(f,lane):
 w=2700 if lane is None else 2200
 name='Overview' if lane is None else lane
 c=Canvas(w,ix[f]['Function']+' '+name)
 y=headline(c,f,lane)
 # Start with actual workflow in v0.2: accountable catalogue remains complete below.
 y=workflow(c,f,lane,y)
 y=catalogue(c,f,lane,y)
 y+=c.text(36,y,w-72,'© 2026 SprintBench LLC; see LICENSE.txt. Reference design, 18 Dec 2026. Proposed execution allocations; validate exact enterprise policy, authority, independent verification and tooling before deployment.',14)+20
 return c.finish(y,out/'SVG'/f'{f}_{name}_Delivery_Factory_Process_v0.2.svg')
# Separate owner reference and execution by role; same geometry and editable diagram source.
for f in ix:
 mx=ET.Element('mxfile',host='app.diagrams.net',version='28.2.5',type='device')
 for lane in [None,*lanes]:
  d=ET.SubElement(mx,'diagram',id=f+'-'+(lane or 'OV'),name=lane or 'Overview')
  d.append(render(f,lane))
 (out/'DrawIO'/f'{f}_Delivery_Factory_Views_v0.2.drawio').write_bytes(ET.tostring(mx,encoding='UTF-8',xml_declaration=True))
print('Rendered',len(list((out/'SVG').glob('*.svg'))),'views',len(list((out/'DrawIO').glob('*.drawio'))),'draw.io files')
# The published set writes "buyer" in lower case. The traceability file keeps the original v0.1 wording.
for f in [p for d in ('SVG','DrawIO','Register') for p in (out/d).iterdir() if p.is_file() and 'Traceability' not in p.name]:
 b=f.read_bytes(); n=re.sub(rb'\bBUYER\b',b'buyer',b)
 if n!=b: f.write_bytes(n)
