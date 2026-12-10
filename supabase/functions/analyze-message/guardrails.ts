export async function checkGuardrails(phase:'input'|'output', text:string) {
  const endpoint = Deno.env.get('GUARDRAILS_URL')
  const secret = Deno.env.get('GUARDRAILS_SHARED_SECRET')
  if (!endpoint || !secret) throw new Error('Guardrails not configured')
  const timestamp = Math.floor(Date.now()/1000).toString()
  const body = JSON.stringify({phase,text})
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
  const digest = await crypto.subtle.sign('HMAC',key,encoder.encode(`${timestamp}.${body}`))
  const signature = Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
  const response = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','x-guardrails-timestamp':timestamp,'x-guardrails-signature':signature},body,signal:AbortSignal.timeout(20000)})
  if (!response.ok) throw new Error('Guardrails service unavailable')
  const result = await response.json()
  if (result.engine !== 'nemo-guardrails' || result.phase !== phase || typeof result.allowed !== 'boolean') throw new Error('Invalid guardrails response')
  return result
}
