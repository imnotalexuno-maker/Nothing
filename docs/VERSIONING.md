# Política de versionado

Nothing utiliza versionado basado en el año calendario con el formato:

`AA.V.PP`

## Componentes

- **AA:** los dos últimos dígitos del año de lanzamiento.
- **V:** número secuencial de la versión principal dentro del año.
- **PP:** número de parche. La versión inicial utiliza `0`; los parches del 1 al 9 se escriben con dos dígitos.

## Ejemplos

| Versión | Significado |
|---|---|
| `26.1.0` | Primera versión principal de 2026, lanzamiento inicial |
| `26.1.01` | Primer parche |
| `26.1.05` | Quinto parche |
| `26.1.10` | Décimo parche |
| `26.2.0` | Segunda versión principal de 2026 |
| `27.1.0` | Primera versión principal de 2027 |

## Reglas

1. El año cambia al iniciar el nuevo año calendario.
2. El contador de versiones principales comienza en `1` cada año.
3. Cada versión principal nueva reinicia el parche en `0`.
4. Las correcciones compatibles incrementan el parche.
5. Los cambios funcionales importantes pueden incrementar el número de versión principal.
6. No se reutilizan números de versión publicados.
7. El número de versión debe mantenerse consistente en `package.json`, etiquetas, releases y changelog.

Este esquema identifica versiones del producto Nothing. No implica que Nothing TSchool comparta código, lanzamientos o ciclos de publicación.
