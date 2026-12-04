# Instalación en Termux

## Requisitos

- Android con Termux actualizado desde una fuente confiable.
- Node.js 20 o superior y npm.
- Una cuenta de WhatsApp que tengas autorización para vincular.

## Instalación desde cero

```bash
pkg update && pkg upgrade
pkg install nodejs-lts git
git clone https://github.com/imnotalexuno-maker/Nothing.git
cd Nothing
npm install
npm run check
npm start
```

## Actualizar una instalación existente

```bash
git pull
npm install
npm run check
npm start
```

No borres la carpeta `session/` para actualizar. Esa carpeta conserva la autenticación local.

## Vinculación

1. Ejecuta `npm start`.
2. Elige QR o código de 8 dígitos.
3. En WhatsApp abre **Dispositivos vinculados**.
4. Selecciona la opción de vinculación correspondiente.
5. Completa la vinculación desde tu propio teléfono.

Antes de abrir el socket, Nothing consulta la revisión activa de WhatsApp Web. Si la consulta no está disponible, detiene el inicio para evitar usar silenciosamente una revisión antigua que pueda provocar un error 405.

El número debe incluir el código de país y contener solo dígitos.

La sesión se guarda localmente en `session/`. No compartas esa carpeta, no la subas a GitHub y no envíes sus archivos a nadie: permiten mantener el acceso a tu cuenta vinculada.

## Comandos iniciales

- `!help` — menú de comandos.
- `!ping` — prueba de respuesta.
- `!info` o `!version` — versión e información del sistema.

Nothing responde únicamente a comandos en chats privados y no procesa grupos. No está diseñado para spam ni mensajería masiva.

## Detener el bot

Pulsa `Ctrl + C` en Termux. Para volver a iniciarlo, ejecuta `npm start` desde la carpeta del proyecto.

## Solución de problemas

- Comprueba la versión con `node -v` (debe ser 20 o superior).
- Ejecuta `npm run check` para comprobar la sintaxis de los archivos principales.
- Si una dependencia falla, ejecuta `npm install` de nuevo.
- Si aparece un error 405, comprueba que Nothing haya podido consultar la revisión actual de WhatsApp Web y que Termux tenga acceso a internet.
- Si la conexión se cierra por otros motivos, Nothing realiza hasta cinco reintentos con espera progresiva.
- Si se alcanza el límite de reintentos, comprueba internet y vuelve a ejecutar `npm start`.
- Si WhatsApp revocó la sesión, vuelve a vincular el dispositivo. Conserva una copia local de `session/` antes de realizar cualquier cambio; no la publiques ni la compartas.

## Seguridad

- No compartas códigos de vinculación, archivos de sesión ni credenciales.
- No subas `.env` ni `session/` al repositorio.
- El registro predeterminado evita imprimir los mensajes informativos internos de Baileys.
- Usa el bot solo con cuentas y conversaciones para las que tengas autorización.
