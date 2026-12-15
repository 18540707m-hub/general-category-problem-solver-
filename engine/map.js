import {Vector3,Quaternion,Euler} from './three.module.js'
import {statuses} from './core.mjs'
const $=id=>document.getElementById(id),canvas=$('view'),c=canvas.getContext('2d')
let zoom=1,q=new Quaternion(),flat=false,m,select,chosen,down,targets=[]
const colors=['#7be5c6','#ffce82','#c1afff']
const short=(s,max)=>s.length>max?s.slice(0,max-1)+'…':s
function draw(){
 if(!m)return
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2)
 if(!w||!h)return
 canvas.width=w*d;canvas.height=h*d;c.scale(d,d);targets=[]
 const n=m.nodes.length,span=Math.min(w*.32,(h-160)*.47)*zoom
 const points=m.nodes.map((_,i)=>{
  const a=2*Math.PI*i/n-Math.PI/2
  const v=n===1?new Vector3():new Vector3(Math.cos(a),Math.sin(a),flat?0:.48*Math.sin(i*2.3+.6))
  if(!flat)v.applyQuaternion(q)
  const k=4/(4-v.z)
  return {x:w/2+v.x*span*k,y:(h-45)/2+v.y*span*k,k}
 })
 c.textAlign='center';c.textBaseline='middle'
 const lanes={}
 m.edges.forEach((e,i)=>{
  const a=points[e.from],b=points[e.to],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,key=[e.from,e.to].sort().join()
  const j=lanes[key]||0;lanes[key]=j+1
  const bend=(e.from<e.to?1:-1)*(j%2?-1:1)*(12+30*Math.floor(j/2))
  let x=(a.x+b.x)/2-dy/len*bend,y=(a.y+b.y)/2+dx/len*bend,angle=Math.atan2(dy,dx)
  c.strokeStyle=colors[statuses.indexOf(e.status)];c.fillStyle=c.strokeStyle;c.lineWidth=chosen==='e'+i?3:1.6
  c.beginPath();c.moveTo(a.x,a.y)
  if(a===b){const s=60+15*j;c.bezierCurveTo(a.x-s,a.y-s,a.x+s,a.y-s,a.x,a.y);x=a.x;y=a.y-s*.75}
  else c.quadraticCurveTo(2*x-(a.x+b.x)/2,2*y-(a.y+b.y)/2,b.x,b.y)
  c.setLineDash(e.status==='Uncertain'?[5,5]:[]);c.stroke();c.setLineDash([])
  c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(7,0);c.lineTo(-5,-5);c.lineTo(-5,5);c.fill();c.restore()
  if(n<=7||chosen==='e'+i){
   c.font='12px system-ui';c.lineWidth=4;c.strokeStyle='#10202c';const s=short(e.label,w<500?14:22)
   x=Math.max(52,Math.min(w-52,x))
   c.strokeText(s,x,y-15);c.fillText(s,x,y-15)
  }
  targets.push({x,y:y-6,key:'e'+i})
 })
 points.forEach(({x,y,k},i)=>{
  const node=m.nodes[i],col=colors[statuses.indexOf(node.status)],r=14*k
  c.fillStyle=col;c.shadowColor=col;c.shadowBlur=16;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.shadowBlur=0
  if(chosen==='n'+i){c.strokeStyle='white';c.lineWidth=1.4;c.beginPath();c.arc(x,y,r+5,0,Math.PI*2);c.stroke()}
  c.fillStyle='#0e2029';c.font='bold 13px system-ui';c.fillText(String.fromCharCode(65+i),x,y)
  const lx=Math.max(55,Math.min(w-55,x)),ly=y+(y<h*.42?-1:1)*(r+16)
  c.font='bold 13px system-ui';c.strokeStyle='#10202c';c.lineWidth=5;c.fillStyle='white'
  const s=short(node.label,w<500?15:24)
  c.strokeText(s,lx,ly,Math.min(180,w*.31));c.fillText(s,lx,ly,Math.min(180,w*.31))
  targets.push({x,y,key:'n'+i},{x:lx,y:ly,key:'n'+i})
 })
}
export function plot(model,focus,callback){
 m=model;select=callback;chosen=focus
 $('stats').textContent=m.nodes.length+' objects · '+m.edges.length+' arrows'
 draw()
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);down={x:e.clientX,y:e.clientY,dist:0}}
canvas.onpointermove=e=>{
 if(!down)return
 const dx=e.clientX-down.x,dy=e.clientY-down.y
 down.dist+=Math.hypot(dx,dy);down.x=e.clientX;down.y=e.clientY
 if(!flat){q.premultiply(new Quaternion().setFromEuler(new Euler(-dy*.009,dx*.009,0))).normalize();draw()}
}
canvas.onpointerup=e=>{
 if(down&&down.dist<7){
  let distance=29,hit
  for(const p of targets){const d=Math.hypot(e.offsetX-p.x,e.offsetY-p.y);if(d<distance){distance=d;hit=p.key}}
  if(hit)select(hit)
 }
 down=null
}
canvas.onpointercancel=()=>down=null
$('reset').onclick=()=>{zoom=1;q.identity();draw()}
$('flat').onclick=()=>{flat=!flat;$('flat').textContent=flat?'3D':'2D';draw()}
$('more').onclick=()=>{zoom=Math.min(2.5,zoom*1.15);draw()}
$('less').onclick=()=>{zoom=Math.max(.5,zoom/1.15);draw()}
$('full').onclick=()=>{$('full').textContent=$('stage').classList.toggle('big')?'Close':'Expand'}
new ResizeObserver(draw).observe(canvas)

// Two interlaced orbits and a rotating tetrahedron share a projection.
export function emblem(){
 const el=$('orbit'),c=el.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const vertices=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(p=>new Vector3(...p).normalize())
 let frame
 function draw(t=0){
  cancelAnimationFrame(frame)
  if(!el.clientWidth||document.hidden)return
  const w=el.clientWidth,h=el.clientHeight,d=Math.min(devicePixelRatio,2),r=h*.33
  el.width=w*d;el.height=h*d;c.scale(d,d);c.translate(w/2,h/2)
  const q=new Quaternion().setFromEuler(new Euler(.34+t*.00009,.52+t*.00022,.15))
  const p=v=>[v.x*r*4/(4-v.z),v.y*r*4/(4-v.z)]
  const pts=vertices.map(v=>p(v.clone().applyQuaternion(q)))
  for(let i=0;i<3;i++){
   c.save();c.rotate(-.52+i*.55);c.strokeStyle=['#6ebfa8a6','#81b4ff70','#71e9ca60'][i]
   c.lineWidth=1;c.beginPath();c.ellipse(0,0,r*1.63,r*.51,0,0,Math.PI*2);c.stroke()
   const a=i*2.5+t*.0004
   c.fillStyle=i===1?'#ffc579':'#adffe9';c.beginPath();c.arc(Math.cos(a)*r*1.63,Math.sin(a)*r*.51,3,0,7);c.fill();c.restore()
  }
  for(let i=0;i<4;i++){
   c.beginPath();pts.filter((_,j)=>i!==j).forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
   c.fillStyle=i%2?'#45dbbd20':'#5090e833';c.fill();c.strokeStyle='#96ffdf98';c.stroke()
  }
  c.shadowBlur=18;c.shadowColor='#7be5c6';c.fillStyle='#baffec'
  for(const [x,y] of pts){c.beginPath();c.arc(x,y,4,0,7);c.fill()}
  if(!reduce)frame=requestAnimationFrame(draw)
 }
 new ResizeObserver(()=>draw()).observe(el)
 document.addEventListener('visibilitychange',()=>draw());draw()
}
