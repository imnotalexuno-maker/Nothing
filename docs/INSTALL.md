# Instalación en Termux — Nothing 26.1.08

## Requisitos
- Android con Termux actualizado desde una fuente confiable.
- Node.js 20 o superior y npm.
- Una cuenta de WhatsApp que tengas autorización para vincular.

## Probar la reconstrucción en una carpeta independiente

Esto permite conservar el proyecto anterior y su sesión intactos:

    pkg update && pkg upgrade
    pkg install nodejs-lts git
    git clone -b rebuild/26.1.08 https://github.com/imnotalexuno-maker/Nothing.git Nothing-26
    cd Nothing-26
    npm install
    npm run check
    npm test
    npm start

El runtime nuevo guarda su autenticación en session-v2/; no reutiliza la carpeta session/ anterior. No copies credenciales entre proyectos.

## Vinculación
1. Ejecuta npm start.
2. Elige QR o código de 8 dígitos.
3. En WhatsApp abre Dispositivos vinculados.
4. Completa la vinculación desde tu propio teléfono.
5. Nunca compartas el código ni la carpeta session-v2/.

Nothing consulta la versión actual de WhatsApp Web antes de abrir el socket. Si no puede verificarla, detiene el inicio en lugar de usar una revisión antigua.

## Multi-prefijo

Prefijos globales predeterminados: !, /, . y #. Puedes usar cualquiera:
- !help
- /help
- .help
- #help

Cada chat puede personalizar su lista:
- prefix — ver prefijos.
- prefix add ? — añadir uno.
- prefix remove # — quitar uno.
- prefix reset — volver a los globales.

Las preferencias se guardan localmente por chat.

## Comandos y privacidad
- help, ping, info, uptime y health.
- prefix para personalización.
- remember texto, recall y forget para notas locales explícitas.
- ai muestra el estado del adaptador; no activa un proveedor ni transmite mensajes.

Nothing procesa exclusivamente chats privados. Los grupos, estados y otros destinos no se procesan.

## Plugins

Los plugins JavaScript se cargan desde plugins/ y deben exportar register(api). Se ejecutan con los permisos completos del proceso Node.js y esta versión no incluye sandbox. Instala solo plugins cuyo código y origen revisaste.

## Nothing y Nothing TSchool

Son proyectos independientes. Cada uno debe tener su propio proceso y carpeta de sesión. Nothing 26.1.08 usa session-v2/; TSchool conserva su propio directorio de autenticación. No copies ni compartas carpetas de sesión.

## Diagnóstico
- node -v debe mostrar Node.js 20 o superior.
- npm run check valida la sintaxis.
- npm test ejecuta pruebas del parser multi-prefijo.
- Si WhatsApp revocó la sesión, vuelve a vincular el dispositivo de Nothing.
- Un cierre de autenticación no recuperable detiene la reconexión automática.
