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
const letter=i=>String.fromCharCode(65+i%26)+(i>=26?'′':'')
const initial=()=>new T.Quaternion().setFromEuler(new T.Euler(.29,-.42,.08))
let rot=initial(),zoom=1,split=false,labels=false,selected=0,model,dirty=false,hit=[],saved=[],timer
const key='alleluia.visual.v1'
function toast(s){clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3000)}
function clean(m){
 if(!m||!Object.hasOwn(shapes,m.shape)||typeof m.title!=='string'||!m.title.trim()||m.title.length>70)throw Error()
 const g=shapes[m.shape],out={shape:m.shape,title:m.title,objects:{},arrows:{}}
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
function draw(canvas,g,thumb=false){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const d=Math.min(2,devicePixelRatio)
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
 }
 const c=canvas.getContext('2d')
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
 const q=thumb?initial():rot,scale=thumb?w*.43:Math.min(w*.408,(h-140)*.46)*zoom
 const center=V(w/2,h/2-(thumb?0:6),0)
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
 camera.position.z=4;camera.updateMatrixWorld()
 const faces=g.faces.map((tri,i)=>{
  const vs=tri.map(j=>g.vertices[j].clone().applyQuaternion(q))
  const mid=vs.reduce((s,v)=>s.add(v),V()).divideScalar(3)
  const n=new T.Triangle(...vs).getNormal(V())
  if(g.faces.length===1&&n.z<0||g.faces.length>1&&n.dot(mid)<0)n.negate()
  const points=vs.map(v=>{
   if(!thumb&&split)v.multiplyScalar(.72).addScaledVector(mid,.56)
   const p=v.project(camera)
   return V(p.x*scale,-p.y*scale,0).add(center)
  })
  return {i,tri,points,z:mid.z,n}
 }).sort((a,b)=>a.z-b.z)
 const front=[],nodes=new Map()
 for(const f of faces){
  const {points:p,n,tri,i}=f,active=!thumb&&i===selected
  const back=g.faces.length>1&&n.z<0
  const path=new Path2D()
  p.forEach(({x,y},j)=>j?path.lineTo(x,y):path.moveTo(x,y));path.closePath()
  const light=Math.max(0,n.dot(V(-.48,.72,.50)))
  c.fillStyle=back?'#14334958':active?'rgba(66,227,180,.76)':'hsla('+(205-light*25)+',72%,'+(21+light*31)+'%,.82)'
  c.fill(path)
  c.lineWidth=thumb?.8:active?2:1.35
  c.strokeStyle=back?'#6399bb55':active?'#a6ffe3':thumb?'#8edee9':'#7ddcf1'
  c.stroke(path)
  if(!back){
   front.push({path,i})
   p.forEach((v,j)=>nodes.set(split?i+'-'+j:tri[j],{v,j:tri[j]}))
  }
 }
 for(const {v:{x,y},j} of nodes.values()){
  c.beginPath();c.arc(x,y,thumb?1.4:4,0,7)
  c.fillStyle='#dafffa';c.shadowColor='#69ffed';c.shadowBlur=thumb?0:10;c.fill();c.shadowBlur=0
  if(!thumb&&labels){
   c.font='bold 13px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#081624'
   const s=model.objects[j]||letter(j)
   c.strokeText(s,x,y-10,128);c.fillText(s,x,y-10,128)
  }
 }
 if(!thumb)hit=front.reverse()
}
function render(){draw($('view'),shapes[model.shape])}
function focusFace(){
 const g=shapes[model.shape],mid=g.faces[selected].reduce((s,i)=>s.add(g.vertices[i]),V())
 rot=g.faces.length===1?new T.Quaternion():new T.Quaternion().setFromUnitVectors(mid.normalize(),V(0,0,1))
}
function inspect(){
 $('faces').value=selected
 const tri=shapes[model.shape].faces[selected]
 $('dots').innerHTML=tri.map((j,i)=>{
  const x=[32,115,198][i],y=[84,24,84][i]
  return '<circle cx="'+x+'" cy="'+y+'" r="15" fill="#153c39" stroke="#4db99e"/><text x="'+x+'" y="'+(y+5)+'">'+letter(j)+'</text>'
 }).join('')
 function inputs(group,items){
  $(group).replaceChildren()
  for(const [k,s,hint] of items){
   const l=document.createElement('label'),b=document.createElement('span'),input=document.createElement('input')
   b.textContent=s;input.placeholder=hint;input.maxLength=120;input.value=model[group][k]||''
   input.oninput=()=>{model[group][k]=input.value;dirty=true;$('status').textContent='Unsaved changes';render()}
   l.append(b,input);$(group).append(l)
  }
 }
 inputs('objects',tri.map(i=>[i,letter(i),'Object '+letter(i)]))
 inputs('arrows',pairs(tri).map(([a,b],i)=>[a+'-'+b,letter(a)+'→'+letter(b),['First arrow','Second arrow','Composite'][i]]))
 render()
}
function choose(i){selected=i;focusFace();inspect()}
function canLeave(){return !dirty||confirm('Discard unsaved changes?')}
function load(m,index=-1){
 model=clean(m);current=index;dirty=false;zoom=1;rot=initial();split=false;$('explode').classList.remove('on')
 $('drawer').classList.remove('open')
 const g=shapes[m.shape]
 $('name').textContent=m.title
 $('stats').textContent=g.vertices.length+' objects  ·  '+g.edges.size+' arrows  ·  '+g.faces.length+(g.faces.length===1?' face':' faces')
 $('faces').replaceChildren(...g.faces.map((_,i)=>new Option('Face '+(i+1)+' of '+g.faces.length,i)))
 selected=g.faces.map(t=>t.reduce((p,j)=>p.add(g.vertices[j]),V()).applyQuaternion(rot).z).reduce((best,z,i,a)=>z>a[best]?i:best,0)
 $('update').textContent=index<0?'Save to library':'Update saved structure'
 $('remove').hidden=index<0
 $('status').textContent=index<0?'Save a copy to reuse this structure.':'Saved in this browser.'
 library();inspect()
}
function library(){
 for(const id of ['templates','saved'])$(id).replaceChildren()
 function tile(m,index){
  const b=document.createElement('button'),c=document.createElement('canvas'),desc=document.createElement('div'),s=document.createElement('small')
  b.className='tile'+(index===current&&(index>=0||model.shape===m.shape)?' active':'')
  c.style.cssText='width:43px;height:43px'
  desc.textContent=m.title;s.textContent=shapes[m.shape].faces.length===1?'1 face':shapes[m.shape].faces.length+' faces'
  desc.append(s);b.append(c,desc);$(index<0?'templates':'saved').append(b)
  draw(c,shapes[m.shape],true)
  b.onclick=()=>{if(canLeave())load(m,index)}
 }
 Object.keys(shapes).forEach(shape=>tile({shape,title:shape},-1))
 saved.forEach(tile)
 if(!saved.length)$('saved').innerHTML='<p>Your saved structures will appear here.</p>'
}
$('faces').onchange=e=>choose(+e.target.value)
$('next').onclick=()=>choose((selected+1)%$('faces').length)
$('prev').onclick=()=>choose((selected+$('faces').length-1)%$('faces').length)
$('library').onclick=()=>{$('drawer').classList.toggle('open');library()}
$('explode').onclick=()=>{split=!split;$('explode').classList.toggle('on',split);render()}
$('labels').onclick=()=>{labels=!labels;$('labels').classList.toggle('on',labels);render()}
$('reset').onclick=()=>{zoom=1;focusFace();render()}
$('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()}catch{toast('Full screen unavailable in this browser')}}
function magnify(f){zoom=Math.min(5,Math.max(.36,zoom*f));render()}
$('plus').onclick=()=>magnify(1.2);$('minus').onclick=()=>magnify(1/1.2)
const canvas=$('view'),pointers=new Map()
let origin,moved=false
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.001))}
const distance=()=>{const [a,b]=pointers.values();return a.distanceTo(b)}
const pos=e=>new T.Vector2(e.clientX,e.clientY)
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);origin=pos(e);pointers.set(e.pointerId,origin);moved=pointers.size>1
}
canvas.onpointermove=e=>{
 const last=pointers.get(e.pointerId)
 if(!last)return
 const p=pos(e),before=pointers.size===2?distance():0
 pointers.set(e.pointerId,p)
 if(before){magnify(distance()/before);return}
 if(p.distanceTo(origin)>4)moved=true
 if(moved){rot.premultiply(new T.Quaternion().setFromEuler(new T.Euler((p.y-last.y)*.009,(p.x-last.x)*.009,0))).normalize();render()}
}
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);moved=true}
canvas.onpointerup=e=>{
 pointers.delete(e.pointerId)
 if(moved)return
 const r=canvas.getBoundingClientRect(),c=canvas.getContext('2d')
 c.save();c.resetTransform()
 const face=hit.find(f=>c.isPointInPath(f.path,e.clientX-r.left,e.clientY-r.top))
 c.restore()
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
 if(persist(list)){dirty=false;$('status').textContent='Saved in this browser.';toast('Changes saved')}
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
  if(f.size>1000000)throw Error()
  const m=clean(JSON.parse(await f.text()))
  if(persist([...saved,m])){load(m,saved.length-1);toast('Imported a new copy')}
 }catch{toast('Choose a valid Alleluia structure JSON file.')}
}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
load({shape:'Icosahedron',title:'Icosahedron'})
new ResizeObserver(()=>{render();library()}).observe($('stage'))
