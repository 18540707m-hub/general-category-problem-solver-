import {api} from './server.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const base='https://studio.test'
const send=(stage,origin=base,user='test')=>new Request(base+'/api/model',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':user},body:JSON.stringify({stage,prompt:'example'})})
test('Auth, origin and configuration fail closed',async()=>{
 assert.equal((await api(send('reading',base,''),{})).status,401)
 assert.equal((await api(send('reading','https://other.test'),{})).status,403)
 assert.equal((await api(send('reading'),{})).status,503)
})
test('Server uses separate schemas and never echoes credentials',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'https://api.openai.com/v1/responses')
  const body=JSON.parse(options.body)
  assert.equal(body.store,false)
  const f=body.text.format
  assert.equal(f.strict,true)
  assert.equal(!!f.schema.properties.edges,f.name==='model')
  return Response.json({status:'completed',output:[{content:[{type:'output_text',text:'{"summary":"OK"}'}]}]})
 })
 for(const stage of ['reading','model']){
  const result=await api(send(stage),{OPENAI_API_KEY:'mock-only'})
  assert.deepEqual(await result.json(),{summary:'OK'})
 }
 assert.equal(mock.mock.callCount(),2)
})
