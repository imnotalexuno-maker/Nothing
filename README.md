# Nothing

**Nothing** es un bot modular de propósito general para conversaciones privadas. Integra comandos, herramientas, automatizaciones y servicios de IA sin depender de un modelo para todas sus funciones.

## Ecosistema
- **Nothing:** producto principal para chats privados.
- **Nothing-AI:** capa de proveedores y servicios de inteligencia artificial.
- **Nothing TSchool:** producto académico independiente para grupos. No comparte runtime, comandos, datos ni sesiones con Nothing.

## Nothing 26.1.08 — Rebuild

La reconstrucción introduce un runtime modular nuevo, conservando la versión anterior en el historial de Git.

### Funciones incluidas
- Multi-prefijo global configurable: !, /, . y # por defecto.
- Prefijos personales: cada chat puede añadir, quitar o restablecer los suyos.
- Registro de comandos y alias.
- Cargador de plugins locales.
- Almacenamiento local separado por chat.
- Notas privadas explícitas: remember, recall y forget.
- Diagnóstico de proceso: health, uptime y ping.
- Control básico de frecuencia por comando.
- Vinculación QR o código, sesión aislada y reconexión limitada.
- Límite estricto: solo procesa mensajes de chats privados.

### Comandos iniciales
| Comando | Función |
|---|---|
| !help | Menú de comandos |
| !ping | Latencia de respuesta |
| !info | Versión y configuración |
| !uptime | Tiempo activo |
| !prefix | Configura tus prefijos |
| !remember texto | Guarda una nota local |
| !recall | Consulta tus notas |
| !forget | Borra tus notas |
| !health | Diagnóstico local |
| !ai | Estado de la integración IA |

Los prefijos también pueden ser /, . y #. Ejemplo: /help.

## Instalación en Termux

Requiere Node.js 20 o superior. Para probar la rama de reconstrucción:

    pkg update && pkg upgrade
    pkg install nodejs-lts git
    git clone -b rebuild/26.1.08 https://github.com/imnotalexuno-maker/Nothing.git
    cd Nothing
    npm install
    npm run check
    npm test
    npm start

Para actualizar una instalación existente, consulta la guía de instalación antes de cambiar de rama. No borres tu sesión antigua sin conservar un respaldo.

## Plugins

Los plugins se colocan en plugins/ y exportan register(api). El cargador registra comandos desde cada plugin. Los plugins ejecutan código con los permisos del proceso; no existe sandbox, así que instala únicamente código de confianza.

## Seguridad y privacidad
- Nothing procesa chats privados; los grupos se ignoran.
- La autenticación nueva se guarda en session-v2/, independiente de la sesión antigua y de TSchool.
- Las notas se guardan en data/private-state.json en el dispositivo donde corre el bot.
- No compartas carpetas de sesión, códigos de vinculación ni claves API.
- La integración IA no se activa ni transmite mensajes hasta implementar y configurar un adaptador validado.

## Desarrollo

    npm run check
    npm test

WhatsApp y sus marcas pertenecen a sus respectivos titulares. Nothing utiliza una biblioteca comunitaria no oficial y no está afiliado ni respaldado por WhatsApp. Usa únicamente cuentas que tengas autorización para vincular.
