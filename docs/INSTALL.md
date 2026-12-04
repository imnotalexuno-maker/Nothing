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

No borres la carpeta `session/` para actualizar. Esa carpeta conserva la autenticación local de Nothing.

## Vinculación
1. Ejecuta `npm start`.
2. Elige QR o código de 8 dígitos.
3. En WhatsApp abre **Dispositivos vinculados**.
4. Selecciona la opción de vinculación correspondiente.
5. Completa la vinculación desde tu propio teléfono.

Antes de abrir el socket, Nothing consulta la revisión activa de WhatsApp Web. Si la consulta no está disponible, detiene el inicio para evitar usar silenciosamente una revisión antigua que pueda provocar un error 405.

El número debe incluir el código de país y contener solo dígitos.

La sesión de Nothing se guarda en la carpeta `session/` de este repositorio. No compartas esa carpeta ni la subas a GitHub.

## Nothing + Nothing TSchool
Los dos productos pueden funcionar al mismo tiempo con el mismo número como dispositivos vinculados independientes, siempre que WhatsApp permita añadir otro dispositivo.

- **Nothing:** procesa chats privados y guarda su sesión en `Nothing/session/`.
- **Nothing TSchool:** procesa grupos y guarda su sesión en `Nothing-TSchool/session/`.
- Nunca copies una carpeta `session/` de un proyecto al otro.
- No ejecutes dos instancias del mismo producto usando la misma carpeta de sesión.
- Cada producto debe vincularse por separado desde **WhatsApp > Dispositivos vinculados**.

Para mantener ambos activos, inicia cada proyecto en una sesión distinta de Termux. En una sesión ejecuta Nothing; en otra, Nothing TSchool. Si TSchool ya está gestionado por su watchdog, comprueba su estado antes de iniciar otro proceso.

## Comandos iniciales
- `!help` — menú de comandos.
- `!ping` — prueba de respuesta.
- `!info` o `!version` — versión e información del sistema.

Nothing responde únicamente a comandos en chats privados y no procesa grupos.

## Detener Nothing
Pulsa `Ctrl + C` en la sesión de Termux donde se ejecuta Nothing. Para volver a iniciarlo, ejecuta `npm start` desde la carpeta del proyecto.

## Solución de problemas
- Comprueba la versión con `node -v` (debe ser 20 o superior).
- Ejecuta `npm run check` para comprobar la sintaxis de los archivos principales.
- Si una dependencia falla, ejecuta `npm install` de nuevo.
- Si aparece un error 405, comprueba que Nothing haya podido consultar la revisión actual de WhatsApp Web y que Termux tenga acceso a internet.
- Si la conexión se cierra por otros motivos, Nothing realiza hasta cinco reintentos con espera progresiva.
- Si WhatsApp revocó la sesión, vuelve a vincular el dispositivo correspondiente. No borres ni compartas la sesión del otro proyecto.

## Seguridad
- No compartas códigos de vinculación, archivos de sesión ni credenciales.
- No subas `.env` ni `session/` al repositorio.
- El registro predeterminado evita imprimir los mensajes informativos internos de Baileys.
- Usa el bot solo con cuentas y conversaciones para las que tengas autorización.
