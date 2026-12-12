# Arquitectura y contrato de la API

Un Worker público autentica y valida la orden. Un Durable Object con nombre fijo por despliegue atiende las órdenes de esa persona en secuencia. Así dos clientes que hablan a la vez evitan sobrescribir una serie desde la misma versión. La coordinación y la caché viven en memoria y pueden desaparecer. El código nunca llama al almacenamiento del Durable Object. Notion conserva páginas, referencias recientes y diario de ejecución. Las instancias de diferentes personas tienen cuentas y claves independientes.

| Módulo | Responsabilidad |
|---|---|
| src/index.js | HTTPS, token, límite de frecuencia, tamaño de entrada y cola de acceso |
| src/notion.js | API oficial versionada, descubrimiento y validación de propiedades |
| src/template.js | Creación repetible del panel, bases y vistas |
| src/model.js | Responses API con herramienta plan y resumen de consultas |
| src/actions.js | Resolver registros autorizados, comprobar versiones y ejecutar |
| src/assistant.js | Contexto firmado, idempotencia, aclaraciones y resultados del lote |

## Entrada y salida

**GET /health** devuelve 200 con status igual a ok y comprueba la disponibilidad del código.

**POST /v1/commands** recibe JSON UTF-8 y la cabecera **Authorization: Bearer TOKEN**. El texto es obligatorio y admite hasta 1.800 caracteres. Cada orden tiene un request_id único, normalmente UUID. El atajo usa dos números aleatorios de ocho cifras con prefijo siri-. Un reintento de transporte debe conservar el mismo identificador y cuerpo.

```json
{"request_id":"b4b17ff9-72e4-4a72-98b2-91c76992bffa","text":"Apunta comprar proteína mañana"}
```

```json
{"status":"ok","speech":"Guardado en Tareas: Comprar proteína.","results":[{"ok":true,"speech":"Guardado en Tareas: Comprar proteína."}]}
```

Una aclaración devuelve status **clarification**, la pregunta en **speech** y un **reply_to**. La siguiente petición lleva la respuesta verbal en text, un request_id nuevo y el reply_to recibido. Solo se puede contestar al último turno pendiente durante veinte minutos. **cancelled**, **partial** y **error** terminan el turno. Los errores de transporte o entrada usan también estados HTTP, por ejemplo 400, 401, 429 y 502. El cliente debe interpretar tanto el HTTP como el campo status.

**Android y clientes futuros.** Captura texto con el sistema del dispositivo, genera un UUID, envía el POST, lee speech y repite en caso de aclaración. Conserva el token en el almacenamiento privado del cliente. El backend recibe texto y devuelve JSON para cualquier interfaz. El token concede acceso completo a esa instancia personal.

## Contexto, límites y privacidad

- El planificador recibe la fecha local y día de semana calculados con zona IANA, los campos disponibles, la petición y la referencia reciente. El modelo resuelve las fechas relativas. El servidor valida fechas de calendario y tipos antes de escribir.
- Cada orden comprueba las bases hijas habilitadas. El esquema se conserva en memoria hasta un minuto. Las consultas aplican filtros en Notion y recuperan hasta ocho filas. El resumen lleva un máximo aproximado de 8.500 caracteres de valores. Una muestra incompleta se señala al modelo. El buscador trabaja con títulos, propiedades y fechas. La búsqueda semántica de todo el cuerpo de las páginas queda fuera de esta versión.
- El modelo propone acciones por nombre de sección. El servidor resuelve identificadores dentro de la sección aprobada. El modelo que resume texto almacenado carece de herramientas de escritura. Se comprueba la revisión de las filas antes de cambiarlas. Las tareas de mantenimiento de Notion, sus descripciones y sus permisos corresponden al propietario.
- Una coincidencia ambigua pide aclaración. Se confirma archivar, una coincidencia parcial de título, sustituir texto ya existente y los lotes desde tres escrituras. Se admiten hasta cinco acciones por petición. Archivar usa la papelera de Notion. Un «sí» ejecuta el plan firmado que se mostró al usuario.
- La memoria técnica guarda la huella de la petición, resultado y referencia. Un turno pendiente también incluye el texto o plan necesario para resolverlo. Se firma con HMAC utilizando el token de la instancia. Al rotarlo caducan los contextos anteriores. El diario queda en tu espacio hasta que lo gestiones. Archivar entradas antiguas elimina la protección de reintento para esos identificadores.
- La reserva del identificador precede a las escrituras. Tras un corte con resultado incierto el backend evita reejecutar automáticamente la orden. Notion carece de una transacción conjunta para varias páginas. Una edición manual simultánea en el pequeño intervalo entre comprobación y escritura sigue siendo posible.
- El límite de entrada es de 12 peticiones autenticadas por minuto por ubicación de Cloudflare, aproximado. Se acotan cola, texto, tamaño del catálogo, herramientas y salida del modelo. Los límites de facturación del proveedor son independientes. [Cloudflare Rate Limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- El código carece de analítica central y de registros de cuerpos o credenciales. Envía a OpenAI solicitudes con store desactivado. Apple procesa la interacción con Siri según los ajustes del dispositivo. Cloudflare transporta y procesa la petición. Notion y OpenAI reciben los datos necesarios y aplican sus propias políticas. [Controles de datos de OpenAI](https://developers.openai.com/api/docs/guides/your-data)

## Verificación y mantenimiento

Con Node 22.12 o posterior, ejecuta `npm ci`, `npm test` y `npm run deploy -- --dry-run` en la carpeta del proyecto. Para el desarrollo local, copia .dev.vars.example a .dev.vars, introduce tus propios secretos de prueba y usa `npm run dev`. Los usuarios del vídeo pueden hacer la instalación desde el navegador.

La suite verifica ejecución, memoria, errores y contratos con adaptadores simulados. Las respuestas propuestas por el modelo son fixtures, de modo que no miden su precisión lingüística. Se ha comprobado el empaquetado con Wrangler, el arranque en el emulador y las rutas de salud, autenticación, entrada inválida y error de configuración. También se ha generado y firmado el archivo de Atajos con la utilidad de Apple en macOS. El ensayo con servicios de pago, una página real de Notion, el botón de despliegue desde un repositorio público, la duración de instalación y la prueba en dispositivos físicos están pendientes. [Protocolo de aceptación](../SETUP-CHECKLIST.md)

Contratos de los proveedores. [Responses y herramientas](https://developers.openai.com/api/docs/guides/function-calling) · [Fuentes de datos de Notion](https://developers.notion.com/reference/query-a-data-source) · [Límites de Notion](https://developers.notion.com/reference/request-limits) · [Vistas](https://developers.notion.com/reference/create-view)
