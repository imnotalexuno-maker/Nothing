# Arquitectura conceptual de Nothing

Este documento define límites y principios. No prescribe todavía un framework ni una implementación concreta.

## Capas

1. **Producto Nothing:** experiencia, comandos, permisos y herramientas para conversaciones privadas.
2. **Servicios de Nothing-AI:** proveedores de modelos, gestión de contexto, procesamiento y capacidades de IA.
3. **Servicios internos de Nothing:** utilidades técnicas, automatizaciones e integraciones propias.
4. **Adaptadores de plataforma:** conexión con WhatsApp u otras plataformas compatibles.
5. **Persistencia de Nothing:** almacenamiento, sesiones, preferencias y memoria privada con separación explícita por usuario.

## Límites de responsabilidad

### Nothing

- Controla su experiencia de uso general en chats privados.
- Administra sus propios comandos, herramientas, permisos y automatizaciones.
- Decide cuándo invocar Nothing-AI y cuándo resolver una operación localmente.
- Mantiene su propia configuración, sesiones, memoria y datos.
- No carga ni ejecuta funciones, comandos, planes, permisos o flujos de Nothing TSchool.

### Nothing-AI

- Expone capacidades mediante contratos internos documentados.
- Centraliza la integración con proveedores de IA cuando sea conveniente.
- Gestiona errores, límites, observabilidad y configuración de proveedores.
- No debe asumir que todos los mensajes o funciones requieren IA.
- No debe introducir dependencias académicas de TSchool en Nothing.

## Exclusión arquitectónica de TSchool

Nothing TSchool es un proyecto independiente y queda fuera del runtime de Nothing para chats privados. No se importará su núcleo, configuración, base de datos, memoria, comandos, planes ni lógica de grupos. Una posible biblioteca compartida en el futuro deberá ser genérica, estar documentada y no incorporar comportamiento específico de TSchool.

## Reglas técnicas

- Preferir módulos pequeños con responsabilidades explícitas.
- Definir contratos de entrada, salida y errores para servicios internos.
- No compartir memoria o sesiones entre usuarios por defecto.
- Mantener secretos fuera del repositorio; utilizar variables de entorno y ejemplos sin credenciales.
- Validar permisos en el servidor, no solo en la interfaz o el comando.
- Aplicar límites de uso, manejo de errores y registros sin datos sensibles.
- Añadir pruebas para lógica crítica y cambios de comportamiento.
- Documentar cambios incompatibles y procedimientos de migración.

## Flujo conceptual

`Chat privado → núcleo de Nothing → módulo interno o servicio de Nothing-AI (si aplica)`

Si una función no necesita IA, Nothing puede ejecutarla directamente con su módulo correspondiente.
