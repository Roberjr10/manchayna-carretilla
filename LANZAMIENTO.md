# Lanzamiento en manchayna.es (principio de diciembre)

Pasos para sustituir la web de WordPress por esta. En orden.

## Antes de tocar nada
- [ ] **Copia de seguridad del WordPress actual**: exporta la base de datos y la carpeta
      `wp-content/uploads`. Las fotos de la web nueva ya están guardadas aquí
      (`shared/img/menu/`), pero puede haber más material que interese conservar.
- [ ] Anota en qué URLs está posicionada la web actual (Search Console o Analytics).
      Las más visitadas deberían seguir existiendo o redirigir.
- [ ] Comprueba quién gestiona el dominio y dónde están los DNS.

## Estructura (recomendado hacerlo antes de publicar)
HECHO (13/12/2026): las páginas ya están en la raíz. `carretilla-v2/` solo redirige
a las nuevas direcciones de la vista previa. Equivalencias:

| Ahora | Al publicar |
|---|---|
| manchayna.es/carretilla-v2/ | manchayna.es/ |
| manchayna.es/carretilla-v2/carta.html | manchayna.es/carta/ |
| manchayna.es/carretilla-v2/crea-tu-burger.html | manchayna.es/crea-tu-burger/ |

Legales: `/aviso-legal/`, `/privacidad/`, `/cookies/`. CSS y JS de la web en `shared/`.

## Cambios obligatorios en el código antes de publicar
- [ ] **Quitar el bloqueo a Google**: borrar `<meta name="robots" content="noindex, nofollow">`
      de las tres páginas. Mientras esté puesto, Google no indexa nada.
- [ ] **Direcciones absolutas**: `og:image` y el campo `image` de la ficha de restaurante
      apuntan hoy a `roberjr10.github.io`. Cambiar a `https://manchayna.es/...`.
- [ ] Añadir `<link rel="canonical">` en cada página con su dirección definitiva.
- [ ] Revisar `robots.txt` y `sitemap.xml` (ya preparados en la raíz del repo).

## Publicación
- [ ] Apuntar el dominio a GitHub Pages (registro A/CNAME) y crear el archivo `CNAME`
      con `manchayna.es`.
- [ ] Activar HTTPS en GitHub Pages.
- [ ] Comprobar que `manchayna.es` y `www.manchayna.es` llevan al mismo sitio.

## Justo después
- [ ] Dar de alta la web en **Google Search Console** y enviar el `sitemap.xml`.
- [ ] Actualizar el enlace de la web en la **ficha de Google Business**, en Instagram
      y en Facebook.
- [ ] Revisar que en la ficha de Google coinciden dirección, teléfono y horario
      con los de la web (Google compara y penaliza si no cuadran).
- [ ] Probar un pedido real de principio a fin desde un móvil.

## Pendiente de datos vuestros
- [x] La salsa que en el configurador aparecía como **«????»**: es la salsa de aceitunas.
- [ ] Fecha de fin de la promoción de «Crea tu propia Manchayna», si se quiere avisar.
- [ ] Zona de reparto y coste del envío, si queréis que salgan escritos en la web.
      Ahora mismo dice que se confirman por WhatsApp.
- [ ] El póster que circula pone 6,00 € de base y la web dice 10,00 €. Conviene
      retirar o corregir el póster.
