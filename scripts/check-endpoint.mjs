import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
const endpoint = 'https://kbrmgzxpffzghcmeqevr.supabase.co/functions/v1/analyze-message'
const headers = {'Content-Type':'application/json',apikey:'sb_publishable_67g1-Hx-h4HeiVlKqAXFgg_t8-nS3XL','x-session-token':randomBytes(32).toString('hex'),Origin:'https://hackaton-supabase-2026.vercel.app'}
for(const [payload,expected] of [[{action:'history'},200],[{action:'analyze',platform:'SMS',message:''},400],[{action:'analyze',platform:'SMS',message:'x'.repeat(6001)},400]]) {
 const res = await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)})
 const data = await res.json()
 assert.equal(res.status,expected,JSON.stringify(data))
 if(payload.action==='history') assert.deepEqual(data.items,[])
 console.log(`${payload.action}: ${res.status} OK`)
}
const res = await fetch(endpoint,{method:'POST',headers:{...headers,Origin:'https://untrusted.example'},body:JSON.stringify({action:'history'})})
assert.equal(res.status,403)
console.log('untrusted origin: 403 OK')
