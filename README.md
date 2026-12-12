# Second Brain AI

Convierte «Oye Siri, Jarvis» en una forma de trabajar con tu Notion. Puedes apuntar una tarea mientras cocinas, corregir la última serie durante un entrenamiento o recuperar una idea mientras caminas. Cada persona instala su propia copia y controla su acceso y su facturación.

**[Instalar desde mi iPhone](docs/index.html)** · **[Guía detallada](INSTALLATION.md)** · **[Descargar el atajo firmado](atajo/Jarvis.shortcut)** · **[Resolver un problema](TROUBLESHOOTING.md)**

## Qué puedes decir

| Petición | Qué ocurre |
|---|---|
| «Tengo que llamar a Carlos el próximo martes» | Crea una tarea con plazo y estado pendiente. |
| «Se me ha ocurrido un vídeo sobre la disciplina» | Guarda la idea en contenido y conserva los detalles aportados. |
| «Tres series de press con 60 kilos, de 12, 10 y 8» | Agrupa las series en el mismo ejercicio de la sesión. |
| «La última fueron 7 repeticiones» | Corrige ese dato cuando puede identificar el ejercicio reciente. |
| «¿Cuánto levanté la última vez?» | Recupera los registros relevantes y resume la respuesta. |
| «Completa llamar a Carlos y apunta que el viernes debo enviar el presupuesto» | Ejecuta cada acción e informa de su resultado. |
| «Archiva la idea de las facturas» | Identifica el registro y pide confirmación antes de moverlo a la papelera. |

## Cómo funciona

Siri recoge tu voz. El atajo envía el texto por HTTPS a tu instancia en Cloudflare. OpenAI propone acciones con las categorías que has habilitado. El servidor comprueba los datos, consulta o modifica Notion y devuelve una frase que el dispositivo lee. Todo el estado persistente del asistente vive en tu Notion. Puedes revisar y editar los resultados allí.

El panel incluye Tareas, Ideas de contenido, Ideas generales, Entrenamientos, Aprendizajes, Notas personales y Sin clasificar. Puedes añadir una base como «IA · Recetas» desde Notion. El nombre del atajo determina la frase de activación. La API del servidor también admite otros clientes.

## Coste y compatibilidad

Con 30 instrucciones al día, los dos ejemplos de carga cuestan aproximadamente **0,54 o 1,44 USD al mes** en OpenAI, antes de impuestos. Cloudflare y Notion pueden quedarse en sus planes gratuitos. Son estimaciones de texto procesado. [Cálculos y supuestos](docs/COSTES.md)

Apple admite invocar un atajo por su nombre y documenta el desbloqueo para abrir aplicaciones. El flujo usa entrada de Siri, una petición web y lectura nativa. La ejecución con pantalla bloqueada, el audio por auriculares, Apple Watch y el tiempo total de instalación requieren validación física. [Guía de Siri](docs/SIRI.md) · [Documentación de Apple](https://support.apple.com/guide/shortcuts/run-shortcuts-with-siri-apd07c25bb38/ios)

## Estado de la distribución

Versión de revisión local. El atajo está firmado y el código incluye el inicializador del panel. La web estática se distribuye desde la carpeta docs. En GitHub Pages de proyecto, el botón de despliegue deduce la dirección pública del repositorio. [Preparar el enlace de Instagram](docs/INSTALACION-MOVIL.md). La guía incluye el ensayo privado antes de abrir la distribución. [Preparación y guion del vídeo](SETUP-CHECKLIST.md)

<!-- Al publicar, sustituir esta línea por el botón con la URL real. Véase SETUP-CHECKLIST.md. -->

[Plantilla y personalización](docs/NOTION.md) · [API, privacidad y pruebas](docs/TECNICA.md) · [Licencia MIT](LICENSE)
