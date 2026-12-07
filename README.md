# Nothing

**Nothing** es un bot modular de propósito general para conversaciones privadas.

## Ecosistema
- **Nothing:** producto principal para chats privados.
- **Nothing-AI:** capa de proveedores y servicios de inteligencia artificial.
- **Nothing TSchool:** producto académico independiente para grupos. No comparte runtime, comandos, datos ni sesiones con Nothing.

## Nothing 26.1.14

`npm start` se conecta directamente a WhatsApp, sin puente ni procesos extra:

- **Primer inicio:** el menú ofrece **QR** o **código de 8 dígitos**. Después la sesión queda guardada.
- **Una sola instancia:** un archivo de bloqueo evita abrir dos copias con la misma sesión.
- **Reconexión:** reintentos con espera progresiva.
- **Conector Go opcional:** `NOTHING_TRANSPORT=bridge` conserva el transporte Go + `whatsmeow`.

### Funciones del runtime
- Prefijos globales y personales.
- Registro de comandos y alias.
- Plugins locales.
- Notas privadas explícitas.
- Diagnóstico de proceso.
- Solo chats directos; grupos, difusión y estados se ignoran.
- No incorpora módulos ni comandos de Nothing TSchool.

### Comandos iniciales
| Comando | Función |
|---|---|
| `!help` | Centro de comandos |
| `!ping` | Latencia |
| `!info` | Versión |
| `!uptime` | Tiempo activo |
| `!prefix` | Configura prefijos |
| `!remember texto` | Guarda una nota local |
| `!recall` | Consulta notas |
| `!forget` | Borra notas |
| `!health` | Diagnóstico local |
| `!ai` / `!ia` / `!ask` | Consulta Nothing-AI |
| `!ai status` | Estado de proveedores y modelos |
| `!voz texto` / `!tts texto` | Convierte texto en audio con ElevenLabs |
| `!voz status` | Estado de la integración de voz |

### Nothing-AI · proveedores

Nothing incluye conectores nativos para Gemini, Anthropic y OpenAI, además de un adaptador genérico para cualquier servicio que implemente **OpenAI Chat Completions**. Esto permite integrar servicios como Groq, OpenRouter, DeepSeek, Mistral, Together AI, Fireworks, Cerebras o xAI, siempre que el proveedor ofrezca ese formato y el modelo tenga acceso habilitado.

**Configurar Gemini:** `npm run start:setup:ai`.

**Configurar otro proveedor compatible:** `npm run start:setup:ai:compatible`. El asistente:
1. Solicita la base URL oficial del proveedor.
2. Identifica el nombre probable a partir del dominio.
3. Envía la clave únicamente a esa URL para consultar `/models`.
4. Muestra los modelos publicados y permite elegir uno.
5. Guarda la configuración en `.env` con permisos restringidos.

La clave API por sí sola no permite identificar de forma fiable el proveedor o modelo: los prefijos no son universales y pueden coincidir entre servicios. Por seguridad, Nothing **no prueba la misma clave contra múltiples empresas ni adivina endpoints**. El usuario debe indicar la URL oficial; la detección de proveedor se basa en el dominio y el catálogo se obtiene del endpoint `/models`.

Variables del adaptador:
- `AI_PROVIDER=compatible`
- `COMPATIBLE_PROVIDER_NAME`
- `COMPATIBLE_BASE_URL` (base URL que termina en la ruta API, por ejemplo `https://api.groq.com/openai/v1`)
- `COMPATIBLE_API_KEY`
- `COMPATIBLE_MODEL`

La URL debe usar HTTPS. HTTP solo se permite para servicios locales. No incluyas claves dentro de la URL. También puedes dejar `compatible` en `AI_FALLBACKS` para que se use como respaldo cuando el proveedor principal falle.

Las preguntas se envían al proveedor externo que responda. No se guarda historial conversacional ni se envía contexto de otros chats. Las claves se leen desde `.env`; nunca deben escribirse en el código ni subirse al repositorio. Tener una suscripción en la app de un proveedor no garantiza acceso a su API.

Ejemplos:
- `!ai status` — estado de proveedores y modelos.
- `!ai ¿Qué es una API REST?` — consulta al proveedor principal y usa respaldos si falla.
- `!ia explica async/await` — alias en español.

### ElevenLabs · texto a voz

ElevenLabs se integra como servicio de audio, no como modelo de chat ni como respaldo de Gemini. Su API oficial de Text-to-Speech devuelve audio MP3 y usa el encabezado `xi-api-key`.

Configura estas variables en `.env`:
- `ELEVENLABS_API_KEY`: clave API de ElevenLabs.
- `ELEVENLABS_VOICE_ID`: ID de una voz disponible en tu cuenta.
- `ELEVENLABS_MODEL`: modelo TTS; valor predeterminado `eleven_multilingual_v2`.

Uso:
- `!voz texto que quieres escuchar` — genera un audio y lo envía al chat privado.
- `!voz status` — comprueba si la integración está configurada.

El comando admite hasta 1,500 caracteres por solicitud. La generación consume cuota/créditos de ElevenLabs según el plan y el servicio. La voz debe estar disponible para tu cuenta. Para encontrar el ID, consulta el catálogo de voces de ElevenLabs o copia el ID desde My Voices. El envío de audio está disponible en el transporte directo de Baileys; el transporte bridge todavía no transmite archivos de audio. Nothing no clona voces ni intenta identificar voces de terceros.

Documentación oficial: [Text to Speech](https://elevenlabs.io/docs/api-reference/text-to-speech/convert) · [List voices](https://elevenlabs.io/docs/api-reference/voices/search).

### Requisitos y ejecución
- Node.js 20 o superior.
- Una cuenta de WhatsApp autorizada para vincular.

```sh
npm install
npm run start:setup:ai
# o bien:
npm run start:setup:ai:compatible
npm run check
npm test
npm start
```

En el primer inicio elige QR o código de vinculación. Para el modo puente opcional, consulta `bridge/README.md`.

## Seguridad y privacidad
- No compartas tokens, claves API, QR, códigos de vinculación ni la carpeta de sesión.
- No subas archivos `.env`, bases de datos ni sesiones a Git.
- Nothing usa un protocolo no oficial de WhatsApp y puede verse afectado por cambios del servicio.
- Nothing no está afiliado ni respaldado por WhatsApp.
- Los plugins son código Node.js de confianza y no están aislados en un sandbox.
