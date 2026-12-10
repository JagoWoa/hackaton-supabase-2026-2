# ScamLab — Hackaton supabase 2026

Analizador de mensajes sospechosos, construido con Vue 3, Vite, Tailwind, Supabase Database y Edge Functions, y OpenAI. No genera resultados simulados.

## Desarrollo

1. Instalar dependencias: `npm install`.
2. Copiar `.env.example` a `.env.local` y configurar la URL y clave publicable de Supabase.
3. Ejecutar `npm run dev`. Compilar con `npm run build` y verificar las validaciones con `npm test`.

## Entorno

La aplicación incluye la URL y la clave publicable del proyecto de la hackatón. Ambas son identificadores públicos; la protección está en las políticas y la Edge Function. Para utilizar otro proyecto, configurar `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en Vue/Vercel. Nunca guardar claves de OpenAI o claves administrativas con prefijo `VITE_`.

En Supabase Edge Functions configurar estos secretos:

- `OPENAI_API_KEY`: clave del proyecto de OpenAI.
- `OPENAI_MODEL`: modelo compatible con Structured Outputs; por defecto `gpt-4.1-mini`.
- `ALLOWED_ORIGINS`: orígenes permitidos separados por comas, por ejemplo `https://hackaton-supabase-2026.vercel.app,http://localhost:5173`.

Supabase proporciona `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` al servidor. Nunca enviarlos al frontend.

## Despliegue del backend

Autenticar con `supabase login` y enlazar con `supabase link kbrmgzxpffzghcmeqevr`. La migración `20261210162829` ya se aplicó en el proyecto de la hackatón. Para un proyecto nuevo, aplicar las migraciones con el comando de despliegue de migraciones de la versión instalada de la CLI. Desplegar la función con `supabase functions deploy analyze-message --no-verify-jwt --use-api --yes` (CLI v3). Guardar la clave de OpenAI en Dashboard → Edge Functions → Secrets, o mediante `supabase secrets set --env-file` con un archivo excluido de Git. Después ejecutar `node scripts/check-endpoint.mjs` para validar el endpoint de la hackatón sin consumir OpenAI.

## Privacidad y límites

Los mensajes se envían a OpenAI y se guardan en Supabase. El historial requiere una credencial aleatoria de 256 bits, persistida en este navegador. La base guarda únicamente su hash. Borrar los datos del navegador pierde el acceso a ese historial. Las tablas no permiten lecturas o escrituras públicas directas. El endpoint debe desplegarse como función pública sin verificación JWT, porque el MVP no utiliza autenticación; la función valida el token del historial y limita los análisis mediante una cuota persistente por dirección de red. CORS restringe los orígenes del navegador, pero no sustituye al control de cuota.

## Demostración

La interfaz incluye cuatro mensajes de ejemplo: phishing bancario, Marketplace, mensaje cotidiano y falsa oferta laboral. Cada ejemplo necesita pulsar «Analizar mensaje» y consume una llamada real. Los dominios `.example` de estos mensajes son material de prueba, no enlaces que deba abrir la aplicación.

El resultado es orientativo. Un score de 0–24 corresponde a riesgo bajo, 25–49 medio, 50–74 alto y 75–100 crítico. No representa una probabilidad de fraude.

## NVIDIA NeMo Guardrails

La función Python `api/guardrails.py` ejecuta **nemoguardrails 0.25.0**, mediante `Guardrails(..., require_iorails=True)` y `check()`. Supabase consulta este servicio antes de llamar a OpenAI y antes de guardar el resultado. Las llamadas usan HMAC-SHA256 con un timestamp de hasta 90 segundos. El secreto compartido nunca llega al navegador. Si el servicio falla, el análisis falla de forma explícita; no se omiten los controles silenciosamente.

La política está en `security/nemo.py`: los rails regex bloquean formatos de claves, claves privadas, marcadores de roles e instrucciones explícitas para ignorar instrucciones del modelo. El control de salida bloquea formatos de credenciales y etiquetas ejecutables. Esto no es un detector universal de prompt injection: las reglas tienen cobertura limitada y pueden tener falsos positivos. No usamos la moderación general para bloquear amenazas, pagos o phishing, porque son precisamente la evidencia que ScamLab analiza. No se descargan modelos ni se utiliza GPU. Los módulos de embeddings no utilizados se excluyen del paquete de Vercel para respetar su límite de tamaño.

Además de NeMo, `groundEvidence()` comprueba que cada evidencia sea un fragmento del mensaje. Descarta señales inventadas y rechaza puntuaciones altas sin ninguna evidencia verificable. El frontend solo muestra la marca de verificación cuando el análisis guardado contiene metadatos de los controles ejecutados; el historial anterior sigue disponible sin esa marca.

Configurar `GUARDRAILS_SHARED_SECRET` con el mismo valor secreto en Vercel (Production/Preview) y Supabase. Configurar en Supabase `GUARDRAILS_URL=https://hackaton-supabase-2026.vercel.app/api/guardrails`. `node scripts/provision-guardrails.mjs` configura el secreto con las CLIs autenticadas y deja una copia local en `.env.guardrails`, excluida de Git y de Vercel. No publicar ese archivo. La clave de OpenAI continúa únicamente en Supabase.

Pruebas: instalar `requirements.txt` en un entorno Python 3.12 aislado y ejecutar `python -m unittest discover -s tests -p test_nemo.py -v`. `npm test` verifica formato, coherencia del score y evidencias. `scripts/check-nemo-deployment.mjs` comprueba la librería desplegada mediante Vercel CLI. `scripts/test-live-analysis.mjs` consume cuatro análisis reales y comprueba persistencia e aislamiento del historial.
