# Nothing

**Nothing** es un ecosistema tecnológico dedicado al desarrollo de bots, herramientas digitales, automatizaciones y soluciones innovadoras. Combina inteligencia artificial con funciones propias y utilidades especializadas para ofrecer experiencias prácticas más allá de un chatbot convencional.

## Producto principal

**Nothing** es un bot de propósito general para conversaciones privadas y uso cotidiano. Incluye asistencia, herramientas, automatizaciones y utilidades; no depende exclusivamente de la IA.

**Nothing-AI** es la base tecnológica de inteligencia artificial que impulsa las capacidades de Nothing cuando son necesarias.

**Nothing TSchool** es un proyecto académico independiente, destinado a su propio entorno de grupos escolares. No forma parte de Nothing para chats privados.

## Separación de proyectos

Nothing no incorpora funciones, comandos, módulos, planes, permisos ni flujos propios de Nothing TSchool. Ambos proyectos mantienen sus núcleos, configuraciones, datos y ciclos de desarrollo separados.

## Nothing 26.1.0

Primera base ejecutable del producto principal.

- Interfaz de inicio ASCII para Termux y terminales compatibles.
- Vinculación de WhatsApp mediante código QR o código de 8 dígitos.
- Almacenamiento local de credenciales de sesión.
- Arquitectura modular para conexión, terminal y comandos.
- Comandos privados iniciales: `!help`, `!ping` y `!info`.
- Reconexión automática cuando la conexión se interrumpe.

## Instalación rápida en Termux

Requiere Node.js 20 o superior.

```bash
pkg update && pkg upgrade
pkg install nodejs-lts git
git clone https://github.com/imnotalexuno-maker/Nothing.git
cd Nothing
npm install
npm start
```

Consulta la [guía completa de instalación](docs/INSTALL.md).

## Comandos iniciales

| Comando | Función |
|---|---|
| `!help` | Muestra el menú |
| `!ping` | Comprueba que Nothing responde |
| `!info` | Muestra información del sistema |

La versión inicial procesa comandos únicamente en chats privados. No implementa envío masivo ni automatizaciones de contacto.

## Seguridad

La sesión de WhatsApp se guarda localmente en `session/`, que está excluida de Git. Nunca compartas ni publiques esa carpeta: contiene credenciales que permiten mantener la cuenta vinculada.

WhatsApp y sus marcas pertenecen a sus respectivos titulares. Este proyecto utiliza una biblioteca comunitaria no oficial y no está afiliado ni respaldado por WhatsApp. Úsalo únicamente con una cuenta que tengas autorización para vincular y respetando las condiciones de la plataforma.

## Versionado

Nothing utiliza el formato anual `AA.V.PP`. La versión inicial es `26.1.0`. Consulta [docs/VERSIONING.md](docs/VERSIONING.md).

## Documentación

- [Arquitectura](docs/ARCHITECTURE.md)
- [Ecosistema](docs/ECOSYSTEM.md)
- [Instalación en Termux](docs/INSTALL.md)
- [Versionado](docs/VERSIONING.md)
- [Hoja de ruta](docs/ROADMAP.md)
- [Contribuir](CONTRIBUTING.md)
- [Seguridad](SECURITY.md)
- [Changelog](CHANGELOG.md)

---

**NOTHING'S** — herramientas propias, automatización y tecnología útil.
