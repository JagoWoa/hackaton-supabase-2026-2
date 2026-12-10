<script setup>
import { ref, onMounted, computed } from 'vue'
import { ShieldCheck, ArrowUpRight, ScanLine, LoaderCircle, AlertTriangle, Check, History, ChevronRight } from 'lucide-vue-next'
import { request, configured } from './api.js'
const message = ref(''), platform = ref('WhatsApp'), busy = ref(false), error = ref(''), result = ref(null), history = ref([]), historyError = ref(''), connected = ref(false)
const labels = { low:'Bajo', medium:'Medio', high:'Alto', critical:'Crítico' }
const typeLabels = { phishing:'Phishing', impersonation:'Suplantación', financial_fraud:'Fraude financiero', marketplace_scam:'Estafa de Marketplace', fake_prize:'Premio falso', romance_scam:'Estafa romántica', job_scam:'Oferta laboral falsa', investment_scam:'Estafa de inversión', malware:'Malware', other:'Otro', unknown:'Sin determinar' }
const examples = [
  { name:'Phishing bancario', platform:'SMS', text:'BANCO: Su cuenta será suspendida en 30 minutos. Confirme su contraseña y código de seguridad en https://banco-verificacion.example para evitar el bloqueo.' },
  { name:'Marketplace', platform:'Facebook Marketplace', text:'Ya pagué por tu computadora. Para liberar el dinero necesitas transferir $25 de seguro al transportista. No uses el chat de la plataforma, escríbeme a este número.' },
  { name:'Mensaje cotidiano', platform:'WhatsApp', text:'Hola Ana, la reunión de mañana será a las 10 en la oficina de siempre. Si no puedes venir, avísame. No necesitas traer nada.' },
  { name:'Oferta laboral', platform:'Correo electrónico', text:'Has sido seleccionado para trabajar desde casa por $300 diarios sin experiencia. Para activar tu contrato deposita $40 por capacitación hoy. Envíanos además una foto de tu documento y tu cuenta bancaria.' }
]
const status = computed(() => connected.value ? 'Sistema conectado' : configured ? 'Comprobando conexión' : 'Conexión pendiente')
async function loadHistory() {
  try { const data = await request('history'); history.value = data.items; connected.value = true; historyError.value = '' }
  catch { connected.value = false; historyError.value = 'No se pudo cargar tu historial. Puedes reintentar.' }
}
function sample(e) { message.value = e.text; platform.value = e.platform; error.value = '' }
async function analyze() {
  error.value = ''; result.value = null
  if (!message.value.trim()) { error.value = 'Pega un mensaje para analizar.'; return }
  if (message.value.length > 6000) { error.value = 'El mensaje debe tener como máximo 6.000 caracteres.'; return }
  busy.value = true
  try { const data = await request('analyze', { message:message.value.trim(), platform:platform.value }); result.value = data.analysis; connected.value = true; await loadHistory() }
  catch (e) { error.value = e.name === 'TimeoutError' ? 'El análisis tardó demasiado. Intenta nuevamente.' : e.name === 'TypeError' ? 'No se pudo conectar. Revisa tu conexión e intenta nuevamente.' : e.message }
  finally { busy.value = false }
}
onMounted(() => { if (configured) loadHistory() })
</script>

<template>
  <div class="shell">
    <header><a href="#" class="brand" aria-label="ScamLab, inicio"><ShieldCheck :size="28"/><span>ScamLab<span class="brand-dot">.</span></span></a><span class="header-note">AI Scam Detection</span><span class="status"><i :class="{online:connected}"/>{{ status }}</span></header>
    <main>
      <section class="hero"><div class="hero-copy"><p class="intro"><ScanLine :size="16"/> Un segundo de duda puede protegerte.</p><h1>Think twice.<br>Verify first.</h1><p class="subtitle">Analiza mensajes sospechosos y descubre señales de posibles estafas digitales con inteligencia artificial.</p></div><div class="hero-mark" aria-hidden="true"><ShieldCheck :size="110" :stroke-width=".8"/><span>Detén la prisa.<br>Revisa las señales.</span></div></section>
      <div class="workspace">
        <section class="composer" aria-labelledby="message-heading"><div class="section-heading"><h2 id="message-heading">Pon el mensaje bajo la lupa</h2><span>01 / Análisis</span></div>
          <form @submit.prevent="analyze"><label for="platform">¿Dónde lo recibiste?</label><select id="platform" v-model="platform" :disabled="busy"><option v-for="p in ['WhatsApp','SMS','Correo electrónico','Facebook Marketplace','Instagram','Otro']" :key="p">{{p}}</option></select><label for="message">Mensaje a analizar</label><div class="textarea-wrap"><textarea id="message" v-model="message" :disabled="busy" maxlength="6000" placeholder="Pega aquí el mensaje que te hizo dudar…"/><span class="counter">{{ message.length.toLocaleString('es') }} / 6.000</span></div>
          <p class="privacy">Evita incluir contraseñas, códigos o datos personales. El mensaje se envía a OpenAI y se guarda en Supabase para tu historial.</p>
          <p v-if="error" class="error" role="alert"><AlertTriangle :size="17"/>{{error}}</p><button class="primary" :disabled="busy || !configured" type="submit"><LoaderCircle v-if="busy" class="spin" :size="18"/><ScanLine v-else :size="18"/>{{busy ? 'Examinando el mensaje…' : 'Analizar mensaje'}}<ArrowUpRight v-if="!busy" :size="18"/></button>
          <p v-if="!configured" class="error">Falta configurar la conexión a Supabase.</p><p v-if="busy" class="processing" role="status">Identificando contexto, señales y recomendaciones. Puede tardar unos segundos.</p></form>
          <div class="examples"><span>Prueba con un ejemplo</span><div><button v-for="e in examples" :key="e.name" :disabled="busy" @click="sample(e)">{{e.name}}<ChevronRight :size="13"/></button></div><small>Los ejemplos se analizan realmente al pulsar el botón.</small></div>
        </section>
        <section class="result-panel" aria-live="polite" aria-busy="busy">
          <template v-if="result"><div class="section-heading"><h2>Evaluación del mensaje</h2><span>02 / Resultado</span></div><div class="score-block" :class="result.risk_level"><div><span class="risk-tag">Riesgo {{ labels[result.risk_level].toLowerCase() }}</span><div class="score">{{result.risk_score}}<small>/ 100</small></div></div><span class="type-tag">{{typeLabels[result.scam_type]}}</span></div><div class="meter" :class="result.risk_level" role="meter" aria-label="Indicador de riesgo" :aria-valuenow="result.risk_score" aria-valuemin="0" aria-valuemax="100"><div :style="{width:result.risk_score+'%'}"/></div><p class="summary">{{result.summary}}</p><p class="disclaimer">Indicador orientativo de riesgo, no probabilidad de fraude. Confianza del análisis: {{labels[result.confidence].toLowerCase()}}.</p><h3>Señales y evidencias <span>{{result.signals.length}}</span></h3><div v-if="!result.signals.length" class="no-signals"><Check :size="18"/>No se identificaron señales suficientes. Verifica el contexto por un canal oficial.</div><article v-for="(signal,i) in result.signals" :key="i" class="signal"><div><AlertTriangle :size="16"/><strong>{{signal.name}}</strong><span :class="signal.severity">{{labels[signal.severity]}}</span></div><blockquote>{{signal.evidence}}</blockquote></article><details open><summary>Por qué llegamos a esta evaluación</summary><p>{{result.explanation}}</p></details><h3>Qué puedes hacer</h3><ul class="recommendations"><li v-for="r in result.recommendations" :key="r"><Check :size="16"/><span>{{r}}</span></li></ul></template>
          <div v-else class="empty"><div class="scan-emblem" :class="{working:busy}"><ScanLine :size="48" :stroke-width="1"/></div><h2>{{busy ? 'Leemos entre líneas.' : 'Antes de responder, verifica.'}}</h2><p>{{busy ? 'La IA está evaluando el mensaje completo y su contexto.' : 'Pega un mensaje para conocer su nivel de riesgo, las evidencias y cómo actuar.'}}</p><div class="empty-features"><span><Check :size="15"/>Análisis contextual</span><span><Check :size="15"/>Evidencias explicables</span><span><Check :size="15"/>Recomendaciones concretas</span></div></div>
        </section>
      </div>
      <section class="history"><div class="section-heading"><h2><History :size="18"/>Tus últimos análisis</h2><button @click="loadHistory" :disabled="!configured || busy">Actualizar</button></div><p class="muted">Historial de este navegador. No se publica ni se comparte con otros visitantes.</p><p v-if="historyError" class="error" role="status">{{historyError}}</p><p v-else-if="!history.length" class="history-empty">Tu primer análisis aparecerá aquí.</p><button v-for="item in history" :key="item.id" class="history-row" @click="result=item.analysis; message=item.message; platform=item.platform"><span class="history-score" :class="item.risk_level">{{item.risk_score}}</span><span class="history-content"><strong>{{item.analysis.summary}}</strong><small>{{item.platform}} · {{new Date(item.created_at).toLocaleString('es')}}</small></span><span>{{labels[item.risk_level]}}</span><ChevronRight :size="18"/></button></section>
    </main><footer><span>ScamLab. Una pausa antes del clic.</span><span>Construido en Manta · Supabase Hackathon 2026</span></footer>
  </div>
</template>
