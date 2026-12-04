# Changelog

Los cambios notables de Nothing se documentan aquí.

## [26.1.11] — 2026-12-03 — Direct Link

### Added
- Transporte directo con Baileys dentro del proceso: `npm start` muestra el menú Código/QR sin pedir ningún puente.
- Variables `NOTHING_TRANSPORT`, `NOTHING_LINK_METHOD`, `NOTHING_PHONE` y `NOTHING_SESSION_DIR`.
- Archivo de bloqueo `data/nothing.lock` para impedir dos instancias con la misma sesión.
- Pruebas de vinculación, reconexión, limpieza de sesión, bloqueo y menú (Baileys simulado).

### Changed
- El conector Go/whatsmeow de 26.1.10 pasa a ser opcional (`NOTHING_TRANSPORT=bridge`).
- Se aceptan chats privados con identificador LID además de `@s.whatsapp.net`; antes se descartaban en el runtime.
- La consulta de la versión de WhatsApp Web se reintenta y, si falla, se usa la versión incluida en Baileys en lugar de detener el inicio.
- La reconexión ya no se rinde por fallos de red: reintenta con espera progresiva (máximo 60 s).

### Fixed
- Error 401 repetido: una sesión rechazada (401, 500 o 411) se borra y se vincula de nuevo; antes quedaba en disco y fallaba en cada `npm start`.
- Los eventos de un socket anterior ya no pueden escribir credenciales sobre una sesión nueva.
- El reinicio que pide WhatsApp tras vincular (515) espera a que las credenciales estén guardadas antes de reconectar.
- Un error 440 (sesión en uso en otro lado) detiene Nothing sin borrar la sesión.

### Validation
- Las pruebas usan un Baileys simulado. La vinculación real con WhatsApp y la ejecución en Termux siguen pendientes de validar con la cuenta autorizada.

## [26.1.08] — 2026-12-03 — Rebuild

### Added
- Runtime nuevo en src/v2, activado como punto de entrada del paquete.
- Multi-prefijo global configurable y prefijos personales por chat.
- Registro de comandos, alias y cargador de plugins.
- Almacenamiento local con notas explícitas por chat: remember, recall y forget.
- Diagnóstico local mediante health, uptime, ping e info.
- Pruebas iniciales del parser multi-prefijo.
- Sesión nueva y aislada en session-v2 para evitar reutilizar la autenticación anterior.

### Changed
- package.json apunta al runtime nuevo.
- Documentación de instalación, arquitectura y seguridad actualizada.
- CI ejecuta comprobación de sintaxis y pruebas en Node.js 20 y 22.

### Security
- Se descartan chats grupales y otros destinos.
- Los plugins se documentan como código de confianza; no tienen sandbox.
- La IA permanece inactiva hasta instalar un adaptador validado.
- No se eliminan las carpetas de sesión anteriores.

### Validation
- Se agregan pruebas unitarias del parser; la ejecución en Termux y la vinculación real siguen pendientes.

## [26.1.07] — 2026-12-03
- Sesión resuelta mediante ruta absoluta dentro del repositorio.
- Se documenta la separación de autenticación entre Nothing y TSchool.
- Se mantiene Baileys 6.7.24.
- La vinculación simultánea real debe probarse desde Termux.

## [26.1.06] — 2026-12-03
- Consulta de la revisión activa de WhatsApp Web antes de crear el socket.
- Se detiene el inicio si no se puede verificar la revisión.

## [26.1.05] — 2026-12-03
- Solicitud del código de vinculación después del evento QR.
- Reconexión limitada con espera progresiva.
- Detención ante cierres de sesión no recuperables.

## [26.1.0] — 2026-12-03
- Primera base ejecutable de Nothing.
- Vinculación por QR o código.
- Persistencia local de sesión.
- Comandos privados iniciales y guía de instalación.
