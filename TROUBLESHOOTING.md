# Resolver un problema

| Síntoma | Qué comprobar |
|---|---|
| Siri pide desbloquear | Prueba el atajo una vez con el teléfono desbloqueado, concede acceso al dominio y activa Permitir Siri con el dispositivo bloqueado. Identifica si se detiene en la entrada, la red o la lectura. Sigue la prueba aislada y la variante de dictado en la guía de voz. Algunas combinaciones requieren desbloqueo. |
| Siri abre otra cosa o no oye el nombre | Comprueba que el atajo esté en tu colección, cambia su nombre por uno distintivo y prueba «Oye Siri, [nombre]». Comprueba que los auriculares estén conectados y admitan invocación por voz. |
| El atajo muestra un teclado | Invócalo con Siri. Si sigue apareciendo, prueba la variante con Dictar texto y el idioma del dispositivo. |
| No aparece «Añadir atajo» | Descarga el archivo original desde la versión del proyecto, guárdalo en Archivos y ábrelo allí. También puedes usar el enlace iCloud publicado por el mantenedor o construirlo con la receta. |
| El backend no responde | Abre la URL base seguida de /health en Safari. Si falla, revisa internet, la ruta workers.dev y la última versión en Deployments. Si funciona, comprueba los primeros dos bloques Texto del atajo y que la petición sea POST a /v1/commands. |
| Revisa el token personal / 401 en la entrada | Copia el mismo ASSISTANT_TOKEN en el segundo Texto y en Cloudflare, con al menos 32 caracteres y sin espacios sobrantes. En la cabecera debe haber un espacio después de Bearer. |
| OpenAI devuelve 401, 403 o 404 | Confirma el proyecto de la clave y su permiso para usar Responses. En Modelos, verifica que tu cuenta tenga acceso al valor de OPENAI_MODEL. Si sustituyes el modelo, elige uno con llamadas a funciones en Responses y revisa sus tarifas. |
| OpenAI devuelve 429 o no tiene saldo | Abre Billing, Usage y Limits de esa organización. Revisa crédito disponible, límites efectivos y límites de frecuencia. Si acabas de recargar, espera a que se refleje. Una suscripción de ChatGPT se factura por separado. |
| Notion devuelve 401, 403 o 404 | Verifica que el secreto pertenece a la conexión interna del mismo espacio, que la página está conectada y que permitiste leer, insertar y actualizar contenido. Comprueba si la página se movió a la papelera. |
| No encuentra la página o las bases | La raíz debe llamarse Segundo cerebro y ser la única con ese nombre visible para esa conexión. Tras compartirla, espera a que Notion la indexe. También puedes añadir NOTION_PAGE como secreto con el enlace de la página. Las bases habilitadas deben ser hijas directas con prefijo IA · y fuente única. Ejecuta «Preparar mi panel» si aún está vacío. |
| Clasifica mal una captura | Revisa la descripción y opciones de la base. Nombra el destino al dictar, por ejemplo «Guárdalo en Aprendizajes». Conserva Sin clasificar como destino para capturas inciertas. Puedes corregir la fila desde Notion. |
| «Ya existe» o varias coincidencias | Da el título, fecha o proyecto. La coincidencia comprueba títulos y campos dentro de la sección. Un mismo concepto expresado con títulos distintos todavía puede duplicarse. |
| Falla «la última serie» | El contexto caduca a los veinte minutos y una edición manual invalida su versión. Indica ejercicio, fecha y sesión. Revisa que la fila sea del entrenamiento correcto. |
| Tarda demasiado | La primera petición carga propiedades de Notion y una consulta puede necesitar una segunda llamada a OpenAI. Prueba una sola captura corta, comprueba conexión y estado de ambos proveedores y compara con una segunda petición. Reduce secciones habilitadas o divide un lote. |
| Se corta la red o hay un resultado parcial | Lee cuáles se completaron. Comprueba las filas en Notion y repite solo lo pendiente. Un fallo después de enviar una escritura puede dejar su resultado incierto. Una integración que reintente automáticamente debe reutilizar el identificador original. |
| He perdido mi token | Genera otro en tu gestor, actualiza el secreto de Cloudflare y el segundo bloque Texto del atajo. La firma de los contextos anteriores cambia. Empieza una instrucción nueva. |
| Límite de frecuencia | Espera un minuto. Si ocurre durante la preparación, comprueba las secciones ya creadas y vuelve a decir «Preparar mi panel». |

[Pruebas con iPhone](docs/SIRI.md) · [Estado de Notion](https://status.notion.so/) · [Estado de OpenAI](https://status.openai.com/) · [Estado de Cloudflare](https://www.cloudflarestatus.com/)
