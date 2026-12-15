const $ = id => document.getElementById(id)
const icons = {
 plus:'M12 4v16M4 12h16',minus:'M4 12h16',reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
 explode:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',upload:'M12 16V3M7 8l5-5 5 5M4 16v5h16v-5',
 save:'M4 3h13l4 4v14H4ZM8 3v6h8V3M8 21v-7h9v7'
}
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+icons[b.dataset.icon]+'"/></svg>'))
const T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js').catch(e=>{
 $('name').textContent='Three.js could not load'
 $('stats').textContent='Check your connection and reload.'
 throw e
})
const V=(...a)=>new T.Vector3(...a)
const shapes={}
function geometry(name,g){
 const vertices=[],faces=[],edges=new Set()
 const attr=g.attributes.position
 for(let i=0;i<attr.count;i+=3){
  const tri=[0,1,2].map(k=>{
   const p=V().fromBufferAttribute(attr,i+k)
   let j=vertices.findIndex(v=>v.distanceToSquared(p)<1e-9)
   if(j<0)j=vertices.push(p)-1
   return j
  }).sort((a,b)=>a-b)
  faces.push(tri)
  pairs(tri).forEach(([a,b])=>edges.add(a+'-'+b))
 }
 shapes[name]={vertices,faces,edges}
 g.dispose()
}
function pairs([a,b,c]){return [[a,b],[b,c],[a,c]]}
function flat(points){return new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3))}
geometry('Triangle',flat([0,1,0,-.92,-.6,0,.92,-.6,0]))
geometry('Tetrahedron',new T.TetrahedronGeometry(1))
geometry('Octahedron',new T.OctahedronGeometry(1))
geometry('Icosahedron',new T.IcosahedronGeometry(1))
const ring=i=>[Math.cos(i*2*Math.PI/15),0,Math.sin(i*2*Math.PI/15)]
geometry('Bipyramid',flat(Array.from({length:15},(_,i)=>[0,1,0,...ring(i),...ring(i+1),0,-1,0,...ring(i+1),...ring(i)]).flat()))
geometry('Geodesic sphere',new T.IcosahedronGeometry(1,1))
// Template topology refers to the triangulated surface, including all triangles.
const catalog={}
function classify(id,family,type='sphere',name=id){
 catalog[id]={family,type,name}
 shapes[id].sheet=type!=='sphere'
}
classify('Triangle','Filled polygon','disk')
for(const id of ['Tetrahedron','Octahedron','Icosahedron'])classify(id,'Platonic solid')
classify('Bipyramid','Bipyramid','sphere','Pentadecagonal bipyramid')
classify('Geodesic sphere','Subdivided icosahedron')
geometry('Cube',new T.BoxGeometry(1.36,1.36,1.36).toNonIndexed())
geometry('Dodecahedron',new T.DodecahedronGeometry(1))
classify('Cube','Platonic solid');classify('Dodecahedron','Platonic solid')
const tau=2*Math.PI
function makeSurface(id,family,type,fill){
 const coords=[]
 fill((...tri)=>coords.push(...tri.flat()))
 geometry(id,flat(coords));classify(id,family,type)
}
const adjectives={3:'Triangular',4:'Square',5:'Pentagonal',6:'Hexagonal',7:'Heptagonal',8:'Octagonal',10:'Decagonal'}
for(const [family,sides] of Object.entries({prism:[3,5,6,8,10],pyramid:[4,5,6,7,8],bipyramid:[3,5,6,8],antiprism:[4,5,6]})){
 for(const n of sides)makeSurface(adjectives[n]+' '+family,family,'sphere',tri=>{
  const ring=(i,y)=>[Math.cos(tau*i/n),y,Math.sin(tau*i/n)]
  const bi=family==='bipyramid',apex=family.endsWith('pyramid'),shift=family==='antiprism'?.5:0
  const low=i=>ring(i,bi?0:-.64),high=i=>ring(i+shift,.64)
  for(let i=0;i<n;i++){
   if(bi)tri(low(i),low(i+1),[0,-1.13,0])
   else if(i>0&&i<n-1)tri(low(0),low(i),low(i+1))
   if(apex)tri(low(i),low(i+1),[0,1.13,0])
   else{
    tri(low(i),low(i+1),high(i));tri(high(i),high(i+1),low(i+1))
    if(i>0&&i<n-1)tri(high(0),high(i),high(i+1))
   }
  }
 })
}
geometry('Torus',new T.TorusGeometry(.8,.31,8,18).toNonIndexed())
classify('Torus','Closed orientable surface','torus')
for(const [name,type] of [['Open cylinder','band'],['Annulus','band'],['Möbius strip','mobius'],['Disk','disk'],['Cone','disk']]){
 makeSurface(name,name==='Möbius strip'?'Non-orientable surface':'Surface with boundary',type,tri=>{
  function p(i,j){
   const a=tau*i/24,u=(j-.5)*.78
   const r=name==='Möbius strip'?.8+u*Math.cos(a/2):name==='Annulus'?.46+.54*j:.95
   if(name==='Open cylinder')return [r*Math.cos(a),u*1.8,r*Math.sin(a)]
   return [r*Math.cos(a),r*Math.sin(a),name==='Möbius strip'?u*Math.sin(a/2):0]
  }
  for(let i=0;i<24;i++){
   if(type==='disk')tri(p(i,0),p(i+1,0),[0,0,name==='Cone'?1.5:0])
   else{tri(p(i,0),p(i,1),p(i+1,0));tri(p(i+1,0),p(i+1,1),p(i,1))}
  }
 })
}
const groups={
 sphere:['Sphere S²','0','ℤ','Closed, orientable, genus 0. Every loop contracts. Sphere maps have integer degree.'],
 torus:['Torus T²','ℤ × ℤ','0','Closed, orientable, genus 1. Two independent winding numbers classify loops.'],
 disk:['Disk D²','0','0','Contractible, with one boundary circle. '],
 band:['Annulus S¹ × I','ℤ','0','Two boundary circles. This surface retracts onto a circle.'],
 mobius:['Möbius strip','ℤ','0','One boundary circle. It retracts onto a circle like an annulus, but is non-orientable.']
}
function classifyView(){
 const meta=catalog[model.shape],custom=model.added.length>0
 const [space,first,second,description]=groups[meta.type]
 $('proper').textContent=meta.name
 $('family').textContent=meta.family+' · '+space
 $('invariants').textContent=(custom?'Template only · ':'')+'π₁ = '+first+'   ·   π₂ = '+second
 $('euler').textContent='χ = '+mesh.vertices.length+' − '+mesh.edges.size+' + '+mesh.faces.length+' = '+(mesh.vertices.length-mesh.edges.size+mesh.faces.length)
 $('description').textContent=description+(model.shape==='Cone'?' Includes the tip without a base cap.':'')
 $('notice').textContent=custom?'Custom connections. π₁ and π₂ of this assembly are unclassified. χ counts the current mesh.':'For the abstract surface, including triangular panels. Moving vertices or crossing edges does not change connectivity.'
}

const letter=i=>String.fromCharCode(65+i%26)+ (i<26?'':Math.floor(i/26)+1)
const initial=()=>new T.Quaternion().setFromEuler(new T.Euler(.29,-.42,.08))
let rot=initial(),zoom=1,split=false,labels=false,selected=0,model,dirty=false,hit=[],saved=[],timer
const key='alleluia.visual.v1'
function toast(s){clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3000)}
const hex=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)
let mesh,centre=V(),radius=1,scaleNow=1,manual=false,dragFace=false,snapshots=[]
// Additional triangles have sequential IDs. A join reuses one existing object.
function build(m){
 const base=shapes[m.shape],vertices=base.vertices.map(v=>v.clone()),faces=base.faces.slice(),edges=new Set(base.edges)
 for(const a of m.added||[]){
  const j=vertices.length
  if(a.at!==null&&(!Number.isInteger(a.at)||a.at<0||a.at>=j))throw Error()
  if(a.ids!==undefined&&(!Array.isArray(a.ids)||a.ids.length!==3||a.ids.some((v,k)=>!Number.isInteger(v)||v<0||v>j||k>0&&v<=a.ids[k-1])))throw Error()
  const tri=a.ids|| (a.at===null?[j,j+1,j+2]:[a.at,j,j+1])
  faces.push(tri)
  pairs(tri).forEach(([x,y])=>edges.add(x+'-'+y))
  while(vertices.length<=tri[2])vertices.push(V())
 }
 if(m.points){
  if(!Array.isArray(m.points)||m.points.length!==vertices.length)throw Error()
  m.points.forEach((p,i)=>{
   if(!Array.isArray(p)||p.length!==3||!p.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6))throw Error()
   vertices[i].fromArray(p)
  })
 }else if(m.added?.length)throw Error()
 return {vertices,faces,edges,base:base.faces.length,sheet:base.sheet}
}
function clean(m){
 if(!m||!Object.hasOwn(shapes,m.shape)||typeof m.title!=='string'||!m.title.trim()||m.title.length>70)throw Error()
 if(m.added!==undefined&&(!Array.isArray(m.added)||m.added.length>250))throw Error()
 const g=build(m),out={shape:m.shape,title:m.title,objects:{},arrows:{},palette:{},points:g.vertices.map(v=>v.toArray()),added:(m.added||[]).map(a=>({at:a.at,...(a.ids?{ids:a.ids.slice()}:{}),note:String(a.note||'').slice(0,430)}))}
 out.paths=readPaths(m,g);out.notes=readNotes(m,g);out.names={}
 for(let i=0;i<g.faces.length;i++){
  const v=m.names?.[i]
  if(v!==undefined){if(typeof v!=='string'||v.length>120)throw Error();out.names[i]=v}
 }
 for(const k of ['body','edge','background',...g.faces.keys()]){
  if(hex(m.palette?.[k]))out.palette[k]=m.palette[k]
 }
 for(const [group,keys] of [['objects',g.vertices.keys()],['arrows',g.edges]]){
  for(const k of keys){
   const v=m[group]?.[k]
   if(v!==undefined){
    if(typeof v!=='string'||v.length>120)throw Error()
    out[group][k]=v
   }
  }
 }
 return out
}
try{saved=JSON.parse(localStorage.getItem(key)||'[]').map(clean)}catch{toast('Storage unavailable. Export a backup.')}
let current=-1
function persist(list){
 try{localStorage.setItem(key,JSON.stringify(list));saved=list;return true}
 catch{toast('Cannot save locally. Use Export.');return false}
}
// Three.js projects each face into an orthographic view. Keep screen polygons for picking.
function draw(canvas,g,thumb=false,style=model.palette){
 const bounds=thumb?frame(g):{centre,radius}
 const factor=bounds.radius
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const d=Math.min(2,devicePixelRatio)
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
 }
 const c=canvas.getContext('2d')
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
 const q=thumb?initial():plane==='3D'?rot:projection(),scale=(thumb?w*.43:Math.min(w*.408,(h-(w<550?192:203))*.47)*zoom)/factor
 if(!thumb)scaleNow=scale
 const center=V(w/2,h/2-(thumb?0:-10),0)
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
 camera.position.z=4;camera.updateMatrixWorld()
 const faces=g.faces.map((tri,i)=>{
  const vs=tri.map(j=>g.vertices[j].clone().sub(bounds.centre).applyQuaternion(q))
  const mid=vs.reduce((s,v)=>s.add(v),V()).divideScalar(3)
  const n=new T.Triangle(...vs).getNormal(V())
  const sheet=g.sheet||i>=g.base||g.base===1
  if(sheet?n.z<0:n.dot(mid.clone().add(bounds.centre.clone().applyQuaternion(q)))<0)n.negate()
  const points=vs.map(v=>{
   if(!thumb&&split)v.multiplyScalar(.72).addScaledVector(mid,.56)
   const p=v.project(camera)
   return V(p.x*scale,-p.y*scale,0).add(center)
  })
  return {i,tri,points,z:mid.z,n}
 }).sort((a,b)=>a.z-b.z)
 const front=[],nodes=new Map()
 for(const f of faces){
  if(!thumb&&isolated&&!marks.has(f.i))continue
  c.globalAlpha=!thumb&&marks.size&&!marks.has(f.i)?.30:1
  const {points:p,n,tri,i}=f,active=!thumb&&i===selected
  const back=g.faces.length>1&&n.z<0&&(thumb||!isolated)
  const path=new Path2D()
  p.forEach(({x,y},j)=>j?path.lineTo(x,y):path.moveTo(x,y));path.closePath()
  const light=Math.max(0,n.dot(V(-.48,.72,.50)))
  c.fillStyle=back?'#14334958':active?'rgba(66,227,180,.76)':'hsla('+(205-light*25)+',72%,'+(21+light*31)+'%,.82)'
  const tint=style?.[i]||style?.body
  if(tint){
   c.fillStyle=tint+(back?'50':'e6')
   c.fill(path)
   c.fillStyle='rgba(0,0,0,'+(back?.08:active?0:.32*(1-light))+')'
  }
  c.fill(path)
  c.lineWidth=thumb?.8:active?2:1.35
  c.strokeStyle=back?'#6399bb55':active?'#a6ffe3':thumb?'#8edee9':'#7ddcf1'
  if(style?.edge)c.strokeStyle=style.edge+(back?'66':'ff')
  if(active&&!back){
   c.lineWidth=5;c.strokeStyle='#06242c';c.stroke(path)
   c.lineWidth=2.8;c.strokeStyle='#f6ffff'
  }
  c.stroke(path)
  if(!back){
   front.push({path,i})
   p.forEach((v,j)=>nodes.set(split?i+'-'+j:tri[j],{v,j:tri[j]}))
  }
 }
 c.globalAlpha=1
 for(const {v:{x,y},j} of nodes.values()){
  c.beginPath();c.arc(x,y,thumb?1.4:g.vertices.length>60?2.2:4,0,7)
  c.fillStyle='#dafffa';c.shadowColor='#69ffed';c.shadowBlur=thumb?0:g.vertices.length>60?3:10;c.fill();c.shadowBlur=0
  if(!thumb&&labels&&(!isolated||!marks.size||Array.from(marks).some(i=>g.faces[i].includes(j)))){
   c.font='bold 13px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#081624'
   const s=model.objects[j]||letter(j)
   c.strokeText(s,x,y-10,128);c.fillText(s,x,y-10,128)
  }
 }
 if(!thumb){
  hit=front.reverse()
  overlay(c,faces)
  if(inBuild()&&!split)markHandles(c,g.vertices,scale,center,q)
 }
}
function render(){draw($('view'),mesh)}
function focusFace(){
 const g=mesh,tri=g.faces[selected]
 const mid=new T.Triangle(...tri.map(j=>g.vertices[j])).getNormal(V())
 if(g.sheet||selected>=g.base){rot=new T.Quaternion().setFromUnitVectors(mid,V(0,0,1));return}
 if(mid.dot(g.vertices[tri[0]])<0)mid.negate()
 rot=g.faces.length===1?new T.Quaternion():new T.Quaternion().setFromUnitVectors(mid.normalize(),V(0,0,1))
}
function inspect(){
 focusUI();routeUI();subjects();classifyView();buildFields()
 $('faces').value=selected
 const tri=mesh.faces[selected]; refreshTools()
 $('dots').innerHTML=tri.map((j,i)=>{
  const x=[32,115,198][i],y=[84,24,84][i]
  return '<circle cx="'+x+'" cy="'+y+'" r="15" fill="#153c39" stroke="#4db99e"/><text x="'+x+'" y="'+(y+5)+'">'+letter(j)+'</text>'
 }).join('')
 function inputs(group,items){
  $(group).replaceChildren()
  for(const [k,s,hint] of items){
   const l=document.createElement('label'),b=document.createElement('span'),input=document.createElement('input')
   b.textContent=s;input.placeholder=hint;input.maxLength=120;input.value=model[group][k]||''
   input.onfocus=()=>remember();input.oninput=()=>{model[group][k]=input.value;dirty=true;$('status').textContent='Unsaved changes';render()}
   l.append(b,input);$(group).append(l)
  }
 }
 inputs('objects',tri.map(i=>[i,letter(i),'Object '+letter(i)]))
 inputs('arrows',pairs(tri).map(([a,b],i)=>[a+'-'+b,letter(a)+'→'+letter(b),['First arrow','Second arrow','Composite'][i]]))
 render()
}
function choose(i){selected=i;focusFace();inspect()}
function canLeave(){return !dirty||confirm('Discard unsaved changes?')}
function stats(){
 const g=mesh
 $('stats').textContent=g.vertices.length+' objects  ·  '+g.edges.size+' arrows  ·  '+g.faces.length+(g.faces.length===1?' face':' faces')
 $('faces').replaceChildren(...g.faces.map((_,i)=>new Option((i+1)+' / '+g.faces.length+' · '+(model.names[i]||'Face '+(i+1)),i)))
}
function load(m,index=-1){
 document.querySelector('aside:last-child').scrollTop=0;moving=null;resetFocus();routeId=0;model=clean(m);current=index;dirty=false;zoom=1;rot=initial();split=false;$('explode').classList.remove('on')
 $('drawer').classList.remove('open')
 const g=mesh=build(model)
 snapshots=[]; fit();stats();mode(false);$('source').value='-1';sources()
 $('name').textContent=m.title
 selected=g.faces.map(t=>t.reduce((p,j)=>p.add(g.vertices[j]),V()).applyQuaternion(rot).z).reduce((best,z,i,a)=>z>a[best]?i:best,0)
 $('update').textContent=index<0?'Save to library':'Update saved structure'
 $('remove').hidden=index<0
 $('status').textContent=index<0?'Save a copy to reuse this structure.':'Saved in this browser.'
 library();inspect();switchView(plane)
}
function library(){
 for(const id of ['templates','saved'])$(id).replaceChildren()
 function tile(m,index){
  const b=document.createElement('button'),c=document.createElement('canvas'),desc=document.createElement('div'),s=document.createElement('small')
  b.className='tile'+(index===current&&(index>=0||model.shape===m.shape)?' active':'')
  c.style.cssText='width:43px;height:43px'
  const sample=build(m);desc.textContent=m.title;s.textContent=sample.faces.length===1?'1 face':sample.faces.length+' faces'
  desc.append(s);b.append(c,desc);$(index<0?'templates':'saved').append(b)
  draw(c,sample,true,m.palette)
  b.onclick=()=>{if(canLeave())load(m,index)}
 }
 Object.keys(shapes).forEach(shape=>tile({shape,title:shape},-1))
 saved.forEach(tile);$('filter').oninput()
 if(!saved.length)$('saved').innerHTML='<p>Your saved structures will appear here.</p>'
}
$('faces').onchange=e=>choose(+e.target.value)
$('next').onclick=()=>choose((selected+1)%$('faces').length)
$('prev').onclick=()=>choose((selected+$('faces').length-1)%$('faces').length)
$('library').onclick=()=>{$('drawer').classList.toggle('open');library()}
$('explode').onclick=()=>{split=!split;$('explode').classList.toggle('on',split);render()}
$('labels').onclick=()=>{labels=!labels;$('labels').classList.toggle('on',labels);render()}
$('reset').onclick=()=>{fit();focusFace();render()}
$('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()}catch{toast('Full screen unavailable in this browser')}}
function magnify(f){zoom=Math.min(5,Math.max(.36,zoom*f));render()}
$('plus').onclick=()=>magnify(1.2);$('minus').onclick=()=>magnify(1/1.2)
const canvas=$('view'),pointers=new Map()
let origin,moved=false
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.001))}
const distance=()=>{const [a,b]=pointers.values();return a.distanceTo(b)}
const pos=e=>new T.Vector2(e.clientX,e.clientY)
function pick(e){
 const r=canvas.getBoundingClientRect(),c=canvas.getContext('2d')
 c.save();c.resetTransform()
 const face=hit.find(f=>c.isPointInPath(f.path,e.clientX-r.left,e.clientY-r.top))
 c.restore()
 return face
}
let recorded=false
canvas.onpointerdown=e=>{
 dragFace=false;recorded=false
 moving=inBuild()&&!split&&!pointers.size?grab(e):null
 if(moving!==null){$('corner').value=moving;$('corner').onchange()}
 if(manual&&!pointers.size){
  const face=pick(e)
  if(face){selected=face.i;inspect();dragFace=true}
 }
 canvas.setPointerCapture(e.pointerId);origin=pos(e);pointers.set(e.pointerId,origin);moved=pointers.size>1
}
canvas.onpointermove=e=>{
 const last=pointers.get(e.pointerId)
 if(!last)return
 const p=pos(e),before=pointers.size===2?distance():0
 pointers.set(e.pointerId,p)
 if(before){magnify(distance()/before);return}
 if(p.distanceTo(origin)>4)moved=true
 if(moved&&moving!==null){
  if(!recorded){remember();recorded=true}
  const d=V(p.x-last.x,last.y-p.y,0).divideScalar(scaleNow).applyQuaternion((plane==='3D'?rot:projection()).clone().invert())
  const target=mesh.vertices[moving].clone().add(d)
  if(target.length()<1e6){place(moving,target);writePoint('coords',target);propose()}
  return
 }
 if(moved&&dragFace){
  if(!recorded){remember();recorded=true}
  const d=V(p.x-last.x,last.y-p.y,0).divideScalar(scaleNow).applyQuaternion((plane==='3D'?rot:projection()).clone().invert())
  changePoints(v=>v.add(d))
  return
 }
 if(moved&&plane==='3D'){rot.premultiply(new T.Quaternion().setFromEuler(new T.Euler((p.y-last.y)*.009,(p.x-last.x)*.009,0))).normalize();render()}
}
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);moved=true}
canvas.onpointerup=e=>{
 pointers.delete(e.pointerId)
 if(moving!==null){moving=null;return}
 if(moved)return
 const face=pick(e)
 if(tracing()){tapPath(e,face);return}
 if(focusing()&&face){selected=face.i;toggleMark(selected);inspect();return}
 if(face){selected=face.i;inspect();if(document.fullscreenElement)document.exitFullscreen()}
}
for(const shape of Object.keys(shapes))$('shape').add(new Option(shape,shape))
const dialog=document.querySelector('dialog')
function promptName(create){
 $('heading').textContent=create?'New structure':'Save a copy'
 $('choices').hidden=!create
 $('title').value=create?'':model.title+(current<0?'':' copy')
 $('shape').value=model.shape
 $('note').textContent='Saved in this browser. Export JSON to keep a separate backup.'
 $('confirm').textContent=create?'Create':'Save copy'
 dialog.showModal();$('title').select()
}
$('create').onclick=()=>{if(canLeave())promptName(true)}
$('save').onclick=()=>promptName(false)
$('cancel').onclick=()=>dialog.close()
$('form').onsubmit=e=>{
 e.preventDefault()
 const title=$('title').value.trim()
 if(!title)return
 const copy=$('choices').hidden
 const m=clean(copy?{...model,title}:{title,shape:$('shape').value})
 dialog.close()
 if(persist([...saved,m])){
  const old=selected
  load(m,saved.length-1)
  if(copy)choose(old)
  toast('Saved to library')
 }
}
$('update').onclick=()=>{
 if(current<0)return promptName(false)
 const list=saved.slice();list[current]=clean(model)
 if(persist(list)){dirty=false;sources();library();$('status').textContent='Saved in this browser.';toast('Changes saved')}
}
$('remove').onclick=()=>{
 if(current>=0&&confirm('Delete this saved structure and its edits?')&&persist(saved.filter((_,i)=>i!==current)))load({shape:model.shape,title:model.shape})
}
$('export').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(model,null,2)],{type:'application/json'}))
 a.download=model.title+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f||!canLeave())return
 try{
  if(f.size>16000000)throw Error()
  const m=clean(JSON.parse(await f.text()))
  if(persist([...saved,m])){load(m,saved.length-1);toast('Imported a new copy')}
 }catch{toast('Choose a valid Alleluia structure JSON file.')}
}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
function frame(g){
 const box=new T.Box3().setFromPoints(g.vertices),centre=box.getCenter(V())
 return {centre,radius:Math.max(.1,...g.vertices.map(v=>v.distanceTo(centre)))}
}
function fit(){
 const f=frame(mesh);centre=f.centre;radius=f.radius;zoom=1
}
function remember(){
 snapshots.push({model:structuredClone(model),selected,dirty,rot:rot.clone(),centre:centre.clone(),radius,zoom})
 if(snapshots.length>40)snapshots.shift()
 $('undo').disabled=false
}
function changed(){
 dirty=true;$('status').textContent='Unsaved changes';render()
}
$('undo').onclick=()=>{
 if(!snapshots.length)return
 const s=snapshots.pop()
 ;({model,selected,rot,centre,radius,zoom}=s)
 mesh=build(model);$('name').textContent=model.title;stats();sources();inspect();changed()
}
function mode(on){
 manual=on
 $('manual').classList.toggle('on',on)
 $('manual').textContent=on?'✓ Drag face':'Drag face'
 $('hint').textContent=on?'Drag a face · Drag outside to rotate':'Drag to rotate · Tap a face to edit'
 if(on&&split)$('explode').click()
}
$('manual').onclick=()=>{mode(!manual);switchView(plane)}
$('explode').addEventListener('click',()=>mode(false))
for(const b of document.querySelectorAll('[data-panel]'))b.onclick=()=>{
 for(const a of document.querySelectorAll('[data-panel]')){
  $(a.dataset.panel).hidden=a!==b;a.classList.toggle('on',a===b)
 }
 if(b.dataset.panel!=='tools')mode(false)
 else sources()
 if((inBuild()||tracing())&&split)$('explode').click()
 if(inBuild())resetFocus()
 inspect();switchView(plane)
}
function changePoints(fn){
 const indices=mesh.faces[selected],points=indices.map(i=>fn(mesh.vertices[i].clone()))
 if(points.some(p=>p.toArray().some(x=>!Number.isFinite(x)||Math.abs(x)>1e6)))return toast('Movement limit reached')
 indices.forEach((j,k)=>{mesh.vertices[j]=points[k];model.points[j]=points[k].toArray()})
 changed()
}
for(const [name,value] of [['X',.1],['Y',.1],['Z',.1],['Turn °',15],['Size %',10]]){
 const tr=$('steps').insertRow()
 tr.insertCell().textContent=name
 const input=document.createElement('input')
 input.type='number';input.min='0.001';input.step='any';input.value=value;input.max=name==='Size %'?99:360
 input.setAttribute('aria-label',name+' step')
 for(const sign of [-1,1]){
  const b=document.createElement('button')
  b.textContent=sign===1?'+':'−';b.title=(sign===1?'Increase ':'Decrease ')+name
  tr.insertCell().append(b)
  if(sign===-1)tr.insertCell().append(input)
  b.onclick=()=>{
   if(!input.value||!input.reportValidity())return
   remember()
   const delta=sign*Number(input.value)
   const mid=mesh.faces[selected].reduce((s,j)=>s.add(mesh.vertices[j]),V()).divideScalar(3)
   const axis=V(0,0,1).applyQuaternion((plane==='3D'?rot:projection()).clone().invert())
   changePoints(p=>{
    if(name.length===1){p[name.toLowerCase()]+=delta;return p}
    p.sub(mid)
    if(name==='Turn °')p.applyAxisAngle(axis,delta*Math.PI/180)
    else p.multiplyScalar(1+delta/100)
    return p.add(mid)
   })
  }
 }
}
function paint(){
 const bg=model.palette.background,stage=$('stage')
 stage.style.background=bg||''
 stage.style.setProperty('--bg',bg||'#090e17')
 stage.classList.toggle('light',!!bg&&new T.Color(bg).getHSL({}).l>.56)
 $('palette').replaceChildren()
 for(const [k,title,def] of [[selected,'Selected face','#40e5b2'],['body','Base colour','#198fb4'],['edge','Edges','#77d9ff'],['background','Background','#090e17']]){
  const cap=document.createElement('div'),row=document.createElement('div')
  cap.className='cap';cap.textContent=title;row.className='swatches'
  const set=v=>{remember();model.palette[k]=v;paint();changed()}
  const colours=k==='background'?['#090e17','#25364d','#3e2245','#13403e','#fff5de','#ffffff']:['#40e5b2','#39a7ff','#ae86ff','#ff759c','#ffab52','#ffdf61']
  for(const v of colours){
   const b=document.createElement('button')
   b.style.background=v;b.title=title+' '+v;b.classList.toggle('chosen',model.palette[k]===v)
   b.onclick=()=>set(v);row.append(b)
  }
  const input=document.createElement('input');input.type='color';input.title='Custom '+title
  input.value=model.palette[k]||def;input.onchange=()=>set(input.value)
  row.append(input);$('palette').append(cap,row)
 }
}
$('unpaint').onclick=()=>{remember();delete model.palette[selected];paint();changed()}
$('clearStyle').onclick=()=>{remember();model.palette={};paint();changed()}
const effects={
 add:['Addition','Copy all three objects and arrows into this structure.'],
 join:['Join at first object','Use the first object of the selected destination face in place of the first source object. Copy the other two and all arrow labels.'],
 colour:['Mark face','Apply a colour to the selected destination face.'],
 copy:['Copy interpretation','Append source object and arrow labels to corresponding items on the selected face. Shared items change too.']
}
let rules=[]
const ruleKey='alleluia.operations.v1'
try{rules=JSON.parse(localStorage.getItem(ruleKey)||'[]').filter(r=>Object.hasOwn(effects,r.kind)&&hex(r.tint)&&typeof r.name==='string'&&typeof r.text==='string')}catch{}
function sources(){
 const old=$('source').value
 $('source').replaceChildren(new Option('This structure','-1'),...saved.map((m,i)=>new Option((i+1)+' · '+m.title,i)))
 if(old&&+old<saved.length)$('source').value=old
 parts()
}
function source(){return saved[+$('source').value]||model}
function parts(){
 const m=source(),g=build(m),old=$('part').selectedIndex
 $('part').replaceChildren(...g.faces.map((t,i)=>new Option('Face '+(i+1)+' · '+t.map(j=>m.objects[j]||letter(j)).join(' → '),i)))
 $('part').selectedIndex=old>=0&&old<g.faces.length?old:0
 explain()
}
function explain(){
 const kind=$('action').value
 if(!kind||!model)return
 const m=source(),t=build(m).faces[+$('part').value],d=mesh.faces[selected]
 $('summary').textContent=kind==='colour'?'Only the selected face will change.':t.map(j=>m.objects[j]||letter(j)).join(' → ')+'  ·  Into '+model.title+(kind==='add'?'':' / face '+(selected+1))
 $('meaning').textContent=effects[kind][1]+(kind==='join'?' '+(m.objects[t[0]]||letter(t[0]))+' becomes '+(model.objects[d[0]]||letter(d[0]))+'.':'')
 $('run').textContent=effects[kind][0]
}
$('source').onchange=parts
$('part').onchange=$('action').onchange=explain
for(const [k,[title]] of Object.entries(effects)){
 $('effect').add(new Option(title,k))
 if(k!=='colour')$('action').add(new Option(title,k))
}
function applyRule({kind,name,text,tint}){
 const m=source(),g=build(m),i=+$('part').value,t=g.faces[i],target=mesh.faces[selected]
 if(kind==='colour'){remember();model.palette[selected]=tint;paint();changed();return}
 if(kind==='copy'){
  const edits=[]
  for(const [group,from,to] of [['objects',t,target],['arrows',pairs(t).map(p=>p.join('-')),pairs(target).map(p=>p.join('-'))]]){
   from.forEach((k,j)=>{
    const value=m[group][k],old=model[group][to[j]]
    if(value&&value!==old)edits.push([group,to[j],old?old+' / '+value:value])
   })
  }
  if(!edits.length)return toast('No new labels to copy')
  if(edits.some(e=>e[2].length>120))return toast('Combined label exceeds 120 characters')
  remember()
  for(const [group,k,v] of edits)model[group][k]=v
  if(tint)model.palette[selected]=tint
 }else{
  if(model.added.length>=250)return toast('This structure already has 250 added faces')
  const at=kind==='join'?target[0]:null
  const j=model.points.length,dest=at===null?[j,j+1,j+2]:[at,j,j+1]
  const box=new T.Box3().setFromPoints(mesh.vertices)
  let pts
  if(at===null){
   const x=box.max.x+1.1,y=box.getCenter(V()).y
   pts=[[x,y+.78,0],[x-.78,y-.58,0],[x+.78,y-.58,0]]
  }else{
   const p=mesh.vertices[at],a=model.added.filter(f=>f.at===at).length*1.15+(p.x<centre.x?Math.PI:0)
   pts=[a-.49,a+.49].map(b=>[p.x+1.65*Math.cos(b),p.y+1.65*Math.sin(b),p.z+.38])
  }
  if(pts.flat().some(v=>Math.abs(v)>1e6))return toast('Movement limit reached')
  remember()
  model.points.push(...pts)
  model.added.push({at,note:name+' · '+m.title+' / face '+(i+1)+(text?' — '+text:'')})
  t.forEach((v,k)=>{if(dest[k]!==at)model.objects[dest[k]]=m.objects[v]||letter(v)})
  pairs(t).forEach((p,k)=>{model.arrows[pairs(dest)[k].join('-')]=m.arrows[p.join('-')]||''})
  const next=mesh.faces.length
  if(m.names[i])model.names[next]=m.names[i]
  function transfer(from,to){if(m.notes[from])model.notes[to]=m.notes[from]}
  transfer('f'+i,'f'+next)
  t.forEach((id,k)=>{if(dest[k]!==at)transfer('o'+id,'o'+dest[k])})
  pairs(t).forEach((p,k)=>transfer('a'+p.join('-'),'a'+pairs(dest)[k].join('-')))
  mesh=build(model);selected=mesh.faces.length-1
  model.palette[selected]=tint||m.palette[i]||m.palette.body||'#40e5b2'
  fit();rot=new T.Quaternion();stats()
  if(split)$('explode').click()
 }
 parts();inspect();changed();toast(name+' applied · Save to keep')
}
$('run').onclick=()=>applyRule({kind:$('action').value,name:$('run').textContent})
function showRules(){
 $('buttons').replaceChildren()
 rules.forEach((r,i)=>{
  const row=document.createElement('div'),b=document.createElement('button'),remove=document.createElement('button'),info=document.createElement('p')
  row.className='row';b.className='space';b.style.borderColor=r.tint;b.textContent=r.name
  b.onclick=()=>applyRule(r);remove.textContent='×';remove.title='Remove '+r.name
  remove.onclick=()=>{if(confirm('Remove this transformation button?'))storeRules(rules.filter((_,j)=>j!==i))}
  info.textContent=effects[r.kind][0]+' · '+r.text
  row.append(b,remove);$('buttons').append(row,info)
 })
}
function storeRules(next){
 try{localStorage.setItem(ruleKey,JSON.stringify(next));rules=next;showRules()}
 catch{toast('Cannot save transformations in this browser')}
}
$('rule').onsubmit=e=>{
 e.preventDefault()
 const name=$('ruleName').value.trim(),text=$('definition').value.trim()
 if(!name||!text)return
 storeRules([...rules,{name,text,kind:$('effect').value,tint:$('tint').value}])
 $('custom').open=false;$('rule').reset()
}
function refreshTools(){
 $('undo').disabled=!snapshots.length
 $('history').textContent=model.added[selected-shapes[model.shape].faces.length]?.note||''
 paint();explain()
}
showRules()

let plane='3D',handles=[],moving=null
const inBuild=()=>!$('builder').hidden
const projection=()=>new T.Quaternion().setFromEuler(new T.Euler(plane==='XZ'?Math.PI/2:0,plane==='YZ'?-Math.PI/2:0,0))
function switchView(next){
 plane=next
 for(const b of document.querySelectorAll('[data-view]'))b.classList.toggle('on',b.dataset.view===plane)
 $('hint').textContent=tracing()?(route()?'Tap objects or faces to add stops':'Create a path below'):focusing()?'Tap faces to highlight together':inBuild()?'Drag corners · Tap a face':plane==='3D'?(manual?'Drag face · Drag outside to rotate':'Drag to rotate · Tap a face'):'2D projection · Pick overlapping faces below'
 render()
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>switchView(b.dataset.view)
function words(s){return (s.trim().match(/\S+/gu)||[]).length}
function readNotes(m,g){
 const notes={}
 const keys=['shape',...g.faces.map((_,i)=>'f'+i),...g.vertices.map((_,i)=>'o'+i),...Array.from(g.edges,k=>'a'+k)]
 for(const k of keys){
  const value=m.notes?.[k]
  if(value===undefined)continue
  if(typeof value!=='string'||words(value)>1000)throw Error()
  notes[k]=value
 }
 return notes
}
function subjects(){
 const tri=mesh.faces[selected],list=$('subject'),old=list.value
 const rows=[['Whole shape','shape'],['Face '+(selected+1),'f'+selected],
  ...tri.map(i=>['Object '+letter(i),'o'+i]),...pairs(tri).map(([a,b])=>['Arrow '+letter(a)+' → '+letter(b),'a'+a+'-'+b])]
 list.replaceChildren(...rows.map(([s,k])=>new Option(s+(model.notes[k]?' •':''),k)))
 list.value=rows.some(([,k])=>k===old)?old:'f'+selected
 noteFields()
}
function noteField(){
 const k=$('subject').value
 return k==='shape'?[model,'title']:[model[{f:'names',a:'arrows',o:'objects'}[k[0]]],k.slice(1)]
}
function noteFields(){
 const [obj,k]=noteField()
 $('noteName').value=obj[k]||'';$('noteName').maxLength=k==='title'?70:120
 $('prose').value=model.notes[$('subject').value]||''
 $('count').textContent=words($('prose').value)+' / 1,000 words'
}
$('subject').onchange=noteFields
for(const id of ['prose','noteName'])$(id).onfocus=remember
$('prose').oninput=()=>{
 const k=$('subject').value,s=$('prose').value,n=words(s)
 if(n>1000){$('prose').value=model.notes[k]||'';toast('Limit of 1,000 words per note');return}
 model.notes[k]=s;$('count').textContent=n+' / 1,000 words';changed()
}
$('noteName').oninput=()=>{
 const [obj,k]=noteField()
 obj[k]=$('noteName').value.trim()||(k==='title'?model.shape:'')
 $('name').textContent=model.title;stats();$('faces').value=selected;changed()
}
function coords(id){
 for(const axis of 'XYZ'){
  const l=document.createElement('label'),input=document.createElement('input')
  input.type='number';input.step='any';input.required=true;input.min=-10000;input.max=10000
  l.textContent=axis;l.append(input);$(id).append(l)
 }
}
coords('coords');coords('tip')
function writePoint(id,p){
 const a=p.toArray()
 $(id).querySelectorAll('input').forEach((el,i)=>el.value=+a[i].toFixed(4))
}
function getPoint(id){
 const fields=[...$(id).querySelectorAll('input')]
 if(fields.some(el=>!el.reportValidity()))return
 return V(...fields.map(el=>+el.value))
}
function propose(){
 const a=mesh.vertices[+$('first').value],b=mesh.vertices[+$('second').value]
 const edge=b.clone().sub(a),mid=a.clone().lerp(b,.5)
 const outside=mid.clone().sub(centre).projectOnPlane(edge)
 if(outside.lengthSq()<.001)outside.copy(V(.5,1,.7).projectOnPlane(edge))
 writePoint('tip',mid.addScaledVector(outside.normalize(),Math.max(.4,edge.length()*.65)).add(V(0,0,.45)))
}
function buildFields(j){
 if(!inBuild())return
 const tri=mesh.faces[selected]
 for(const [id,value] of [['first',tri[0]],['second',tri[1]],['third',-1],['corner',j??tri[0]]]){
  const menu=$(id)
  menu.replaceChildren(...mesh.vertices.map((_,i)=>new Option(letter(i)+(model.objects[i]?' · '+model.objects[i]:''),i)))
  if(id==='third')menu.add(new Option('New tip…','-1'),0)
  menu.value=value
 }
 $('tip').hidden=false;propose();$('corner').onchange()
}
$('first').onchange=$('second').onchange=propose
$('third').onchange=()=>$('tip').hidden=$('third').value!=='-1'
$('corner').onchange=()=>{writePoint('coords',mesh.vertices[+$('corner').value]);render()}
function place(j,p){
 mesh.vertices[j].copy(p);model.points[j]=p.toArray();changed()
}
$('moveOne').onclick=()=>{
 const p=getPoint('coords')
 if(!p)return
 remember();place(+$('corner').value,p);fit();propose();render()
}
$('grow').onclick=()=>{
 if(model.added.length>=250)return toast('Limit of 250 additional panels')
 const a=+$('first').value,b=+$('second').value,c=+$('third').value
 const p=c===-1?getPoint('tip'):mesh.vertices[c]
 if(!p)return
 const ids=[a,b,c===-1?mesh.vertices.length:c].sort((x,y)=>x-y)
 if(new Set(ids).size<3||new T.Triangle(mesh.vertices[a],mesh.vertices[b],p).getArea()<1e-8)return toast('Choose three distinct, non-collinear points')
 if(mesh.faces.some(t=>t.join()===ids.join()))return toast('That triangle already exists')
 remember()
 if(c===-1)model.points.push(p.toArray())
 model.added.push({at:null,ids,note:'Built by hand'})
 mesh=build(model);selected=mesh.faces.length-1;fit();stats();parts();inspect();changed()
}
$('back').onclick=()=>$('undo').click()
$('fresh').onclick=()=>{
 if(canLeave()){load({title:'Freeform',shape:'Triangle'});rot=new T.Quaternion();switchView('3D')}
}
function markHandles(c,vs,scale,center,q){
 handles=vs.map((v,i)=>{
  const p=v.clone().sub(centre).applyQuaternion(q)
  return {x:center.x+scale*p.x,y:center.y-scale*p.y,z:p.z,i}
 }).sort((a,b)=>a.z-b.z)
 for(const {x,y,i} of handles){
  const current=i===+$('corner').value
  c.beginPath();c.arc(x,y,current?9:6,0,tau);c.fillStyle=current?'#ffbb54':'#82f6db';c.fill()
  c.strokeStyle='#081624';c.lineWidth=2;c.stroke()
  if(!labels&&mesh.faces[selected].includes(i)){
   c.fillStyle='#fff';c.textAlign='center';c.font='bold 13px system-ui';c.lineWidth=3
   c.strokeText(letter(i),x,y-13);c.fillText(letter(i),x,y-13)
  }
 }
}
function grab(e){
 const r=canvas.getBoundingClientRect()
 let best=20,found=null
 for(const h of handles){
  const d=Math.hypot(e.clientX-r.left-h.x,e.clientY-r.top-h.y)
  if(d<=best){found=h.i;best=d}
 }
 return found
}
$('filter').oninput=()=>{
 for(const tile of $('templates').children)tile.hidden=!tile.textContent.toLowerCase().includes($('filter').value.toLowerCase())
}

const inks=['#ffac31','#fa68ce','#6effbe','#90a6ff','#fff384','#ff735a']
let routeId=0,targets=new Map(),isolated=false
const marks=new Set()
const tracing=()=>!$('routes').hidden
const focusing=()=>!$('focus').hidden
const route=()=>model.paths[routeId]
const stopName=k=>k[0]==='v'?letter(+k.slice(1))+(model.objects[+k.slice(1)]?' · '+model.objects[+k.slice(1)]:''):'Face '+(+k.slice(1)+1)+(model.names[+k.slice(1)]?' · '+model.names[+k.slice(1)]:'')
function readPaths(m,g){
 if(m.paths===undefined)return []
 if(!Array.isArray(m.paths)||m.paths.length>100)throw Error()
 return m.paths.map(p=>{
  if(!p||typeof p.name!=='string'||p.name.length>80||!hex(p.color)||!Array.isArray(p.stops)||p.stops.length>500||typeof p.note!=='string'||p.note.length>5000)throw Error()
  for(const k of p.stops)if(typeof k!=='string'||!/^[vf](0|[1-9]\d*)$/.test(k)||+k.slice(1)>=(k[0]==='v'?g.vertices.length:g.faces.length))throw Error()
  return {name:p.name,color:p.color,visible:p.visible!==false,note:p.note,stops:p.stops.slice()}
 })
}
function resetFocus(){marks.clear();isolated=false}
function focusUI(){
 for(const i of marks)if(!mesh.faces[i])marks.delete(i)
 if(!marks.size)isolated=false
 $('mark').textContent=(marks.has(selected)?'Unmark':'Mark')+' face '+(selected+1)
 $('reveal').hidden=!isolated;$('isolate').disabled=!marks.size
 $('isolate').textContent=isolated?'Show all':'Isolate ('+marks.size+')'
 $('marked').replaceChildren()
 for(const i of marks){
  const b=document.createElement('button')
  b.textContent='×  '+stopName('f'+i);b.style.borderColor=inks[i%inks.length]
  b.onclick=()=>toggleMark(i);$('marked').append(b)
 }
}
function toggleMark(i){
 if(marks.has(i))marks.delete(i);else marks.add(i)
 focusUI();render()
}
$('mark').onclick=()=>toggleMark(selected)
$('isolate').onclick=()=>{isolated=!isolated;focusUI();render()}
$('clearMarks').onclick=()=>{resetFocus();focusUI();render()}
function routeUI(){
 if(!tracing())return
 routeId=Math.max(0,Math.min(model.paths.length-1,routeId))
 const r=route(),menu=$('route'),stop=$('stop'),last=stop.value
 menu.replaceChildren(...model.paths.map((p,i)=>new Option(p.name||'Path '+(i+1),i)))
 menu.value=String(routeId);menu.disabled=!r
 $('editor').hidden=!r;$('start').hidden=!!r
 $('legend').replaceChildren()
 model.paths.forEach((p,i)=>{
  const label=document.createElement('label'),box=document.createElement('input'),s=document.createElement('span')
  box.type='checkbox';box.checked=p.visible;box.style.accentColor=p.color
  box.onchange=()=>{remember();p.visible=box.checked;changed()}
  s.style.color=p.color;s.textContent=(p.name||'Path '+(i+1))+' · '+p.stops.length+' stops'
  label.append(box,s);$('legend').append(label)
 })
 if(!r)return
 $('ink').value=r.color;$('routeName').value=r.name;$('routeNote').value=r.note
 const keys=[...mesh.vertices.map((_,i)=>'v'+i),...mesh.faces.map((_,i)=>'f'+i)]
 stop.replaceChildren(...keys.map(k=>new Option(stopName(k),k)))
 if(keys.includes(last))stop.value=last
 $('itinerary').replaceChildren()
 r.stops.forEach((k,i)=>{
  const item=document.createElement('li'),b=document.createElement('button')
  b.textContent='×';b.title='Remove stop '+(i+1)
  b.onclick=()=>{remember();r.stops.splice(i,1);routeUI();changed()}
  item.append(stopName(k),b);$('itinerary').append(item)
 })
}
function createRoute(copy){
 if(model.paths.length>=100)return toast('Maximum of 100 paths')
 remember()
 const i=model.paths.length
 model.paths.push({name:copy?(route().name+' copy').slice(0,80):'Path '+(i+1),color:inks[i%inks.length],visible:true,stops:copy?route().stops.slice():[],note:copy?route().note:''})
 routeId=i;routeUI();changed();switchView(plane);$('routeName').select()
}
function addStop(k){
 const r=route()
 if(!r)return toast('Create a path first')
 if(r.stops.length>=500)return toast('Maximum of 500 stops')
 if(r.stops.at(-1)===k)return toast('Choose a different next stop')
 remember();r.stops.push(k);r.visible=true;routeUI();changed()
}
$('newRoute').onclick=()=>createRoute(false)
$('duplicate').onclick=()=>createRoute(true)
$('append').onclick=()=>addStop($('stop').value)
$('reverse').onclick=()=>{remember();route().stops.reverse();routeUI();changed()}
$('route').onchange=e=>{routeId=+e.target.value;routeUI();render()}
$('deleteRoute').onclick=()=>{
 if(confirm('Delete this path?')){remember();model.paths.splice(routeId,1);routeUI();changed();switchView(plane)}
}
for(const [id,k] of [['routeName','name'],['routeNote','note'],['ink','color']]){
 $(id).onfocus=remember
 $(id).oninput=e=>{route()[k]=e.target.value;changed()}
 $(id).onchange=routeUI
}
function tapPath(e,face){
 const r=canvas.getBoundingClientRect()
 let best=17,key
 for(const [k,p] of targets)if(k[0]==='v'){
  const d=Math.hypot(p.x+r.left-e.clientX,p.y+r.top-e.clientY)
  if(d<best){key=k;best=d}
 }
 if(key||face)addStop(key||'f'+face.i)
}
// Paths reference object and panel IDs independently of the morphism table.
// Separate repeated traversals of each unordered pair into screen-space lanes.
function overlay(c,faces){
 targets.clear()
 const active=faces.filter(f=>!isolated||marks.has(f.i))
 c.save()
 for(const f of active){
  const mid=f.points.reduce((p,v)=>p.add(v),V()).divideScalar(3)
  targets.set('f'+f.i,mid)
  f.tri.forEach((j,k)=>targets.set('v'+j,f.points[k]))
  if(labels&&model.names[f.i]&&(f.n.z>=0||isolated)){
   c.font='bold 12px system-ui';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#081624';c.fillStyle='#ffffff'
   c.strokeText(model.names[f.i],mid.x,mid.y-9,116);c.fillText(model.names[f.i],mid.x,mid.y-9,116)
  }
  if(marks.has(f.i)){
   const colour=inks[f.i%inks.length]
   c.beginPath();f.points.forEach(({x,y},i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
   c.fillStyle=colour+'66';c.fill();c.strokeStyle=colour;c.lineWidth=3;c.stroke()
   c.font='bold 13px system-ui';c.textAlign='center';c.strokeStyle='#081624';c.fillStyle='white'
   c.strokeText(f.i+1,mid.x,mid.y+4);c.fillText(f.i+1,mid.x,mid.y+4)
  }
 }
 const lanes=new Map()
 for(const p of model.paths){
  if(!p.visible)continue
  for(let i=1;i<p.stops.length;i++){
   const a=p.stops[i-1],b=p.stops[i],u=targets.get(a),v=targets.get(b)
   if(!u||!v)continue
   const key=[a,b].sort().join(':'),j=lanes.get(key)||0
   lanes.set(key,j+1)
   const dx=v.x-u.x,dy=v.y-u.y,len=Math.hypot(dx,dy)
   if(len<1)continue
   const bend=(a<b?1:-1)*(j%2?-1:1)*(Math.min(26,len*.25)+Math.floor(j/2)*21)
   const x=(u.x+v.x)/2-dy/len*bend,y=(u.y+v.y)/2+dx/len*bend
   c.beginPath();c.moveTo(u.x,u.y);c.quadraticCurveTo(x,y,v.x,v.y)
   c.strokeStyle='#07121f';c.lineWidth=5.5;c.stroke();c.strokeStyle=p.color;c.lineWidth=3;c.stroke()
   c.save();c.translate((u.x+v.x+2*x)/4,(u.y+v.y+2*y)/4);c.rotate(Math.atan2(dy,dx))
   c.beginPath();c.moveTo(8,0);c.lineTo(-5,-6);c.lineTo(-5,6);c.closePath()
   c.lineWidth=1;c.strokeStyle='#07121f';c.stroke();c.fillStyle=p.color;c.fill();c.restore()
  }
 }
 for(const p of model.paths){
  if(!p.visible)continue
  for(const k of new Set(p.stops)){
   const v=targets.get(k)
   if(!v)continue
   c.beginPath();c.arc(v.x,v.y,4.5,0,tau);c.fillStyle=p.color;c.fill();c.strokeStyle='#07121f';c.lineWidth=1.5;c.stroke()
  }
 }
 c.restore()
}

$('reveal').onclick=()=>$('isolate').click()
load({shape:'Icosahedron',title:'Icosahedron'})
new ResizeObserver(()=>{render();library()}).observe($('stage'))

