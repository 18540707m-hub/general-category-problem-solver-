import {methods,instructions,validate,local,statuses,check,timeline} from './core.mjs'
import {plot} from './map.js'
const $=id=>document.getElementById(id)
const tag=(name,text='',cls='')=>{const el=document.createElement(name);el.textContent=text;el.className=cls;return el}
function button(text,fn,cls=''){const b=tag('button',text,cls);b.onclick=fn;return b}
function menu(options,value,fn){
 const s=tag('select')
 options.forEach((label,i)=>s.add(new Option(label,i)))
 s.selectedIndex=value;s.onchange=()=>fn(s.selectedIndex);return s
}
function field(label,value,fn,area=false){
 const l=tag('label',label),f=tag(area?'textarea':'input');f.value=value
 if(area)f.rows=3
 f.oninput=()=>fn(f.value);l.append(f);return l
}
let timer
function note(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3500)}
const key='alleluia.reasoning.1'
let data={cases:[],methods:{...methods}}
try{const stored=JSON.parse(localStorage.getItem(key));if(stored)data=stored}catch{note('Storage unavailable. Export before closing.')}
function persist(){
 try{localStorage.setItem(key,JSON.stringify(data));return true}
 catch{note('Storage full or blocked. Export history to keep your work.');return false}
}
let index=-1,active=null,baseline=null,focus='n0',phase='example',request,shown='write',seq=0
const current=()=>data.cases[index]
const views=Object.keys(methods).slice(1,7)
views.forEach(v=>$('method').add(new Option(v,v)))
$('method').value='Beliefs'
const sampleTexts=[
 ['Minor','Calm','My manager interrupted me in a meeting. I barely noticed it.'],
 ['Major','Frustrated','I was interrupted at work again. I could not finish my proposal.'],
 ['Minor','Relieved','My family interrupted me at dinner. We were all telling stories. It did not bother me.'],
 ['Major','Upset','Today my manager interrupted me twice. I felt ignored.'],
 ['Major','Uneasy','My manager interrupted me at work. My brother interrupted me at home. I wonder if neither takes me seriously.']
]
function example(i){
 const [weight,feeling,account]=sampleTexts[i]
 const both=i===4,home=i===2
 const nodes=(both?['My manager','me','My brother','work','home']:home?['My family','me','dinner']:['manager','me','work']).map(label=>{
  const quote=account.includes(label)?label:''
  return {label:label==='me'?'Me':label,status:quote?'Reported':'Interpretation',quote}
 })
 const edges=both?[[0,1,'interrupted','My manager interrupted me'],[2,1,'interrupted','My brother interrupted me'],[0,3,'setting','at work'],[2,4,'setting','at home'],[1,0,'feels dismissed',''],[1,2,'feels dismissed','']]:[[0,1,'interrupted','interrupted'],[0,2,'setting','']]
 const model=validate({nodes,edges:edges.map(([from,to,label,quote])=>({from,to,label,quote,status:quote?'Reported':'Interpretation'})),summary:account,question:'Did the interruptions have the same effect in both settings?',insight:'A similar interaction can have different explanations. No motive follows from the pattern alone.'},account)
 return {account,weight,feeling,model,when:'Example · visit '+(i+1),method:'Perspectives',origin:'Illustration'}
}
const demo={name:'Being interrupted',entries:sampleTexts.map((_,i)=>example(i))}
const letter=i=>String.fromCharCode(65+i)
function getItem(k){return (k.startsWith('n')?active.model.nodes:active.model.edges)[+k.slice(1)]}
function redraw(){
 const m=active.model
 $('mode').textContent=({example:'EXAMPLE · WORK & HOME',draft:'DRAFT · '+active.origin,confirmed:'CONFIRMED ACCOUNT',deeper:'ALTERNATIVE · PROPOSAL'})[phase]
 plot(m,focus,k=>{focus=k;redraw()})
 const box=$('inspector');box.replaceChildren()
 const nodeLabels=m.nodes.map((n,i)=>letter(i)+' · '+n.label)
 const options=[...nodeLabels,...m.edges.map(e=>letter(e.from)+' → '+letter(e.to)+' · '+e.label)]
 const n=m.nodes.length
 const pick=menu(options,(focus[0]==='e'?n:0)+Number(focus.slice(1)),i=>{focus=i<n?'n'+i:'e'+(i-n);redraw()})
 pick.setAttribute('aria-label','Inspect an object or arrow')
 const item=getItem(focus),editing=phase==='draft'
 box.append(tag('small',editing?'EDIT ELEMENT':'INSPECT ELEMENT'),pick)
 if(editing){
  const name=field('Label',item.label,s=>{item.label=s;plot(m,focus,k=>{focus=k;redraw()})})
  name.lastChild.maxLength=120;name.lastChild.onchange=()=>{pick.selectedOptions[0].textContent=item.label;checks()}
  box.append(name)
  if(focus[0]==='e'){
   const row=tag('div','','grid')
   for(const k of ['from','to']){
    const l=tag('label',k==='from'?'From':'To')
    l.append(menu(nodeLabels,item[k],i=>{item[k]=i;redraw()}));row.append(l)
   }
   box.append(row)
  }
  const state=menu(statuses,statuses.indexOf(item.status),i=>{
   if(i===0&&!item.quote)note('Add an exact excerpt before choosing Reported.')
   else item.status=statuses[i]
   redraw()
  })
  const quote=field('Evidence from your account',item.quote,v=>{item.quote=v})
  quote.lastChild.onchange=()=>{if(!item.quote||!active.account.includes(item.quote)){item.quote='';item.status='Uncertain';note('No exact match. Kept uncertain.')}redraw()}
  box.append(quote,state)
  const row=tag('div','','bar')
  row.append(button('＋ Object',()=>{if(n>=16)return note('Limit of 16 objects');focus='n'+n;m.nodes.push({label:'New object',status:'Uncertain',quote:''});redraw()}),
   button('＋ Arrow',()=>{if(m.edges.length>=32)return note('Limit of 32 arrows');focus='e'+m.edges.length;m.edges.push({from:0,to:n>1?1:0,label:'Related',status:'Uncertain',quote:''});redraw()}),
   button('Remove',()=>{
    const i=Number(focus.slice(1))
    if(focus[0]==='e')m.edges.splice(i,1)
    else{
     if(n===1)return note('Keep at least one object.')
     if(!confirm('Remove this object and all attached arrows?'))return
     m.nodes.splice(i,1);m.edges=m.edges.filter(e=>e.from!==i&&e.to!==i)
     m.edges.forEach(e=>{if(e.from>i)e.from--;if(e.to>i)e.to--})
    }
    focus='n0';redraw()
   },'danger'))
  row.style.marginTop='12px';box.append(row)
 }else{
  box.append(tag('p',item.status+(item.quote?' · matching text':' · no quoted evidence'),'meta'))
  if(item.quote)box.append(tag('blockquote',item.quote))
  if(phase==='example')box.append(button('Explore this example',openDemo,'link'))
 }
 checks()
}
function checks(){
 const m=active.model,{pairs,parallel}=check(m),box=$('checks')
 box.replaceChildren(tag('small','FORMAL CHECK · PATH CATEGORY'),tag('h3',pairs.length+' composable pairs · '+parallel.length+' parallel pairs'))
 box.append(tag('p','Objects have implicit identity paths. Composition joins paths in order. A joined path alone establishes no new real-world fact.'))
 const list=tag('details');list.append(tag('summary','Inspect paths'))
 for(const [i,j] of pairs.slice(0,50)){
  const a=m.edges[i],b=m.edges[j]
  list.append(tag('p',letter(a.from)+' — '+a.label+' → '+letter(a.to)+' — '+b.label+' → '+letter(b.to)))
 }
 for(const [i,j] of parallel.slice(0,20))list.append(tag('p','Parallel · '+m.edges[i].label+' / '+m.edges[j].label))
 if(pairs.length>50||parallel.length>20)list.append(tag('p','Showing up to 50 compositions and 20 parallels.'))
 if(pairs.length+parallel.length)box.append(list)
 if(m.insight)box.append(tag('p',m.insight,'meta'))
}
function caseList(){
 $('case').replaceChildren(new Option('New problem',-1),...data.cases.map((c,i)=>new Option(c.name,i)))
 if(index===-2)$('case').add(new Option('Example · Being interrupted',-2))
 $('case').value=index
}
function tab(id,scroll=true){
 shown=id
 for(const b of document.querySelectorAll('[data-tab]')){
  $(b.dataset.tab).hidden=b.dataset.tab!==id;b.classList.toggle('active',b.dataset.tab===id)
 }
 if(id==='history')history()
 if(id==='review')review()
 if(scroll)document.querySelector('aside').scrollIntoView({behavior:'smooth',block:'start'})
}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>tab(b.dataset.tab)
function clearInput(){
 $('input').value='';$('feeling').value='';$('weight').selectedIndex=0
}
function show(entry,state){
 active=structuredClone(entry);phase=state;focus='n0';redraw()
}
function selectCase(i){
 index=i;baseline=null;clearInput();caseList()
 const c=i===-2?demo:current()
 $('name').value=current()?.name||'';$('name').hidden=!!current()
 $('heading').textContent=c?.name||'Map a problem'
 show(c?.entries.at(-1)||example(4),c?'confirmed':'example')
 if(c)baseline=structuredClone(active)
 tab(c?'history':'write',false)
}
function openDemo(){selectCase(-2);tab('history')}
$('sample').onclick=openDemo
$('case').onchange=e=>selectCase(+e.target.value)
$('fresh').onclick=()=>{if(phase!=='draft'||confirm('Discard the current draft?')){selectCase(-1);tab('write')}}
function visitAgain(){
 if(index===-2)return selectCase(-1)
 clearInput();tab('write');$('input').focus()
}
function history(){
 const c=index===-2?demo:current(),box=$('history');box.replaceChildren()
 if(!c){box.append(tag('p','Confirm an account to begin its timeline.'),button('Try the five-entry example',openDemo));return}
 box.append(tag('h2',c.name),tag('p',timeline(c.entries),'warn'))
 if(index===-2)box.append(tag('p','Fictional example. It is separate from your saved cases.','meta'))
 box.append(button(index===-2?'Start your own problem':'＋ Add another visit',visitAgain,'primary full'))
 const patterns=new Map()
 c.entries.forEach((v,i)=>v.model.edges.forEach(e=>{
  const label=e.label.trim().toLowerCase()
  if(!patterns.has(label))patterns.set(label,new Set())
  patterns.get(label).add(i)
 }))
 for(const [label,set] of patterns)if(set.size>1)box.append(tag('p','“'+label+'” appears in '+set.size+' visits. Do these uses mean the same thing?','meta'))
 c.entries.slice().reverse().forEach((v,i)=>{
  const row=tag('div','','item')
  row.append(tag('p',v.when+' · '+v.weight+(v.feeling?' · '+v.feeling:''),'meta'),tag('p',v.model.summary),
   button('View model',()=>{baseline=structuredClone(v);show(v,'confirmed');tab('review')},'link'))
  if(index!==-2)row.append(button('Delete visit',()=>{
   if(!confirm('Remove this saved visit?'))return
   c.entries.splice(c.entries.length-i-1,1)
   if(!c.entries.length)data.cases.splice(index,1)
   persist();selectCase(c.entries.length?index:-1)
  },'link danger'))
  box.append(row)
 })
}
function review(){
 const box=$('review');box.replaceChildren()
 if(phase==='example'){box.append(tag('p','Describe a problem to review your first model.'),button('Try the example',openDemo));return}
 const m=active.model
 box.append(tag('small',active.origin+' · '+active.method),tag('blockquote',active.account))
 if(phase==='draft'){
  box.append(tag('h2','Did I understand you?'),field('Your interpretation',m.summary,v=>m.summary=v,true))
  for(const a of m.alternatives)box.append(button(a,()=>{m.summary=a;review();note('Summary changed. Review the diagram or revise with AI.')},'full'))
  if(m.question)box.append(tag('p',m.question,'warn'))
  box.append(tag('p','Optional clarification. You can also keep the uncertainty.','meta'),field('Clarification',active.clarification||'',s=>active.clarification=s))
  box.append(button('Revise with AI',()=>begin(false,active)),button('Inspect & edit diagram',()=>{$('stage').scrollIntoView()}))
  box.append(tag('p','Check the arrows below. Confirming saves your account and the diagram as a model of your understanding.','meta'),button('Yes, save this understanding',confirmEntry,'primary full'))
 }else{
  box.append(tag('h3',phase==='confirmed'?'Confirmed understanding':'Alternative proposal'),tag('p',m.summary))
  if(active.clarification)box.append(tag('p',active.clarification))
  if(m.question)box.append(tag('p',m.question,'warn'))
  if(phase==='deeper'){
   const base=baseline.model
   box.append(tag('p','Original · '+base.summary),tag('p',base.nodes.length+' → '+m.nodes.length+' objects, '+base.edges.length+' → '+m.edges.length+' arrows.','meta'),button('Restore original',()=>{show(baseline,'confirmed');review()}))
   if(index!==-2)box.append(button('Keep as alternative',()=>{
    const original=current().entries.find(x=>x.when===baseline.when&&x.account===baseline.account)
    if(!original)return
    original.alternatives||=[]
    original.alternatives.push({model:structuredClone(m),origin:active.origin,method:active.method})
    baseline=structuredClone(original)
    if(persist())note('Alternative saved without adding a visit')
    show(baseline,'confirmed');review()
   }))
  }
  if(phase==='confirmed')for(const alt of baseline.alternatives||[]){
   box.append(button('View · '+alt.method,()=>{show({...baseline,...alt},'deeper');review()}))
  }
  const l=tag('label','Investigate from another perspective')
  const s=menu(views,active.method==='Open exploration'?3:5,()=>{});l.append(s)
  const visits=index===-2?demo.entries:current()?.entries||[]
  const share=tag('label',' Include up to 5 other confirmed accounts and their ratings')
  const consent=tag('input');consent.type='checkbox';consent.style.cssText='display:inline;width:auto'
  share.prepend(consent)
  box.append(l)
  if(visits.length>1)box.append(share)
  box.append(button('Deepen with AI',()=>begin(true,baseline,views[s.selectedIndex],consent.checked?visits:[]),'primary full'),button('Inspect diagram',()=>$('stage').scrollIntoView()),button('Timeline',()=>tab('history')))
  if(index!==-2)box.append(button('New visit',visitAgain))
 }
}
function confirmEntry(){
 let model
 try{model=validate(active.model,active.account)}catch(e){return note(e.message)}
 if(index<0){index=data.cases.push({name:$('name').value.trim()||active.account.slice(0,48),entries:[]})-1}
 const v=structuredClone({...active,model,when:new Date().toLocaleString()})
 current().entries.push(v)
 const saved=persist()
 selectCase(index);tab('review')
 if(saved)note('Saved on this device')
}
function capture(){
 if(index===-2){index=-1;caseList()}
 const account=$('input').value.trim()
 if(!account){$('input').focus();note('Describe the problem first.');return}
 return {account,feeling:$('feeling').value.trim(),weight:$('weight').value,method:$('method').value}
}
$('local').onclick=()=>{const v=capture();if(v){show({...v,origin:'Local draft',method:'Sentence order',model:local(v.account)},'draft');tab('review')}}
$('analyze').onclick=()=>{const v=capture();if(v)begin(false,v)}
function begin(deep,v,view=v.method,visits=[]){
 if(!views.includes(view))view=$('method').value
 const payload={account:v.account,importance:v.weight,feeling:v.feeling}
 if(v.model)Object.assign(payload,{summary:v.model.summary,clarification:v.clarification||'',model:v.model})
 if(deep&&visits.length)payload.otherVisits=visits.filter(x=>x.when!==v.when||x.account!==v.account).slice(-5).map(({when,account,weight,feeling,model})=>({when,account,weight,feeling,summary:model.summary}))
 request={deep,v:structuredClone(v),view,prompt:instructions(data.methods,view,deep,payload)}
 $('sending').textContent=(deep?'Investigation':'Draft')+' · '+view+'. Includes the current account, its self-ratings and any current model or corrections. '+(payload.otherVisits?'You opted to include '+payload.otherVisits.length+' additional visits.':'No other visits.')
 $('prompt').value=request.prompt;$('reply').value='';$('error').textContent='';$('ai').showModal()
}
function accept(raw,origin){
 try{
  const {deep,v,view}=request
  const model=validate(raw,v.account)
  show({...v,origin,method:view,model},deep?'deeper':'draft')
  $('ai').close();tab('review')
 }catch(e){$('error').textContent='Could not read the model. '+e.message}
}
$('apply').onclick=()=>accept($('reply').value,'Pasted model')
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(request.prompt);$('error').textContent='Prompt copied.'}catch{$('prompt').parentElement.open=true;$('prompt').select()}}
$('ai').onclose=()=>{seq++;$('send').disabled=false}
$('send').onclick=async()=>{
 const id=++seq,send=$('send')
 send.disabled=true
 try{
  if(!window.puter){
   $('error').textContent='Loading Puter…'
   await new Promise((ok,no)=>{const s=tag('script');s.src='https://js.puter.com/v2/';s.onload=ok;s.onerror=()=>no(Error('Could not load Puter. Use the manual option.'));document.head.append(s)})
   send.textContent='Sign in to Puter'
  }else if(!window.puter.auth.isSignedIn()){
   $('error').textContent='Complete sign-in. No prompt has been sent.'
   await window.puter.auth.signIn()
  }else{
   if(send.textContent!=='Send to AI')return
   $('error').textContent='Waiting for the model…'
   const model=$('model').value.trim()
   const result=await window.puter.ai.chat(request.prompt,model?{model}:{})
   if(id!==seq)return
   const content=result.message?.content
   const raw=Array.isArray(content)?content.map(c=>c.text||'').join(''):content
   if(typeof raw!=='string')throw Error('No model text returned.')
   $('reply').value=raw;accept(raw,model||'Puter AI');return
  }
  $('error').textContent='Review the prompt before sending.'
 }catch(e){if(seq===id)$('error').textContent=e?.message||'Connection failed or cancelled. You can still paste a reply.'}
 finally{send.disabled=false;send.textContent=window.puter?.auth?.isSignedIn()?'Send to AI':window.puter?'Sign in to Puter':'Connect Puter'}
}
function methodForm(values){
 $('modules').replaceChildren()
 for(const [name,value] of Object.entries(values)){
  const d=tag('details'),a=tag('textarea');a.rows=5;a.value=value;a.dataset.key=name
  d.append(tag('summary',name),a);$('modules').append(d)
 }
}
$('settings').onclick=()=>{methodForm(data.methods);$('methods').showModal()}
$('defaults').onclick=()=>methodForm(methods)
$('saveMethods').onclick=()=>{for(const a of $('modules').querySelectorAll('textarea'))data.methods[a.dataset.key]=a.value;persist();$('methods').close()}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$('backup').onclick=()=>{
 const a=tag('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='Alleluia-history.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('wipe').onclick=()=>{if(confirm('Delete all saved cases in this browser?')){data.cases=[];persist();selectCase(-1)}}
selectCase(-1)
