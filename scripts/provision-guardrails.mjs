import { randomBytes } from 'node:crypto'
import { writeFileSync, existsSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
// Operational secret provisioning. Values are never printed or committed.
const file='.env.guardrails'
const secret=existsSync(file) ? readFileSync(file,'utf8').trim().split('=')[1] : randomBytes(32).toString('hex')
if(!existsSync(file)) writeFileSync(file,`GUARDRAILS_SHARED_SECRET=${secret}\n`,{mode:0o600})
execFileSync('..\\supabase.exe',['secrets','set','--env-file',file,'--yes'],{stdio:['ignore','pipe','pipe']})
for(const environment of ['production','preview']) {
 execFileSync('cmd.exe',['/d','/c','npx.cmd vercel@latest env add GUARDRAILS_SHARED_SECRET --project hackaton-supabase-2026 --scope proyectos-sarabia --environment '+environment+' --sensitive --force --yes'],{input:secret,stdio:['pipe','pipe','pipe']})
 console.log(`Guardrails shared secret configured: ${environment}`)
}
