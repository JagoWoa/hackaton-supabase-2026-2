import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateAnalysis, riskLevel } from '../src/analysis.js'
const analysis = {risk_score:80,risk_level:'critical',scam_type:'phishing',summary:'Solicitud de credenciales con amenaza.',signals:[{name:'Contraseña solicitada',evidence:'confirme su contraseña',severity:'high'}],explanation:'Solicita credenciales bajo presión.',recommendations:['Contacta al banco desde su aplicación oficial.'],confidence:'high'}
test('validates complete analysis and score boundaries',()=>{ assert.equal(validateAnalysis(analysis),analysis); assert.deepEqual([0,24,25,49,50,74,75,100].map(riskLevel),['low','low','medium','medium','high','high','critical','critical']) })
test('rejects invalid model output',()=>{ for(const patch of [{risk_score:101},{risk_score:-1},{risk_score:2.5},{risk_level:'low'},{scam_type:'safe'},{confidence:'certain'},{signals:null},{signals:[{name:'x',evidence:'y',severity:'critical'}]},{recommendations:[]},{summary:''}]) assert.throws(()=>validateAnalysis({...analysis,...patch})) })
test('rejects missing response',()=>{assert.throws(()=>validateAnalysis(null));assert.throws(()=>validateAnalysis({}))})
