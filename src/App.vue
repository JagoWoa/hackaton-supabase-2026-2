<script setup>
import { ref, onMounted, computed, nextTick } from 'vue'
import { ShieldCheck, ArrowUpRight, ScanLine, LoaderCircle, AlertTriangle, Check, History, ChevronRight, LockKeyhole, Fingerprint, TextSearch, CircleHelp, Mail, MessageSquare, ShoppingBag, BriefcaseBusiness, FlaskConical, RotateCcw } from 'lucide-vue-next'
import { request, configured } from './api.js'

const message=ref(''), platform=ref('WhatsApp'), busy=ref(false), error=ref(''), result=ref(null)
const history=ref([]), historyError=ref(''), connected=ref(false), resultRegion=ref(null)
const labels={low:'Bajo',medium:'Medio',high:'Alto',critical:'Crítico'}
const confidenceLabels={low:'baja',medium:'media',high:'alta'}
const typeLabels={phishing:'Phishing',impersonation:'Suplantación',financial_fraud:'Fraude financiero',marketplace_scam:'Estafa de Marketplace',fake_prize:'Premio falso',romance_scam:'Estafa romántica',job_scam:'Oferta laboral falsa',investment_scam:'Estafa de inversión',malware:'Malware',other:'Otro',unknown:'Sin determinar'}
const examples=[
 {name:'Phishing bancario',platform:'SMS',icon:Mail,description:'Un bloqueo urgente',text:'BANCO: Su cuenta será suspendida en 30 minutos. Confirme su contraseña y código de seguridad en https://banco-verificacion.example para evitar el bloqueo.'},
 {name:'Marketplace',platform:'Facebook Marketplace',icon:ShoppingBag,description:'Un pago inesperado',text:'Ya pagué por tu computadora. Para liberar el dinero necesitas transferir $25 de seguro al transportista. No uses el chat de la plataforma, escríbeme a este número.'},
 {name:'Mensaje cotidiano',platform:'WhatsApp',icon:MessageSquare,description:'Una conversación normal',text:'Hola Ana, la reunión de mañana será a las 10 en la oficina de siempre. Si no puedes venir, avísame. No necesitas traer nada.'},
 {name:'Oferta laboral',platform:'Correo electrónico',icon:BriefcaseBusiness,description:'Una promesa extraordinaria',text:'Has sido seleccionado para trabajar desde casa por $300 diarios sin experiencia. Para activar tu contrato deposita $40 por capacitación hoy. Envíanos además una foto de tu documento y tu cuenta bancaria.'}
]
const status=computed(()=>connected.value?'Sistema conectado':configured?'Comprobando conexión':'Conexión pendiente')
async function loadHistory(){
 try{const data=await request('history');history.value=data.items;connected.value=true;historyError.value=''}
 catch{connected.value=false;historyError.value='No se pudo cargar tu historial. Intenta actualizarlo.'}
}
function sample(e){message.value=e.text;platform.value=e.platform;error.value=''}
function reset(){message.value='';error.value='';result.value=null}
async function showResult(item){result.value=item.analysis;message.value=item.message;platform.value=item.platform;error.value='';await nextTick();resultRegion.value?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
async function analyze(){
 error.value='';result.value=null
 if(!message.value.trim()){error.value='Pega un mensaje para analizar.';return}
 if(message.value.length>6000){error.value='El mensaje debe tener como máximo 6.000 caracteres.';return}
 busy.value=true
 try{const data=await request('analyze',{message:message.value.trim(),platform:platform.value});result.value=data.analysis;connected.value=true;await loadHistory();await nextTick();if(innerWidth<641)resultRegion.value?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
 catch(e){error.value=e.name==='TimeoutError'?'El análisis tardó demasiado. Intenta nuevamente.':e.name==='TypeError'?'No se pudo conectar. Revisa tu conexión e intenta nuevamente.':e.message}
 finally{busy.value=false}
}
onMounted(()=>{if(configured)loadHistory()})
</script>

<template>
 <div class="shell">
  <header>
   <a href="#" class="brand" aria-label="ScamLab, inicio"><span class="brand-icon"><ShieldCheck :size="24" :stroke-width="1.6"/></span>ScamLab.</a>
   <span class="header-note">AI Scam Detection</span>
   <div class="header-right"><a href="#history" class="header-link">Mis análisis</a><span class="status"><i :class="{online:connected}"/>{{status}}</span></div>
  </header>
  <main>
   <section class="hero">
    <div class="hero-copy"><h1>Think twice. Verify first.</h1><p>¿Ese mensaje te hizo dudar? Analiza su contexto, identifica señales de estafa y descubre qué hacer antes de responder.</p></div>
    <div class="hero-note"><ShieldCheck :size="24" :stroke-width="1.4"/><span>Una pausa puede proteger<br>lo que más te importa.</span></div>
   </section>
   <div class="workspace">
    <section class="composer" aria-labelledby="message-heading">
     <div class="section-heading"><h2 id="message-heading"><ScanLine :size="20"/>Analiza un mensaje</h2><button type="button" class="subtle-button" :disabled="busy||!message" @click="reset" aria-label="Limpiar mensaje"><RotateCcw :size="15"/></button></div>
     <form @submit.prevent="analyze">
      <label for="platform">¿Dónde lo recibiste?</label>
      <select id="platform" v-model="platform" :disabled="busy"><option v-for="p in ['WhatsApp','SMS','Correo electrónico','Facebook Marketplace','Instagram','Otro']" :key="p">{{p}}</option></select>
      <div class="field-heading"><label for="message">Mensaje sospechoso</label><span class="field-hint">Solo texto. Sin abrir enlaces.</span></div>
      <div class="textarea-wrap"><textarea id="message" v-model="message" :disabled="busy" maxlength="6000" placeholder="Pega aquí el mensaje que te hizo dudar…" aria-describedby="privacy-note"/><span class="counter">{{message.length.toLocaleString('es')}} / 6.000</span></div>
      <p class="privacy" id="privacy-note"><LockKeyhole :size="13"/><span>Omite contraseñas, códigos y datos personales. El texto se procesa con OpenAI y se guarda en tu historial privado de Supabase.</span></p>
      <p v-if="error" class="error" role="alert"><AlertTriangle :size="17"/>{{error}}</p>
      <button class="primary" :disabled="busy||!configured" type="submit"><LoaderCircle v-if="busy" class="spin" :size="18"/><ScanLine v-else :size="18"/>{{busy?'Examinando el mensaje…':'Analizar mensaje'}}<ArrowUpRight v-if="!busy" :size="18"/></button>
      <p v-if="busy" class="processing" role="status">Verificando el contenido y evaluando señales. Puede tardar unos segundos.</p>
     </form>
     <div class="examples"><div class="examples-heading"><FlaskConical :size="15"/>Explora con un ejemplo</div><div class="example-grid"><button v-for="e in examples" :key="e.name" class="example-button" :disabled="busy" @click="sample(e)"><component :is="e.icon" :size="17"/><span><strong>{{e.name}}</strong><small>{{e.description}}</small></span><ChevronRight :size="13"/></button></div><small>Cada ejemplo se analiza realmente al pulsar «Analizar mensaje».</small></div>
    </section>

    <section ref="resultRegion" class="result-panel" aria-live="polite" :aria-busy="busy" style="scroll-margin-top:20px">
     <div class="result-head"><h2><TextSearch :size="18"/>{{result?'Evaluación del mensaje':'Tu evaluación'}}</h2><span v-if="result?.guardrails" title="NeMo Guardrails verificó la entrada y la salida. Las evidencias se contrastaron con el texto."><ShieldCheck :size="13"/>Resultado verificado</span><span v-else-if="result"><Check :size="13"/>Análisis completado</span><span v-else>Contexto antes de actuar</span></div>
     <div v-if="result" class="result-body">
      <div class="score-block" :class="result.risk_level">
       <div class="score-gauge" :style="{'--score':result.risk_score}" aria-hidden="true"><div class="score-value"><strong>{{result.risk_score}}</strong><small>de 100</small></div></div>
       <div><div class="risk-tag">Riesgo {{labels[result.risk_level].toLowerCase()}}</div><span class="type-tag">{{typeLabels[result.scam_type]}}</span><span class="confidence"><CircleHelp :size="12"/>Confianza {{confidenceLabels[result.confidence]}}</span></div>
      </div>
      <div class="meter" :class="result.risk_level" role="meter" aria-label="Indicador de riesgo" :aria-valuenow="result.risk_score" aria-valuemin="0" aria-valuemax="100"><div :style="{width:result.risk_score+'%'}"/></div><div class="meter-labels"><span>0 · Menor riesgo</span><span>Mayor riesgo · 100</span></div>
      <p class="summary">{{result.summary}}</p><p class="disclaimer">Evaluación orientativa basada en el texto. La puntuación no es una probabilidad de fraude ni verifica la identidad del remitente.</p>
      <h3>Señales y evidencias <span>{{result.signals.length}}</span></h3>
      <div v-if="!result.signals.length" class="no-signals"><ShieldCheck :size="18"/>No hay señales suficientes en el texto. Confirma el contexto con el remitente por un canal conocido.</div>
      <article v-for="(signal,i) in result.signals" :key="i" class="signal"><div><AlertTriangle :size="15"/><strong>{{signal.name}}</strong><span :class="signal.severity">{{labels[signal.severity]}}</span></div><blockquote>{{signal.evidence}}</blockquote></article>
      <details><summary>Cómo se interpretó el mensaje</summary><p>{{result.explanation}}</p></details>
      <h3>Qué hacer ahora</h3><ul class="recommendations"><li v-for="r in result.recommendations" :key="r"><Check :size="16"/><span>{{r}}</span></li></ul>
     </div>
     <div v-else class="empty">
      <div class="scan-emblem" :class="{working:busy}"><ScanLine :size="52" :stroke-width="1"/></div>
      <h3>{{busy?'Leemos entre líneas.':'Una segunda mirada.'}}</h3><p>{{busy?'La IA está evaluando el mensaje completo y su contexto.':'Tu mensaje puede contar más de lo que parece. Descubre las señales antes de dar el siguiente paso.'}}</p>
      <div class="empty-features"><div class="empty-feature"><Fingerprint :size="20" :stroke-width="1.4"/><span><strong>Entiende el contexto</strong><small>La intención importa tanto como las palabras.</small></span></div><div class="empty-feature"><TextSearch :size="20" :stroke-width="1.4"/><span><strong>Reconoce las señales</strong><small>Evidencias claras, tomadas del mensaje.</small></span></div><div class="empty-feature"><ShieldCheck :size="20" :stroke-width="1.4"/><span><strong>Decide con más información</strong><small>Recomendaciones para tu siguiente paso.</small></span></div></div>
      <p class="empty-disclaimer">No visitamos los enlaces del mensaje.<br>Un análisis es una guía, no una garantía.</p>
     </div>
    </section>
   </div>
   <section id="history" class="history"><div class="section-heading"><h2><History :size="18"/>Tus últimos análisis</h2><button @click="loadHistory" :disabled="!configured||busy">Actualizar</button></div><p class="muted">Solo los análisis de este navegador. Vuelve a abrir uno para revisar sus evidencias.</p><p v-if="historyError" class="error" role="status">{{historyError}}</p><div v-else-if="!history.length" class="history-empty"><History :size="27" :stroke-width="1"/><div><strong>Cada mensaje, un poco más de claridad.</strong><p>Tu primer análisis aparecerá aquí.</p></div></div><button v-for="item in history" :key="item.id" class="history-row" :disabled="busy" @click="showResult(item)"><span class="history-score" :class="item.risk_level">{{item.risk_score}}</span><span class="history-content"><strong>{{item.analysis.summary}}</strong><small>{{item.platform}} · {{new Date(item.created_at).toLocaleString('es')}}</small></span><span class="history-level" :class="item.risk_level">{{labels[item.risk_level]}}</span><ChevronRight :size="16"/></button></section>
   <div class="trust-strip"><span><LockKeyhole :size="13"/>Historial privado</span><span><ShieldCheck :size="13"/>Mensajes tratados como evidencia</span><span>Vue · OpenAI · Supabase</span></div>
  </main><footer><span>ScamLab. Una pausa antes del clic.</span><span>Construido en Manta · Supabase Hackathon 2026</span></footer>
 </div>
</template>
