import { validateAnalysis } from './analysis.js'
// Public project identifiers; environment variables allow overriding the deployment.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://kbrmgzxpffzghcmeqevr.supabase.co'
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_67g1-Hx-h4HeiVlKqAXFgg_t8-nS3XL'
export const configured = Boolean(url && key)
let token
export function sessionToken() {
  if (token) return token
  token = localStorage.getItem('scamlab-session')
  if (!/^[a-f0-9]{64}$/.test(token || '')) {
    token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,'0')).join('')
    localStorage.setItem('scamlab-session', token)
  }
  return token
}
export async function request(action, data = {}) {
  if (!configured) throw new Error('Falta conectar el entorno de Supabase.')
  const response = await fetch(`${url}/functions/v1/analyze-message`, { method: 'POST', headers: { 'Content-Type':'application/json', apikey:key, 'x-session-token':sessionToken() }, body:JSON.stringify({action,...data}), signal:AbortSignal.timeout(60000) })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || 'No pudimos completar la solicitud. Intenta nuevamente.')
  if (action === 'analyze') validateAnalysis(body.analysis)
  if (action === 'history') { if (!Array.isArray(body.items)) throw new Error('Historial inválido'); body.items.forEach(item => validateAnalysis(item.analysis)) }
  return body
}
