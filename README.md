# Nothing

**Nothing** es un bot modular de propósito general para conversaciones privadas.

## Ecosistema
- **Nothing:** producto principal para chats privados.
- **Nothing-AI:** capa de proveedores y servicios de inteligencia artificial.
- **Nothing TSchool:** producto académico independiente para grupos. No comparte runtime, comandos, datos ni sesiones con Nothing.

## Nothing 26.1.10 — ReStructure

ReStructure separa la lógica del bot y la conexión con WhatsApp:

- **Runtime:** Node.js 20+, comandos, plugins, prefijos y datos privados.
- **Transporte:** Go + `whatsmeow`, sin dependencia directa de Baileys.
- **Almacenamiento de sesión:** SQLite persistente del lado del conector.
- **Comunicación interna:** API HTTP limitada a loopback y webhook autenticado.
- **Privacidad:** solo JIDs directos `s.whatsapp.net`; grupos, difusión y estados se ignoran o rechazan.
- **Seguridad:** dos secretos independientes, límites de payload y sin puertos públicos para el conector.

### Funciones del runtime
- Prefijos globales configurables: `!`, `/`, `.` y `#` por defecto.
- Prefijos personales por chat.
- Registro de comandos y alias.
- Plugins locales.
- Notas privadas explícitas.
- Diagnóstico de proceso.
- Control de frecuencia por comando.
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
| `!ai` | Estado de IA |

## Requisitos
- Node.js 20 o superior.
- Go 1.26 o superior.
- Una máquina privada donde se ejecuten ambos procesos.
- Acceso de red a WhatsApp.

## Configuración
1. Copia `.env.example` a `.env`.
2. Genera dos secretos aleatorios distintos de al menos 32 caracteres.
3. Configura `BRIDGE_API_TOKEN` y `BRIDGE_WEBHOOK_TOKEN` en el archivo `.env`.
4. No compartas ni subas `.env`, QR o base de datos de sesión.
5. Consulta `bridge/README.md` para la vinculación QR y la configuración del conector.

## Ejecución
En una terminal:

```sh
npm install
npm run check
npm test
npm start
```

En otra terminal:

```sh
cd bridge
go mod tidy
go test ./...
go run ./cmd/nothing-bridge
```

El conector escucha únicamente en loopback. Para acceder al QR desde otra máquina, utiliza un túnel SSH y la ruta autenticada `/qr.png`. No abras el puerto del conector a Internet.

## Seguridad y privacidad
- No compartas tokens, QR ni base de datos de sesión.
- No subas archivos `.env`, bases de datos ni sesiones a Git.
- El conector usa un protocolo no oficial de WhatsApp y puede verse afectado por cambios del servicio.
- Nothing no está afiliado ni respaldado por WhatsApp.
- Los plugins son código Node.js de confianza y no están aislados en un sandbox.

## Pruebas
GitHub Actions ejecuta comprobaciones Node.js y Go. Una compilación correcta no equivale a una prueba de vinculación real: el inicio de sesión, la recepción y el envío deben validarse en un entorno controlado con la cuenta autorizada.
