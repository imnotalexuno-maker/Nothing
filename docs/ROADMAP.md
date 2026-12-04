# Hoja de ruta de Nothing

La hoja de ruta es orientativa. Las fases se consideran completas cuando existe documentación y validación verificable, no solo código escrito.

## Fase 1 — Identidad y fundamentos
- [x] Definir Nothing como marca principal.
- [x] Definir Nothing-AI como base tecnológica.
- [x] Definir Nothing como producto general para chats privados.
- [x] Excluir las funciones y los flujos de Nothing TSchool del producto Nothing.
- [x] Establecer límites de independencia entre proyectos.
- [x] Definir el formato de versionado anual `AA.V.PP`.
- [x] Crear una base ejecutable para Termux con menú de vinculación.
- [ ] Definir identidad visual y lineamientos de marca.

## Fase 2 — Núcleo de Nothing
- [x] Crear estructura modular inicial.
- [x] Añadir conexión de WhatsApp por QR y código de vinculación.
- [x] Añadir persistencia local de sesión.
- [x] Añadir comandos privados básicos.
- [x] Esperar el evento QR antes de solicitar el código de vinculación.
- [x] Limitar reconexiones automáticas y aplicar espera progresiva.
- [x] Mostrar la versión real del producto en el comando de información.
- [ ] Añadir pruebas automatizadas de conexión y reconexión.
- [ ] Verificar compatibilidad en dispositivos Termux de distintas arquitecturas.
- [ ] Inventariar y priorizar herramientas propias de Nothing.
- [ ] Definir permisos y configuración ampliada.

## Fase 3 — Plataforma Nothing-AI
- [ ] Documentar contratos de los servicios de IA.
- [ ] Definir proveedores, fallback, límites y observabilidad.
- [ ] Especificar memoria y retención de datos con controles claros.
- [ ] Añadir pruebas de integración sin exponer credenciales.

## Fase 4 — Lanzamiento y mantenimiento
- [ ] Preparar CI y validaciones automáticas.
- [ ] Publicar changelog siguiendo `AA.V.PP`.
- [ ] Documentar soporte, seguridad y proceso de incidencias.

## Criterios para aceptar una función

Una función debe tener propósito definido, permisos claros, manejo de errores, documentación mínima y pruebas proporcionales al riesgo. No se considera terminada si depende de secretos incrustados o de accesos no autorizados. Toda función debe pertenecer al alcance de Nothing para chats privados y no introducir módulos o flujos de Nothing TSchool.
