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
