# Obsidia 0.6.3: notas de la versión

Fecha: 2026-12-16

## Cambios

Se corrigen dos fallos del launcher: la paginación del catálogo de modpacks se quedaba en la página 3 y no avanzaba a la 4, y al hacer más pequeña la ventana los botones de minimizar, maximizar y cerrar podían desaparecer. La paginación ahora avanza correctamente y los controles de ventana se mantienen visibles también en ventanas pequeñas.

### Paginación

- Se usan claves únicas para los elementos de elipsis, evitando el error `each_key_duplicate` que congelaba la página.
- La búsqueda respeta el límite de 10.000 resultados de Modrinth y ajusta el total para que Anterior/Siguiente y los números de página funcionen de extremo a extremo.
- Se deduplica dentro de cada página sin perder el conteo real.

### Ventana

- Los botones de ventana se posicionan de forma absoluta en la esquina superior derecha, así no se recortan cuando el contenido no cabe.
- Se ajustan los puntos de responsividad para ocultar secundarios (indicador de partida, botón de skin) antes de dejar sin espacio a los controles.
- Se mantienen visibles en el tamaño mínimo 940×600.

## Compatibilidad

- Los ajustes guardados siguen valiendo.
- Los modpacks ya instalados funcionan igual.
- Sin cambios en instancias, sesión ni datos del usuario.