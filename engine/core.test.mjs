import test from 'node:test'
import assert from 'node:assert/strict'
import {validate,local,check,timeline,instructions,methods} from './core.mjs'
test('Unsupported claims cannot be marked as directly reported',()=>{
 const draft=local('We spoke. I was upset.')
 draft.nodes[0].quote='Nobody listened'
 assert.equal(validate(draft,'We spoke. I was upset.').nodes[0].status,'Uncertain')
})
test('Reject malformed endpoints, keep arrows and path composition distinct',()=>{
 const d=local('One. Two. Three.')
 assert.deepEqual(check(d).pairs,[[0,1]])
 assert.equal(d.edges.length,2)
 d.edges[0].from=9
 assert.throws(()=>validate(d,''))
})
test('Parallel arrows may have different meanings',()=>{
 const d=local('A. B.')
 d.edges.push({...d.edges[0],label:'physical transfer'})
 assert.deepEqual(check(d).parallel,[[0,1]])
})
test('Historical changes prompt clarification',()=>{
 const rows=['Minor','Major','Minor','Major','Major'].map(weight=>({weight}))
 assert.match(timeline(rows),/2 minor · 3 major/)
 assert.doesNotMatch(timeline(rows),/contradiction/)
})
test('The selected method is included in the prompt',()=>{
 const text=instructions(methods,'States',false,{account:'example'})
 assert.ok(text.includes(methods.States))
 assert.ok(!text.includes(methods.Investigation))
})
