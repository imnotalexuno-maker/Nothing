# Instalación en Termux

## Requisitos

- Android con Termux actualizado desde una fuente confiable.
- Node.js 20 o superior y npm.
- Una cuenta de WhatsApp que tengas autorización para vincular.

## Instalación

Desde Termux:

```bash
pkg update && pkg upgrade
pkg install nodejs-lts git
 git clone https://github.com/imnotalexuno-maker/Nothing.git
cd Nothing
npm install
npm start
```

Si ya clonaste el repositorio, entra en su carpeta y ejecuta `git pull` antes de `npm install`.

## Vinculación

1. Ejecuta `npm start`.
2. Elige QR o código de 8 dígitos.
3. En WhatsApp abre **Dispositivos vinculados**.
4. Selecciona **Vincular un dispositivo** o **Vincular con número de teléfono**, según el método.
5. Completa la vinculación desde tu propio teléfono.

La sesión se guarda localmente en `session/`. No compartas esa carpeta, no la subas a GitHub y no envíes sus archivos a nadie: permiten mantener el acceso a tu cuenta vinculada.

## Comandos iniciales

- `!help` — menú de comandos.
- `!ping` — prueba de respuesta.
- `!info` — información del sistema.

En esta versión inicial, el bot responde únicamente a comandos en chats privados y no procesa grupos. No está diseñado para spam ni mensajería masiva.

## Detener el bot

Pulsa `Ctrl + C` en Termux. Para volver a iniciarlo, ejecuta `npm start` desde la carpeta del proyecto.

## Solución de problemas

- Comprueba la versión con `node -v` (debe ser 20 o superior).
- Si una dependencia falla, ejecuta `npm install` de nuevo.
- Si la sesión se desconectó, vuelve a iniciar el proceso y sigue el estado que muestra la terminal.
- No borres `session/` salvo que quieras desvincular la sesión local y realizar una vinculación nueva.
