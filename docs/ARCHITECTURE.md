# Arquitectura de Nothing

## Principio de diseño
Nothing es un runtime modular para conversaciones privadas. Resuelve localmente lo que no requiere IA y delega a Nothing-AI solo las capacidades que necesiten modelos externos.

## Capas
1. Adapter WhatsApp: autenticación, eventos y transporte. Por defecto es directo (Baileys en el mismo proceso, con menú Código/QR); el conector Go/whatsmeow es opcional.
2. Runtime: ciclo de vida, límites de mensajes y separación de chats privados.
3. Command Registry: comandos, alias, prefijos, permisos y ejecución.
4. Plugin Loader: extensiones locales con contrato register(api).
5. Services: diagnóstico, persistencia, automatizaciones y futuros adaptadores.
6. Nothing-AI: interfaz futura para proveedores, contexto y límites de uso.

## Multi-prefijo
- Lista global configurable por BOT_PREFIXES.
- Preferencias de prefijos por chat.
- Máximo de ocho prefijos por chat y tres caracteres por prefijo.
- Parser centralizado; los comandos no implementan su propio reconocimiento.

## Persistencia
Los datos locales se almacenan bajo data/ y se indexan por identificador de chat. Las notas se crean solo cuando el usuario invoca remember y pueden consultarse o borrarse mediante recall y forget. Las credenciales se mantienen en session-v2/ y nunca se comparten con TSchool.

## Plugins
Un plugin exporta register(api) y registra comandos. Los plugins se ejecutan con los permisos del proceso Node.js; no hay sandbox en esta versión. Por ello solo deben instalarse extensiones de confianza.

## Seguridad
- Límite de ejecución: chats privados; los grupos se descartan en el runtime.
- No imprimir códigos de vinculación ni credenciales en logs.
- Límite de frecuencia por comando y usuario.
- Persistencia local con escritura temporal y renombrado atómico.
- Las claves de proveedores IA no se incluyen en el repositorio.
- La IA no recibe mensajes hasta implementar un adaptador explícito.

## Separación de productos
Nothing no importa el runtime, comandos, datos, planes ni configuración de Nothing TSchool. TSchool conserva su ciclo de desarrollo, autenticación y operación de grupos por separado.

## Próximas capas
- Adaptadores de IA intercambiables con límites, timeout y fallback.
- Motor de tareas programadas persistentes.
- Sistema de permisos granular con roles configurables.
- Pruebas de integración del transporte y simulación de reconexiones.
- Telemetría local con exportación voluntaria y sin contenido de mensajes.
