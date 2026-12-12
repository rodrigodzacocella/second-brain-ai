# Publicar la guía para el enlace de Instagram

La entrada para el usuario es [la guía de instalación](index.html). Son cuatro pasos con enlaces a los proveedores. Cada persona abre sus cuentas y despliega su propio Worker. La guía contiene HTML, CSS, JavaScript, fuentes locales y un atajo firmado. Puedes alojarla como archivos estáticos. El móvil sigue utilizando la API de OpenAI aunque el usuario carezca de una suscripción a ChatGPT.

## Preparación única del distribuidor

1. Revisa el repositorio y acepta su publicación cuando decidas distribuirlo. El despliegue oficial de Cloudflare necesita una URL pública del código. En la copia local se explica esta condición en el paso de Cloudflare.
2. En un repositorio público de proyecto en GitHub (por ejemplo, un repositorio llamado segundo-cerebro), entra en **Settings → Pages → Deploy from a branch**. Elige la rama de la versión revisada y la carpeta **/docs**. Guarda. El sitio funciona directamente con los archivos del repositorio. Estos ajustes se pueden gestionar en el navegador de un iPhone con permisos de administrador. [Configurar GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. En una dirección de proyecto de la forma `https://CUENTA.github.io/REPOSITORIO/`, la guía deduce automáticamente el repositorio público y construye el botón oficial de Cloudflare. Para un dominio propio, GitLab o una web de usuario en la raíz de github.io, introduce la dirección pública de tu repositorio en `repositorio` dentro de [enlaces.js](guia/enlaces.js). Es un ajuste del distribuidor que puedes editar desde el navegador. Si eliges otro alojamiento, conserva la estructura de la carpeta docs y activa HTTPS.
4. Si tienes una plantilla pública duplicable, añade su dirección limpia en `plantillaNotion`. Si tienes un enlace de iCloud del atajo limpio, añádelo en `atajoICloud`. Ambos son opcionales. La alternativa incluida es una página privada de Notion inicializada por voz y la descarga de Jarvis.shortcut. Evita parámetros de seguimiento en tus enlaces. Tras modificar o renovar el atajo original, actualiza también la copia en **docs/guia/Jarvis.shortcut**.
5. Abre la URL HTTPS publicada desde otra cuenta y prueba el recorrido con un iPhone real. Verifica que el destino del botón sea el proyecto correcto, que Cloudflare cree la instancia en la cuenta del instalador y que el atajo registre una tarea. Copia la dirección de **la guía** en el campo Enlace de la biografía de Instagram.

Cada persona autoriza a Cloudflare a crear una copia en su cuenta GitHub o GitLab. Este requisito pertenece al botón oficial. La instalación evita editar el repositorio, instalar herramientas o teclear comandos. En los servicios externos pueden aparecer verificaciones de identidad, permisos de administrador o controles de pago. [Despliegue en un clic](https://developers.cloudflare.com/workers/platform/deploy-buttons/)

## Qué está automatizado y quién autoriza qué

| Servicio | Qué resuelve el flujo | Intervención del usuario |
|---|---|---|
| Notion | El servidor descubre la página «Segundo cerebro», inicializa el panel y sus vistas y reconoce las bases habilitadas | El propietario del espacio crea la conexión interna, copia su secreto y concede acceso a la página. La duplicación de una plantilla también requiere su aceptación. |
| OpenAI | El Worker ya incluye el modelo y parámetros iniciales | La persona crea su propia clave de API y configura saldo o facturación en su organización. |
| Cloudflare | Su botón copia el código, construye, despliega y aprovisiona los recursos declarados. La guía puede generar por gesto explícito un token aleatorio de 48 caracteres con Web Crypto y copiarlo al portapapeles | Autoriza su proveedor Git, introduce los tres secretos en Cloudflare y conserva la URL de su Worker. Si el portapapeles está restringido, puede generar el token con su gestor de contraseñas. |
| Siri | El atajo incluye el flujo de voz, preguntas de importación y comunicación con el backend | Acepta añadir el atajo y los permisos iniciales. Introduce su URL y token personal. La orden «Preparar mi panel» completa la configuración de su Notion. |

**OAuth y claves.** El flujo de Notion para conexiones OAuth usa una aplicación registrada, redirecciones y un secreto de cliente para el intercambio de código. Un secreto compartido incluido en JavaScript sería visible para cualquier visitante. Una aplicación OAuth propia por instalador también exigiría registrar redirecciones y credenciales. La conexión interna proporciona un secreto individual y acceso limitado a la página elegida. Cloudflare gestiona la autorización a GitHub/GitLab en su propio asistente. Para OpenAI se utiliza la clave de la plataforma API; una sesión de ChatGPT no concede crédito ni sustituye esa clave. Apple distribuye atajos con confirmación y preguntas de importación. [Autorización de Notion](https://developers.notion.com/guides/authorization/overview) · [Conexión interna](https://developers.notion.com/guides/connections-and-tokens/internal-connections) · [Facturación OpenAI](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform) · [Preguntas de importación](https://support.apple.com/guide/shortcuts/apdf330fd3a0/ios)

**Privacidad.** El código de la guía guarda exclusivamente cuatro marcas de progreso en el almacenamiento local de Safari. Puedes borrarlas en «Qué guarda esta guía». El token generado existe brevemente en memoria y se copia al portapapeles a petición del usuario. La guía no pide el token de Notion, la clave de OpenAI, la URL privada del Worker ni acceso a las cuentas. El navegador abre los proveedores en pestañas independientes. Una política de seguridad bloquea conexiones de scripts y envíos de formularios. Las fuentes y demás recursos se sirven desde el propio alojamiento. El proveedor de alojamiento puede procesar los datos técnicos habituales de una visita, como la dirección IP.

## Safari en iPhone

| Comprobación | Estado |
|---|---|
| Navegación, despliegue y facturación | Cloudflare documenta el botón y la configuración de secretos mediante navegador. Notion y OpenAI documentan sus portales y los permisos manuales. Las pantallas externas, su autenticación y pago completos quedan pendientes de ensayo con cuentas reales en iOS. |
| Página de instalación | Verificada con WebKit nativo de macOS a 320, 375, 390, 430, 768 y 1280 píxeles de ancho. Se comprobaron desbordes, cambio de paso, persistencia al recargar, modo oscuro, reinicio de progreso, estado previo a publicación y ausencia de peticiones a terceros al cargar. Esta prueba utiliza el motor de WebKit de escritorio y ventanas redimensionadas. |
| Instagram | La guía muestra un aviso cuando detecta Instagram y ofrece las mismas instrucciones en Ayuda. El salto real entre Instagram, Safari y las pestañas de los proveedores depende de la versión instalada. |
| Atajos y Siri | El archivo firmado se sirve desde la guía y se puede sustituir por iCloud. Apple documenta la importación en iPhone. La descarga, permisos, primera captura y posterior ejecución con el iPhone bloqueado requieren verificación física. |
| Ordenador | Ningún paso del recorrido previsto del instalador exige un ordenador. Crear una nueva versión con el generador y firmador incluido es tarea del mantenedor en macOS. El atajo existente también puede compartirse por iCloud desde iPhone. |
| ChatGPT Work | Acompañamiento opcional con un texto que puedes copiar. Work en web y móvil depende del plan y del espacio de trabajo. El flujo principal solo usa la página y los proveedores. [Disponibilidad de Work](https://help.openai.com/en/articles/20001275-chatgpt-work-and-codex) |

### Ensayo físico antes del vídeo

- [ ] Empezar desde el perfil de Instagram. Abrir la guía en Safari y volver a ella tras autorizar cada proveedor.
- [ ] En un espacio personal, crear o duplicar la página, conectar la integración y comprobar selección y copia de la clave. En un espacio administrado debe actuar su propietario.
- [ ] Con una cuenta sin suscripción a ChatGPT, configurar la API de OpenAI y completar la verificación de facturación que solicite el proveedor.
- [ ] Enviar el token generado al gestor de contraseñas. Cerrar y volver a la guía. Comprobar que solo se recupera el progreso.
- [ ] Pulsar el botón del repositorio definitivo, autorizar la copia en otra cuenta, desplegar y abrir /health. Si un portal oculta controles, probar «Solicitar sitio web de escritorio» desde el menú de página de Safari. Si un paso sigue bloqueado, registrar versión de iOS, proveedor y pantalla concreta. [Ajustes de Safari](https://support.apple.com/guide/iphone/iphb3100d149/ios)
- [ ] Abrir el enlace de iCloud o descargar el archivo firmado, comprobar ambas preguntas de importación y conceder los permisos iniciales.
- [ ] Confirmar por voz «Preparar mi panel», crear una tarea, ver su fecha en Notion y consultarla. Repetir con el iPhone bloqueado y los auriculares emparejados. [Protocolo de voz](SIRI.md)
- [ ] Registrar tiempo real, modelo de iPhone y versiones del sistema, sin grabar claves, cuentas o números de tarjeta.
