# Changelog

Los cambios notables de Nothing se documentan aquí.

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
