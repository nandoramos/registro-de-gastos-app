# Biyuya — guía de marca

Biyuya es el nombre público de la app. El wordmark se dibuja **biyuya**, en minúsculas gruesas y redondeadas, con el punto naranja de la i. El símbolo es una billetera redondeada con dos tarjetas y broche naranja.

## Origen y fidelidad

Estos archivos son una **vectorización aproximada de los contornos** de la imagen aprobada en «Acceso al registro de gastos». Conservan el concepto y la composición; conservan los espacios de la imagen rasterizada, pero no son un original vectorial ni una fuente tipográfica identificada. Se eliminaron los degradados de la referencia y se aplicaron los valores hexadecimales aprobados. La aprobación del preview sigue pendiente antes de mergear a producción.

## Paleta exacta: Azul Atlántico

| Color | Valor | Uso de marca |
| --- | --- | --- |
| Azul petróleo | `#176B87` | Billetera sobre fondo claro |
| Mandarina | `#FFB454` | Tarjetas, broche y punto de la i |
| Azul nocturno | `#102C3C` | Letras sobre fondo claro, fondo de iconos |
| Blanco frío | `#F0F8FA` | Letras y billetera sobre fondo oscuro |

Variables disponibles en `src/app/globals.css`: `--brand-primary`, `--brand-accent`, `--brand-dark`, `--brand-light`. En el logo, usar solo colores planos: no añadir degradados, sombras, brillos ni contornos. La interfaz utiliza la dirección aprobada **Mandarina suave**, nocturna y cálida, definida abajo. No usar naranja como texto pequeño sobre fondo claro.

## Archivos

Todos los recursos están en `public/brand/` y los SVG tienen fondo transparente salvo los iconos de aplicación y favicon.

| Archivo | Uso |
| --- | --- |
| `logo-light.svg` | Marca horizontal en superficies claras, en piezas de marca claras |
| `logo-dark.svg` | Marca horizontal en superficies oscuras, como login y navegación privada |
| `isotype-light.svg`, `isotype-dark.svg` | Billetera independiente según fondo |
| `logo-monochrome.svg`, `isotype-monochrome.svg` | Una tinta azul nocturno sobre claro |
| `logo-monochrome-light.svg`, `isotype-monochrome-light.svg` | Una tinta blanco frío sobre oscuro |
| `app-icon.svg` | Maestro cuadrado opaco, fondo nocturno y margen para máscaras |
| `icon-192.png`, `icon-512.png` | Iconos PWA, 192 y 512 px, `any maskable` |
| `apple-touch-icon.png` | Icono opaco de 180 px para Apple |
| `favicon.svg` | Versión simplificada para pestañas pequeñas |

`src/app/favicon.ico` contiene tamaños 16, 32 y 48 px del favicon simplificado. El manifiesto está en `src/app/manifest.webmanifest`; los metadatos Apple y SVG se declaran en `src/app/layout.tsx`. El manifiesto no agrega modo sin conexión ni service worker; no se cachean datos privados.

## Proporciones, tamaño y accesibilidad

- Logo horizontal: relación **680:245**. Isotipo: **208:245**. Mantener relación de aspecto, no estirar ni recortar.
- Ancho mínimo recomendado: logo 120 px; isotipo 32 px. Por debajo de 32 px usar el favicon simplificado.
- Área de protección alrededor: al menos la altura del punto de la i (29 unidades del maestro horizontal), salvo el favicon y los iconos con margen propio.
- Elegir variante por el fondo del contenedor, no por la preferencia de tema del sistema. `AppLogo` recibe `variant="light"` o `variant="dark"`.
- Mantener `alt="Biyuya"` cuando la imagen identifica la app o da nombre al enlace de inicio. Usar `alt=""` solo si hay un nombre accesible equivalente junto a ella.
- No sustituir las letras por texto de una fuente parecida. El wordmark está resuelto con contornos vectorizados sin fuentes externas. La interfaz usa Trebuchet MS con fallback Arial/sans-serif; nunca se usa esa fuente para reconstruir el wordmark.
- No modificar formas, orden de tarjetas, separación entre letras, punto de la i ni combinación de colores sin revisar la identidad completa.

## Mantenimiento

Los contornos trazados de la referencia están en `scripts/brand-paths.json`; `scripts/generate-brand.mjs` aplica la paleta y exporta las variantes. Tras `npm ci`, ejecutar `node scripts/generate-brand.mjs` desde la raíz para regenerar SVG, PNG e ICO. Usa `sharp`, incluido en la instalación de Next.js, solo para rasterizar; no hay generación de imágenes en runtime. Revisar visualmente ambas variantes y el favicon a tamaño real antes de confirmar archivos.

No cambiar nombres técnicos, base de datos, rutas, credenciales OAuth ni configuración de sesión como parte de un cambio de marca. `appName` interno de autenticación conserva su valor anterior para evitar alterar el comportamiento de autenticación. El nombre/configuración de la pantalla de consentimiento Google se administra fuera del repositorio.


## Interfaz aprobada: Mandarina suave

- Fondo nocturno `#102C3C`, superficies y divisores petróleo `#176B87`, texto principal `#F0F8FA`.
- Mandarina `#FFB454` para selección activa de navegación, acciones principales y tarjeta UYU del inicio. Sobre mandarina, texto nocturno; sobre petróleo, texto claro. No usar mandarina para texto pequeño sobre petróleo (contraste insuficiente).
- Texto secundario `#D7E7ED`: matiz de apoyo derivado de la paleta; contraste mínimo 4,74:1 sobre petróleo y 11,43:1 sobre nocturno.
- Estados semánticos: éxito `#86EFAC`, error `#FFB4B4`, advertencia mandarina. Texto de estado sobre superficie nocturna; conservar etiquetas y signos además del color. Los indicadores puntuales de estado pueden usar estos colores sobre petróleo.
- Paneles redondeados de 24 px, controles de 12–16 px, acciones principales con forma de píldora. Sin degradados ni sombras decorativas. Las reglas de no alterar el logo siguen vigentes.
- Títulos con una pequeña marca lateral mandarina. Formularios principales con borde superior mandarina. Historial con números alineados y totalizadores petróleo.
- Sidebar izquierda de 256 px en escritorio, mismo orden y destinos. Debajo de 768 px se conserva el botón superior y el menú desplegable; Escape devuelve el foco al botón.
- Formularios con panel auxiliar apilan sus columnas por debajo de 1280 px para dejar espacio al contenido junto a la sidebar. No ocultar campos o acciones para resolver falta de espacio.
- Reutilizar tokens semánticos de `src/app/globals.css`, `Button`, `AppLogo` y `NavigationIcon`. No reintroducir colores stone/emerald/violet por pantalla.
- Logo oscuro en login y navegación. Las variantes claras y monocromas siguen disponibles para otros fondos.

El diseño está aprobado para implementación. El despliegue a producción continúa pendiente de revisión del preview. No se cambia la lógica financiera, la autenticación, los datos, los filtros ni los recorridos.
