# Changelog

Los cambios notables de Nothing se documentan aquí.

## [26.1.07] — 2026-12-03

### Fixed
- La sesión de Nothing ahora se resuelve mediante una ruta absoluta dentro de su propio repositorio.
- Nothing deja de depender del directorio desde el que se ejecuta el comando para localizar sus credenciales.
- Se identifica explícitamente que Nothing y Nothing TSchool deben mantener carpetas de autenticación independientes.

### Changed
- Se actualiza la identidad de cliente a 26.1.07.
- Se documenta el uso simultáneo como dos dispositivos vinculados independientes.
- Se mantiene Baileys 6.7.24 en Nothing.

### Compatibility
- Nothing conserva el procesamiento exclusivo de chats privados.
- Nothing TSchool conserva su proyecto y sesión independientes y queda destinado a grupos.
- Ambos pueden usar el mismo número siempre que WhatsApp permita vincular otro dispositivo y cada proceso use sus propias credenciales.

### Validation
- Cambios de código publicados; la vinculación simultánea real debe probarse desde Termux.
- No se borran ni migran sesiones automáticamente.

## [26.1.06] — 2026-12-03

### Fixed
- Se identifica que el error 405 provenía de anunciar una revisión de WhatsApp Web obsoleta.
- Nothing consulta la revisión activa de WhatsApp Web antes de crear el socket.
- Si no puede obtener la revisión actual, detiene el inicio con un mensaje claro en lugar de insistir con una versión antigua.
- Se reduce el ruido del registro de Baileys: el nivel predeterminado pasa a `warn` para no imprimir cargas internas de vinculación.

### Changed
- Se mantiene Baileys 6.7.24 para evitar introducir de golpe los cambios incompatibles de la rama 7.x.
- Se actualiza la identidad de versión del cliente Nothing a 26.1.06.

### Validation
- La función `fetchLatestWaWebVersion` está exportada en Baileys 6.7.24.
- La conexión real debe volver a probarse desde Termux; no se declara validada todavía.

## [26.1.05] — 2026-12-03

### Fixed
- El código de vinculación se solicita después de recibir el evento QR de Baileys y una espera de seguridad.
- Se elimina la reconexión recursiva sin límite.
- Se implementan hasta cinco reintentos con espera progresiva.
- Se detiene la reconexión automática ante cierres de sesión no recuperables.
- Se registran códigos y motivos de desconexión sin imprimir credenciales ni códigos de vinculación.
- Se muestra la versión real del paquete en `!info` y `!version`.

### Changed
- Se actualiza Baileys a la última versión de la rama estable 6.x (`^6.7.24`).
- Se mejora la lectura de texto de mensajes con envolturas comunes de WhatsApp.
- Se actualizan las instrucciones de instalación, actualización y diagnóstico.

### Security
- Se conserva la separación de sesión local y repositorio.
- Nothing continúa limitado a chats privados; no se añaden funciones de envío masivo.
- Nothing TSchool permanece fuera de este proyecto.

## [26.1.04] — 2026-12-03

### Fixed
- Se corrige la validación del número telefónico para aceptar correctamente entre 8 y 15 dígitos.

## [26.1.03] — 2026-12-03

### Changed
- Se sustituye la tipografía ASCII anterior por una fuente compacta de bloques 5×5, más uniforme y legible en terminales móviles.

## [26.1.02] — 2026-12-03

### Fixed
- Se compacta el encabezado de terminal: título sin espaciado artificial y separadores adaptables al ancho disponible.
- Se mejora la distribución visual del menú de vinculación para evitar que las opciones parezcan una sola línea.

## [26.1.01] — 2026-12-03

### Fixed
- Se retrasa la solicitud del código de vinculación hasta que el socket inicia la conexión.
- Se evita solicitar el código después de detectar el cierre de la conexión.
- Se amplían los tiempos de conexión y mantenimiento del socket.
- Se corrige el logotipo de terminal para mostrar NOTHING completo.

### Notes
- La corrección del flujo de vinculación requiere una prueba real desde Termux.
- Nothing TSchool no está integrado en este proyecto.

## [26.1.0] — 2026-12-03

### Added
- Primera base ejecutable del producto principal Nothing.
- Interfaz de inicio ASCII NOTHING'S para terminal.
- Selección de vinculación por QR o código de 8 dígitos.
- Persistencia local de sesión con exclusión de Git.
- Arquitectura inicial modular para conexión, terminal y comandos.
- Comandos privados iniciales: `!help`, `!ping` y `!info`.
- Guía de instalación y ejecución en Termux.

### Security
- Sesiones y archivos de entorno excluidos del repositorio.
- Procesamiento inicial limitado a chats privados.
- Sin funciones de envío masivo.

### Notes
- Esta versión es el punto de partida ejecutable; no contiene todavía todas las funciones futuras de Nothing.
- Nothing TSchool no está integrado en este proyecto.
