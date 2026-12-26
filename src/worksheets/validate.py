from pathlib import Path
from collections import Counter
import csv, json
from lxml import etree as E
from PIL import ImageFont
import sys
R=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent.parent.parent/'Function_Views'
r=list(csv.DictReader((R/'Register/EDF_Element_Register_v0.2.csv').open(encoding='utf-8-sig')))
old=list(csv.DictReader((R/'Register/EDF_v0.1_to_v0.2_Traceability.csv').open(encoding='utf-8-sig')))
ids={x['ID']:x for x in r}
assert len(ids)==len(r)==798
assert len(old)==1313==len({x['ID'] for x in old})
assert len([x for x in old if x['Status']!='ACTIVE'])==515
fnt={}
errors=[]
def applicable(i,scope):
 return scope=='Overview' or scope in i['Applicable risk lanes'].split('; ')
for p in sorted((R/'SVG').glob('*.svg')):
 root=E.parse(str(p)).getroot(); w=float(root.get('width'));h=float(root.get('height'))
 func,scope,*_=p.stem.split('_')
 tx=root.xpath('//*[local-name()="text"]')
 sep=next(float(t.get('y')) for t in tx if t.text=='2. Accountable element catalogue')
 flow=Counter(t.text for t in tx if float(t.get('y'))<sep and t.text and t.get('text-anchor')=='middle' and t.get('font-size')=='13' and t.get('font-weight')=='700')
 flow_labels=Counter(t.text for t in tx if float(t.get('y'))<sep and t.text)
 cat=Counter(t.text for t in tx if float(t.get('y'))>sep and t.text and t.get('text-anchor')=='middle' and t.get('font-size')=='13' and t.get('font-weight')=='700')
 for id,i in ids.items():
  ec=('Control','Human Action','Decision')
  expect_flow=1 if i['Responsible executing function']==func and applicable(i,scope) and i['Element type'] in ec else 0
  expect_cat=1 if i['Accountable function (ID prefix)']==func and applicable(i,scope) else 0
  if flow[id]!=expect_flow:errors.append((p.name,'flow',id,flow[id],expect_flow))
  if cat[id]!=expect_cat:errors.append((p.name,'catalogue',id,cat[id],expect_cat))
  if i['Element type'] in ('AI Task','Evidence'):
   k=('AI ' if i['Element type']=='AI Task' else 'Receipt ')+id
   ex=1 if i['Responsible executing function']==func and applicable(i,scope) else 0
   if flow_labels[k]!=ex:errors.append((p.name,'linked output',k,flow_labels[k],ex))
 for t in tx:
  text=t.text or '';size=int(t.get('font-size'));x=float(t.get('x'));y=float(t.get('y'));bold=t.get('font-weight')=='700'
  key=(size,bold)
  if key not in fnt:fnt[key]=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf',size)
  length=fnt[key].getlength(text);left=x-length/2 if t.get('text-anchor')=='middle' else x
  if left < -0.1 or left+length>w+0.1 or y>h:errors.append((p.name,'canvas bounds',text))
assert len(list((R/'SVG').glob('*.svg')))==80
for p in (R/'DrawIO').glob('*.drawio'):
 d=E.parse(str(p)); assert len(d.xpath('//diagram'))==5
 assert all(len(g.xpath('.//mxCell'))>10 for g in d.xpath('//diagram'))
assert len(list((R/'DrawIO').glob('*.drawio')))==16
for i in r:
 for k in ('Related governing policy IDs','Associated control IDs','Associated evidence IDs','Associated AI IDs','Associated human task IDs','Related decision / referral IDs (conditional, alternatives)'):
  assert all(a in ids for a in filter(None,i[k].split('; '))),(i['ID'],k)
for i in [x for x in r if x['Element type']=='Control']:
 assert i['Adverse or unknown result / escalation']
 assert i['Action / control operation / output'].split()[0] in ('Matches','Validates','Detects','Compares','Reconciles','Tests','Checks','Verifies','Maps','Evaluates','Re-evaluates','Scans','Runs','Executes','Quarantines','Monitors','Independently','Samples'),i['ID']
 assert ids[i['ID'].replace('-C-','-E-')]['Responsible executing function']==i['Responsible executing function']
 if i['ID'].replace('-C-','-A-') in ids: assert ids[i['ID'].replace('-C-','-A-')]['Responsible executing function']==i['Responsible executing function']
for i in csv.DictReader((R/'Register/EDF_Cross_Function_Handoffs_v0.2.csv').open(encoding='utf-8-sig')):
 assert i['Evidence ID'] in ids and i['Recipient active ID'] in ids
if errors:
 print('Validation errors',len(errors),errors[:25]);raise AssertionError()
result={'Original IDs reconciled':len(old),'Active IDs':len(r),'Retired/consolidated IDs':sum(x['Status']!='ACTIVE' for x in old),'SVGs validated':80,'draw.io XML documents validated':16,'Workflow placement / owning catalogue / linked evidence and AI IDs / canvas text bounds errors':len(errors),'Control modes':dict(Counter(x['Execution mode'] for x in r if x['Element type']=='Control')),'Delegated controls':sum(x['Element type']=='Control' and x['Responsible executing function']!=x['Accountable function (ID prefix)'] for x in r),'EA controls allocated to other functions':sum(x['Element type']=='Control' and x['Accountable function (ID prefix)']=='EA' and x['Responsible executing function']!='EA' for x in r),'Human decisions':sum(x['Element type']=='Decision' for x in r),'Human actions':sum(x['Element type']=='Human Action' for x in r)}
print(json.dumps(result,indent=2))
(R/'Register'/'Validation_Summary.json').write_text(json.dumps(result,indent=2))
