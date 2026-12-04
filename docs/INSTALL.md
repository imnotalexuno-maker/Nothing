# Instalación en Termux — Nothing 26.1.11

## Requisitos
- Android con Termux actualizado desde una fuente confiable.
- Node.js 20 o superior y npm.
- Una cuenta de WhatsApp que tengas autorización para vincular.

## Instalar y ejecutar

    pkg update && pkg upgrade
    pkg install nodejs-lts git
    git clone https://github.com/imnotalexuno-maker/Nothing.git
    cd Nothing
    npm install
    npm run check
    npm test
    npm start

No hace falta ningún conector ni proceso adicional: `npm start` se conecta directamente.

## Vinculación
1. Ejecuta `npm start`.
2. Elige **[1] Código QR** o **[2] Código de 8 dígitos**.
3. QR: escanéalo en WhatsApp → Dispositivos vinculados. Código: escribe tu número con código de país y solo dígitos, y en WhatsApp usa Vincular con el número de teléfono.
4. Cuando aparezca `[OK] Dispositivo vinculado y conectado`, la sesión queda guardada en `session-v2/`.
5. Los siguientes `npm start` conectan sin preguntar nada.

Nunca compartas el código, el QR ni la carpeta `session-v2/`.

## Ejecutar sin terminal interactiva
Define en `.env`:

    NOTHING_LINK_METHOD=qr

o bien:

    NOTHING_LINK_METHOD=code
    NOTHING_PHONE=<código de país + número, solo dígitos>

## Errores comunes
| Mensaje | Qué significa | Qué hace Nothing |
|---|---|---|
| 401 | WhatsApp ya no acepta la sesión | Borra la sesión local y vuelve a vincular |
| 500 / 411 | Sesión dañada o incompatible | Igual que 401 |
| 440 | Otra instancia usa la misma sesión | Se detiene sin borrar la sesión |
| 403 | Acceso denegado por WhatsApp | Se detiene sin borrar la sesión |
| 515 | WhatsApp pide reiniciar (normal al vincular) | Reconecta de inmediato |
| 408 / 428 / 503 / sin código | Red o servicio | Reintenta con espera progresiva |

Si ves "Ya hay otra instancia de Nothing usando esta sesión", cierra la otra terminal o proceso. Si estás seguro de que no existe, borra `data/nothing.lock`.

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

Son proyectos independientes. Cada uno debe tener su propio proceso y carpeta de sesión. Nothing usa session-v2/; TSchool conserva su propio directorio de autenticación. No copies ni compartas carpetas de sesión.

## Modo puente (opcional)
Con `NOTHING_TRANSPORT=bridge` se usa el conector Go de `bridge/` (requiere Go 1.26 o superior). Ver `bridge/README.md`.

## Diagnóstico
- node -v debe mostrar Node.js 20 o superior.
- npm run check valida la sintaxis.
- npm test ejecuta las pruebas del parser multi-prefijo, la vinculación y la reconexión.
- Para ver más detalle de la conexión, inicia con `LOG_LEVEL=debug npm start`.
