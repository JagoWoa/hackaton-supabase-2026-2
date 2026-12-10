import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateAnalysis, normalizeModelAnalysis, groundEvidence, riskLevel } from '../src/analysis.js'
const analysis = {risk_score:80,risk_level:'critical',scam_type:'phishing',summary:'Solicitud de credenciales con amenaza.',signals:[{name:'Contraseña solicitada',evidence:'confirme su contraseña',severity:'high'}],explanation:'Solicita credenciales bajo presión.',recommendations:['Contacta al banco desde su aplicación oficial.'],confidence:'high'}
test('validates complete analysis and score boundaries',()=>{ assert.equal(validateAnalysis(analysis),analysis); assert.deepEqual([0,24,25,49,50,74,75,100].map(riskLevel),['low','low','medium','medium','high','high','critical','critical']) })
test('rejects invalid model output',()=>{ for(const patch of [{risk_score:101},{risk_score:-1},{risk_score:2.5},{risk_level:'low'},{scam_type:'safe'},{confidence:'certain'},{signals:null},{signals:[{name:'x',evidence:'y',severity:'critical'}]},{recommendations:[]},{summary:''}]) assert.throws(()=>validateAnalysis({...analysis,...patch})) })
test('rejects missing response',()=>{assert.throws(()=>validateAnalysis(null));assert.throws(()=>validateAnalysis({}))})
test('discards invented evidence and preserves actual quotes',()=>{
 const result=groundEvidence({...analysis,signals:[...analysis.signals,{name:'Invented',evidence:'My invented phrase',severity:'medium'}]},'BANCO: confirme su contraseña ahora.')
 assert.equal(result.signals.length,1)
 assert.equal(result.signals[0].evidence,'confirme su contraseña')
 assert.throws(()=>groundEvidence(analysis,'Hola Ana'))
 assert.equal(groundEvidence({...analysis,risk_score:5,risk_level:'low',signals:[]},'Hola Ana').signals.length,0)
})
test('normalizes model labels using application thresholds without accepting invalid scores',()=>{
 assert.equal(normalizeModelAnalysis({...analysis,risk_level:'high'}).risk_level,'critical')
 assert.throws(()=>normalizeModelAnalysis({...analysis,risk_score:101}))
 assert.throws(()=>normalizeModelAnalysis({...analysis,risk_level:'safe'}))
})
test('accepts quotation wrappers only when the enclosed evidence occurs in the original message',()=>{
 const result=groundEvidence({...analysis,signals:[{name:'Solicitud',evidence:'“confirme su contraseña”',severity:'high'}]},'BANCO: confirme su contraseña ahora.')
 assert.equal(result.signals[0].evidence,'confirme su contraseña')
})
