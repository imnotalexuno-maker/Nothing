# Política de versionado

Nothing utiliza versionado basado en el año calendario con el formato:

`AA.V.PP`

## Componentes

- **AA:** los dos últimos dígitos del año de lanzamiento.
- **V:** número secuencial de la versión principal dentro de ese año.
- **PP:** número de parche de dos dígitos, comenzando en `00`.

## Ejemplos

| Versión | Significado |
|---|---|
| `26.1.00` | Primera versión principal de 2026 |
| `26.1.01` | Primer parche de esa versión |
| `26.1.05` | Quinto parche de esa versión |
| `26.2.00` | Segunda versión principal de 2026 |
| `27.1.00` | Primera versión principal de 2027 |

## Reglas

1. El año cambia al iniciar el nuevo año calendario.
2. El contador de versiones principales comienza en `1` cada año.
3. Cada versión principal nueva reinicia el parche en `00`.
4. Las correcciones compatibles incrementan el parche.
5. Los cambios funcionales importantes pueden incrementar el número de versión principal.
6. No se reutilizan números de versión publicados.
7. El número de versión debe mantenerse consistente en etiquetas, releases y changelog.

Este esquema identifica versiones del producto Nothing. No implica que Nothing TSchool comparta código, lanzamientos o ciclos de publicación.
