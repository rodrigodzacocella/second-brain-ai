# Instalar tu segundo cerebro

**Desde el iPhone, sigue la [instalación guiada](docs/index.html).** Los enlaces te llevan a tus propias cuentas. Puedes completar la ruta prevista en Safari, con tus credenciales y la facturación de la API de OpenAI. ChatGPT Work es una opción de acompañamiento para quienes ya tienen acceso.

Necesitas un iPhone con Siri y Atajos, acceso a internet y cuentas personales de Notion, OpenAI Platform, GitHub y Cloudflare. Puedes hacer los primeros pasos desde un ordenador. Prepara un gestor de contraseñas para guardar tres valores. Una **clave** o **token** es una contraseña para comunicar servicios. El **backend** es el pequeño programa que se ejecuta en tu cuenta de Cloudflare. Sus ajustes se llaman **variables de entorno**.

## 1. Prepara una página privada

1. Entra en Notion y selecciona tu espacio personal. En la sección privada de la barra lateral, pulsa **Nueva página**. Llámala exactamente **Segundo cerebro**. Déjala vacía. [Abrir Notion](https://www.notion.so/)
2. Si el distribuidor ya ofrece una plantilla, abre su enlace y pulsa **Duplicar**. Elige tu espacio y cambia el nombre de la copia a **Segundo cerebro**. Utiliza una sola de las dos vías. [Duplicar páginas](https://www.notion.com/help/duplicate-public-pages)
3. Conserva la página privada. La instalación encontrará su nombre y sus secciones. Si prefieres otro nombre, copia el enlace desde **Compartir → Copiar enlace** para el ajuste opcional NOTION_PAGE.

## 2. Dale permiso al asistente en Notion

1. Abre el portal de integraciones con la misma cuenta que creó la página. Elige **Nueva integración** o **New connection** en tu espacio y elige **API token**. Asígnale el nombre **Mi segundo cerebro**. [Portal de Notion](https://app.notion.com/developers/connections)
2. En **Capabilities**, activa lectura, inserción y actualización de contenido. Deja desactivados comentarios y acceso a información de usuarios. Copia el secreto de la integración interna y guárdalo como **NOTION_TOKEN**.
3. En **Access / Acceso** selecciona la página privada **Segundo cerebro**. También puedes abrir la página, pulsar **··· → Conexiones → Añadir conexión** y elegir **Mi segundo cerebro**. Sus bases hijas heredarán el acceso. [Permisos de conexiones](https://developers.notion.com/reference/capabilities)

## 3. Consigue la clave de OpenAI

1. Entra en la plataforma de desarrollo, crea un proyecto llamado **Segundo cerebro** y selecciónalo. La suscripción de ChatGPT se gestiona por separado. [OpenAI Platform](https://platform.openai.com/)
2. En **Billing**, añade tu método de pago y saldo. Para empezar con prepago, revisa el mínimo que te muestra la cuenta y desactiva la recarga automática si quieres controlar cada recarga. [Abrir facturación](https://platform.openai.com/settings/organization/billing/overview)
3. En **API keys → Create new secret key**, crea la clave dentro de ese proyecto. Copia el valor una vez y guárdalo como **OPENAI_API_KEY**. En **Limits** fija un presupuesto y el límite efectivo si aparece en tu cuenta. [Crear clave](https://platform.openai.com/api-keys) · [Guía de costes](docs/COSTES.md)

## 4. Crea el token del atajo

En tu gestor de contraseñas crea una entrada llamada **Segundo cerebro · acceso personal**. Usa su generador para crear una contraseña aleatoria de 40 letras y números. Guárdala como **ASSISTANT_TOKEN**. La pegarás en Cloudflare y en tu propio atajo. Quien tenga el atajo configurado podrá ver este token.

## 5. Despliega tu servidor

1. Abre una cuenta gratuita de GitHub y otra de Cloudflare, o inicia sesión. Verifica los correos que te pidan. Cloudflare anuncia Workers Free sin tarjeta y proporciona un dominio gratuito. [GitHub](https://github.com/signup) · [Cloudflare](https://dash.cloudflare.com/sign-up) · [Workers Free](https://www.cloudflare.com/products/workers/)
2. En la distribución pública, pulsa **Desplegar en mi Cloudflare** en el paso 3 de la guía móvil. Conecta tu GitHub, autoriza acceso a la copia del proyecto y revisa la cuenta de destino. Cloudflare crea el repositorio en tu cuenta y prepara el servidor. El enlace se completa cuando el mantenedor conoce la dirección pública. [Funcionamiento del botón](https://developers.cloudflare.com/workers/platform/deploy-buttons/)
3. En los campos secretos pega **NOTION_TOKEN**, **OPENAI_API_KEY** y **ASSISTANT_TOKEN**. Elige tu zona horaria si difiere de Madrid. Mantén los demás valores iniciales. Pulsa **Create and deploy**. Si la pantalla omite los secretos, ve al Worker que acaba de crearse, **Settings → Variables and Secrets → Add → Secret**, introduce cada nombre y valor y pulsa **Deploy**.
4. Abre **Workers & Pages → tu Worker → Settings → Domains & Routes**. Copia la dirección HTTPS que termina en **workers.dev**, sin barra al final. Si Cloudflare te pide elegir tu subdominio personal, escribe un nombre disponible y guarda.
5. Pega esa dirección en el navegador y añade **/health** al final. Deberías ver `{"status":"ok"}`. Esto comprueba el servidor. La orden del paso 7 comprobará Notion y la captura siguiente comprobará OpenAI.

### Si estás revisando el proyecto antes de publicarlo

Puedes ensayar en un repositorio **privado** tuyo. En GitHub, crea un repositorio vacío y usa **Add file → Upload files** para subir los archivos distribuidos, incluidas las carpetas src y el archivo de bloqueo. Omite node_modules, .git, dist, .wrangler y cualquier archivo con valores personales. En Cloudflare selecciona **Workers & Pages → Create → Import a repository**, conecta esa copia, conserva la raíz, deja vacío el comando de compilación y usa **npx wrangler deploy** como comando de despliegue. Añade los tres secretos en los ajustes del Worker tras desplegarlo y continúa en el paso 5.4. Esta vía permite ensayar en privado sin activar el botón público. [Guía del panel de Cloudflare](https://developers.cloudflare.com/workers/get-started/dashboard/)

## 6. Instala el atajo

1. Desde el iPhone abre el archivo firmado **Jarvis.shortcut** en Archivos y pulsa **Añadir atajo**. En GitHub puedes abrir el archivo y pulsar **Download raw file** para guardarlo. Si el distribuidor facilita un enlace de iCloud, ábrelo y pulsa **Obtener atajo**. [Archivo firmado](atajo/Jarvis.shortcut)
2. Pega la dirección HTTPS de tu Worker con `/v1/commands` al final. El botón «Preparar y copiar» de la guía pública lo añade por ti. En la segunda pregunta pega **ASSISTANT_TOKEN**. Si Atajos omite las preguntas, pega la dirección en **Obtener contenido de URL** y la contraseña en el primer bloque **Texto**.
3. Para elegir otro nombre, mantén pulsado el atajo, selecciona **Renombrar** y escribe, por ejemplo, **Atlas**. La invocación será «Oye Siri, Atlas». En Ajustes configura Siri, idioma y **Permitir Siri con el dispositivo bloqueado**. [Ajustes de Siri](https://support.apple.com/guide/iphone/iphc28624b81abc/ios)

## 7. Prepara el panel y haz una captura

1. Con el iPhone desbloqueado, invoca el atajo. Cuando pregunte qué necesitas, di **«Preparar mi panel»**. Autoriza la conexión a **tu dominio** y los permisos de voz o dictado que solicite iOS. Si se interrumpe la preparación, comprueba los permisos y repite la misma orden. El inicializador comprueba los nombres de las bases y vistas antes de crearlas.
2. En Notion, abre Segundo cerebro. Deberías ver las siete secciones y la memoria técnica. En Tareas, cambia entre Tablero, Hoy y Próximas.
3. Di «Apunta que mañana tengo que llamar a Carlos». Comprueba en Notion el título, el estado pendiente y la fecha local. Después pregunta «¿Qué tareas tengo pendientes para mañana?».
4. Conecta tus auriculares, bloquea el teléfono, guárdalo en el bolsillo y repite la prueba con un título distinto. Si Siri solicita desbloquear, sigue la guía de pruebas para identificar en qué acción sucede. [Guía de voz](docs/SIRI.md)

## Qué valores se configuran

Los tres secretos van en **Variables and Secrets** del Worker. Los ajustes opcionales de texto se introducen durante el despliegue. Si cambias los valores desde el panel, compruébalos tras la siguiente actualización del código.

| Variable | Para qué sirve | Obligatoria | Origen | Ejemplo ficticio | Generación |
|---|---|---|---|---|---|
| OPENAI_API_KEY | Interpretar y resumir | Sí | Proyecto en OpenAI Platform | sk-proj-ejemplo-invalido | OpenAI la genera |
| NOTION_TOKEN | Leer y escribir en la página conectada | Sí | Conexión interna de Notion | ntn_ejemplo_invalido | Notion lo genera |
| ASSISTANT_TOKEN | Autorizar el atajo y firmar la memoria | Sí | Gestor de contraseñas | VALOR-FICTICIO-USAR-EL-GENERADOR | Generador local de contraseñas, mínimo 32 caracteres |
| NOTION_PAGE | Fijar una página con nombre personalizado o resolver dos copias | Opcional | Copiar enlace de la página raíz | https://www.notion.so/123456781234123412341234567890ab | Se descubre por nombre al omitirla |
| TIMEZONE | Interpretar días relativos | Opcional | Zona IANA de tu residencia | America/Bogota | Inicial Europe/Madrid |
| LANGUAGE | Idioma de interpretación, preguntas del modelo y resúmenes | Opcional | Código de tu idioma | es | Inicial es. Las confirmaciones fijas de esta versión están en español |
| OPENAI_MODEL | Modelo de texto con herramientas en Responses | Opcional | Modelos habilitados en tu proyecto | gpt-5.6-luna | Valor inicial incluido |

## Checklist rápida

- [ ] Mi página privada está conectada a mi integración interna.
- [ ] Mi proyecto de OpenAI tiene saldo y un control de gasto.
- [ ] Mi Worker responde en /health y tiene los tres secretos.
- [ ] Mi atajo usa mi URL y mi token personal.
- [ ] Puedo ver mi primera tarea en Notion y recuperarla por voz.
- [ ] He comprobado mi combinación de iPhone, versión de iOS y auriculares.

## Actualizar

El botón crea una copia independiente en tu cuenta de GitHub. Cuando haya una versión nueva, abre la publicación del proyecto y revisa sus cambios e instrucciones de migración. Para una copia creada como fork, usa **Sync fork → Update branch** desde GitHub. Si Cloudflare creó un repositorio independiente, descarga el ZIP de la nueva versión y usa **Add file → Upload files** en tu copia para reemplazar los archivos de la distribución. Si la publicación retira archivos, elimínalos de tu copia según sus notas. Conserva tus ajustes opcionales antes de sustituir la configuración. El despliegue conectado se ejecuta tras guardar los cambios. Verifica /health, una captura y una consulta. Para volver a una versión usa **Workers → Deployments → Rollback**. Una reversión del servidor conserva las modificaciones ya hechas en Notion.
