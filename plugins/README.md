# Plugins de Nothing

Crea archivos JavaScript en esta carpeta y exporta una función register(api).
El objeto api expone registerCommand y config.

Ejemplo:

    export function register(api) {
      api.registerCommand({
        name: 'hello',
        category: 'Plugins',
        description: 'Ejemplo.',
        async execute() { return 'Hola desde un plugin.'; }
      });
    }

ADVERTENCIA: los plugins ejecutan código Node.js con los permisos del proceso.
Instala únicamente código de confianza. Esta versión no ofrece sandbox.
