# Nothing

**Nothing** es un bot modular de propósito general para conversaciones privadas.

## Ecosistema
- **Nothing:** producto principal para chats privados.
- **Nothing-AI:** capa de proveedores y servicios de inteligencia artificial.
- **Nothing TSchool:** producto académico independiente para grupos. No comparte runtime, comandos, datos ni sesiones con Nothing.

## Nothing 26.1.12

`npm start` se conecta directamente a WhatsApp, sin puente ni procesos extra:

- **Primer inicio:** el menú ofrece **QR** o **código de 8 dígitos**. Después la sesión queda guardada y los siguientes `npm start` conectan solos.
- **Sesión rechazada (401):** si WhatsApp la revoca o queda dañada, Nothing borra la sesión local y ofrece vincular de nuevo en lugar de repetir el error en cada inicio.
- **Una sola instancia:** un archivo de bloqueo evita abrir dos copias con la misma sesión.
- **Reconexión:** reintentos con espera progresiva; el reinicio que pide WhatsApp justo después de vincular se atiende sin contar como fallo.
- **Conector Go opcional:** `NOTHING_TRANSPORT=bridge` conserva el transporte Go + `whatsmeow` de 26.1.10.

### Funciones del runtime
- Prefijos globales configurables: `!`, `/`, `.` y `#` por defecto.
- Prefijos personales por chat.
- Registro de comandos y alias.
- Plugins locales.
- Notas privadas explícitas.
- Diagnóstico de proceso.
- Control de frecuencia por comando.
- Solo chats directos (número o LID); grupos, difusión y estados se ignoran.
- No incorpora módulos ni comandos de Nothing TSchool.

### Comandos iniciales
| Comando | Función |
|---|---|
| `!help` | Centro de comandos |
| `!ping` | Latencia de respuesta |
| `!info` | Información de versión |
| `!uptime` | Tiempo activo |
| `!prefix` | Configura prefijos |
| `!remember texto` | Guarda una nota local |
| `!recall` | Consulta notas |
| `!forget` | Borra notas |
| `!health` | Diagnóstico local |
| `!ai` / `!ia` / `!ask` | Consulta Nothing-AI o revisa su estado |

### Nothing-AI · Gemini principal y respaldo automático

La capa de IA usa APIs HTTP oficiales, sin SDK adicional:

- Gemini es el proveedor principal (`gemini-2.5-flash` por defecto).
- Respaldo opcional en Anthropic y OpenAI, en el orden definido por `AI_FALLBACKS`.
- Si un proveedor falla, el router intenta el siguiente proveedor configurado y con clave.
- Timeout por solicitud: 120 segundos. No hay reintentos infinitos.
- Las preguntas se envían al proveedor externo que responda; no se guarda historial conversacional ni se envía contexto de otros chats.
- Los secretos se leen desde `.env`; nunca deben escribirse en el código ni subirse al repositorio.

Configura Gemini de forma guiada con `npm run start:setup:ai`. El asistente usa entrada compatible con Termux, consulta el catálogo de modelos que admite la API key y muestra un menú; si la clave tiene acceso API a `gemini-4-neon`, aparecerá como opción preferente. Actualiza solo las variables de Nothing-AI en `.env` y conserva el resto de la configuración. Para respaldo real, configura también `ANTHROPIC_API_KEY` y/o `OPENAI_API_KEY`. Los nombres de modelo se pueden cambiar con `GEMINI_MODEL`, `ANTHROPIC_MODEL` y `OPENAI_MODEL`.

**Importante:** tener Gemini 4 Neon en la app de Gemini o mediante una suscripción de Google AI no garantiza que la misma cuenta tenga ese modelo habilitado en la Gemini Developer API. Nothing usa una API key de AI Studio; el menú solo muestra modelos que esa clave devuelve como compatibles. La facturación y los límites de la API son independientes de la suscripción de la app.

Ejemplos:
- `!ai status` — estado de proveedores y modelos.
- `!ai ¿Qué es una API REST?` — consulta a Gemini; usa respaldo si falla.
- `!ia explica async/await` — alias en español.
- `!ask resume este texto...` — alias alternativo.

No configures claves de respaldo si no tienes cuentas y acceso a esas APIs. La ausencia de una clave simplemente desactiva ese proveedor.

## Requisitos
- Node.js 20 o superior.
- Una cuenta de WhatsApp que tengas autorización para vincular.
- Go 1.26 o superior **solo** si usas `NOTHING_TRANSPORT=bridge`.

## Ejecución
```sh
npm install
npm run start:setup:ai
npm run check
npm test
npm start
```

En el primer inicio elige cómo vincular:

```
  Método de vinculación

    [1] Código QR
    [2] Código de 8 dígitos
```

- **QR:** escanéalo desde WhatsApp → Dispositivos vinculados → Vincular un dispositivo.
- **Código:** escribe tu número con código de país y solo dígitos (sin `+`). Luego en WhatsApp → Dispositivos vinculados → Vincular con el número de teléfono → introduce el código.

Sin terminal interactiva (pm2, systemd, Docker) define `NOTHING_LINK_METHOD` (y `NOTHING_PHONE` para el código) en `.env`. Consulta `.env.example`.

### Modo puente (opcional)
Con `NOTHING_TRANSPORT=bridge` el runtime espera al conector Go. Configura `BRIDGE_API_TOKEN` y `BRIDGE_WEBHOOK_TOKEN` (dos secretos distintos de al menos 32 caracteres) y consulta `bridge/README.md`. En otra terminal:

```sh
cd bridge
go mod tidy
go test ./...
go run ./cmd/nothing-bridge
```

El conector escucha únicamente en loopback. No abras su puerto a Internet.

## Si aparece un error 401
Un 401 significa que WhatsApp ya no acepta esa sesión (se quitó el dispositivo, la vinculación quedó incompleta o los archivos se dañaron). Nothing lo maneja solo:

1. Borra la carpeta de sesión.
2. Si la sesión estaba vinculada, vuelve a mostrar el menú; si se estaba vinculando, repite con el método que elegiste.
3. Si tras 3 limpiezas WhatsApp sigue rechazando, se detiene con un mensaje claro en vez de repetir el ciclo.

Otras causas frecuentes: tener otra instancia con la misma sesión (error 440, Nothing la detecta y se detiene sin borrar nada), escribir mal el código o dejar que caduque, o un número con el código de país incorrecto.

## Seguridad y privacidad
- No compartas tokens, QR, códigos de vinculación ni la carpeta de sesión.
- No subas archivos `.env`, bases de datos ni sesiones a Git.
- Nothing usa un protocolo no oficial de WhatsApp y puede verse afectado por cambios del servicio.
- Nothing no está afiliado ni respaldado por WhatsApp.
- Los plugins son código Node.js de confianza y no están aislados en un sandbox.

## Pruebas
GitHub Actions ejecuta comprobaciones Node.js y Go. Las pruebas del transporte directo usan un Baileys simulado: validan la lógica de vinculación y reconexión, pero no sustituyen vincular una cuenta real. El inicio de sesión, la recepción y el envío deben validarse en un entorno controlado con la cuenta autorizada.
