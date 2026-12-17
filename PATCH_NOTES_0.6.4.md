# Obsidia 0.6.4: notas de la versión

Fecha: 2026-12-16

## Cambios

Se añade la página de detalle de los modpacks de Modrinth: al dar click a un pack en Descubrir se abre su ficha con descripción, versiones, galería y autores. La instalación ahora se ejecuta en segundo plano y muestra el progreso en la barra superior, así puedes seguir usando el launcher mientras descarga.

### Página de modpacks

- Nueva vista de detalle con descripción, tabla de versiones (release/beta/alpha), galería con visor ampliado y autores con avatar.
- Enlaces a Modrinth, código, errores y wiki, además de la vuelta a Descubrir.
- Los packs de la comunidad se siguen instalando por código; esta página aplica a los packs de Modrinth.

### Instalación en segundo plano

- Al confirmar la instalación se cierra el modal y la descarga sigue en paralelo; la barra superior muestra el nombre, el porcentaje y una barra de progreso.
- Una sola instalación a la vez: si intentas otra, el launcher avisa de que ya hay una en curso.
- Al terminar se muestra un aviso con la opción de abrir la nueva instancia.

### Backend

- Nuevos comandos `modrinth_project` y `modrinth_project_members` para la ficha y los autores.
- Las versiones incluyen descargas y changelog cuando Modrinth los envía.
- El evento final de instalación incluye el token de la instalación para que el indicador se actualice correctamente.

## Compatibilidad

- No se modifican instancias, sesiones ni datos existentes.
- Los modpacks ya instalados siguen funcionando igual.