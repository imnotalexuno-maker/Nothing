# Arquitectura conceptual

Este documento define límites y principios. No prescribe todavía un framework ni una implementación concreta.

## Capas

1. **Marca y productos:** identidad, objetivos, experiencia y políticas de cada producto.
2. **Servicios de Nothing-AI:** proveedores de modelos, gestión de contexto, procesamiento y capacidades de IA.
3. **Servicios compartidos opcionales:** utilidades técnicas reutilizables, integraciones y adaptadores.
4. **Adaptadores de plataforma:** conexión con WhatsApp u otras plataformas compatibles.
5. **Persistencia por producto:** almacenamiento, sesiones, preferencias y memoria con separación explícita.

## Límites de responsabilidad

### Nothing-AI
- Expone capacidades mediante contratos internos documentados.
- Centraliza la integración con proveedores de IA cuando sea conveniente.
- Gestiona errores, límites, observabilidad y configuración de proveedores.
- No debe asumir que todos los mensajes o funciones requieren IA.

### Nothing
- Controla su experiencia de uso general y sus herramientas.
- Decide cuándo invocar Nothing-AI y cuándo resolver una operación localmente.
- Mantiene su propia configuración, permisos y datos.

### Nothing TSchool
- Mantiene su flujo académico y experiencia orientada a grupos.
- Conserva su propio núcleo y ciclo de despliegue.
- Puede consumir servicios compartidos mediante interfaces estables, sin importar el núcleo de Nothing.

## Reglas técnicas

- Preferir módulos pequeños con responsabilidades explícitas.
- Definir contratos de entrada, salida y errores para servicios compartidos.
- No compartir memoria o sesiones entre usuarios, grupos o productos por defecto.
- Mantener secretos fuera del repositorio; utilizar variables de entorno y ejemplos sin credenciales.
- Validar permisos en el servidor, no solo en la interfaz o el comando.
- Aplicar límites de uso, manejo de errores y registros sin datos sensibles.
- Añadir pruebas para lógica crítica y cambios de comportamiento.
- Documentar cambios incompatibles y procedimientos de migración.

## Flujo conceptual

`Producto → contrato de servicio → capacidad compartida (si aplica)`

Si una función no necesita IA, el producto puede ejecutarla directamente con su módulo correspondiente.
