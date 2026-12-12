# Usarlo por voz, también con el teléfono guardado

## Lo documentado y lo pendiente

| Situación | Qué sabemos |
|---|---|
| Activación | Siri puede ejecutar un atajo de la colección al oír su nombre. Renombrarlo personaliza la invocación. El prefijo de activación lo controla Apple. |
| Pantalla bloqueada | El usuario puede permitir Siri en bloqueo. Apple exige desbloquear para atajos que abren una app. La documentación consultada deja sin garantizar el conjunto de solicitar texto, llamar por HTTPS, aclarar y leer la respuesta en bloqueo. |
| AirPods y otros auriculares | En modelos compatibles, Siri se activa por voz mientras estén conectados. Algunos modelos o auriculares de terceros requieren pulsar un control. Comprueba la activación del modelo concreto y la ruta de audio. |
| Apple Watch | Puede invocar atajos compatibles. Activa **Mostrar en Apple Watch** en los detalles del atajo. El reloj debe disponer de conexión. Comprueba la captura, la red y la respuesta con tu reloj y tu versión de watchOS. |
| Distribución | Apple admite archivos firmados y enlaces de iCloud con preguntas de configuración. Se ha firmado el archivo en macOS. La importación y ejecución física de este archivo quedan pendientes. |

[Invocar atajos](https://support.apple.com/guide/shortcuts/run-shortcuts-with-siri-apd07c25bb38/ios) · [Ajustes en bloqueo](https://support.apple.com/guide/iphone/iphc28624b81abc/ios) · [AirPods](https://support.apple.com/guide/airpods/devc2c0f438a/web) · [Apple Watch](https://support.apple.com/guide/shortcuts/apd5888b0858/ios) · [Compartir](https://support.apple.com/guide/shortcuts/apdf01f8c054/ios)

## Configuración y prueba física

1. Activa **Ajustes → Siri** o **Apple Intelligence y Siri → Hablar con Siri**. Elige «Oye Siri» y permite su uso con el dispositivo bloqueado. En **Respuestas de Siri** elige respuestas habladas si prefieres oírlas. Comprueba el idioma. Si usas la variante con dictado, activa **General → Teclado → Activar dictado**.
2. Desbloquea el iPhone al menos una vez después de reiniciarlo. Ejecuta el atajo con el teléfono desbloqueado y concede los permisos iniciales de la conexión a tu dominio. Pruébalo primero invocándolo por voz. Al tocar **Solicitar entrada** en pantalla, Atajos puede ofrecer un teclado.
3. Bloquea el teléfono, evita que Face ID lo desbloquee al mirarlo y usa una tarea con título único. Verifica después la fila y lo que Siri confirmó. Repite con auriculares y teléfono en el bolsillo, en Wi-Fi y en datos móviles.
4. Si se detiene, crea una copia temporal del atajo. Prueba primero **Solicitar entrada → Leer texto**. Si esto falla, prueba **Leer texto «¿Qué necesitas?» → Dictar texto → Leer texto**. Si la primera parte funciona, añade la petición web y comprueba el dominio mientras está desbloqueado. Una alternativa es ejecutarlo desde el reloj desbloqueado en la muñeca. Estas combinaciones requieren su propia prueba. Respeta la solicitud de desbloqueo del sistema si persiste.
5. Con el teléfono aún guardado, prueba una aclaración con dos tareas del mismo título y plazos distintos. Registra el modelo, iOS/watchOS, auriculares, ajuste de bloqueo, permisos solicitados, fase exacta que falla y si Siri leyó la respuesta. Repite tras reinicio y primer desbloqueo, y con el iPhone alejado dentro de alcance Bluetooth.
6. Desactiva temporalmente la red durante una prueba con datos ficticios. Ante un fallo de transporte, Atajos puede detener la acción web y mostrar o leer su error nativo. Una respuesta JSON del backend contiene un mensaje breve. Si la conexión se perdió tras enviar una orden, mira Notion antes de repetirla. El servidor pudo recibirla.

## Construcción manual del atajo

La vía corta es abrir el archivo firmado. Para reconstruirlo en el editor de Atajos usa las siguientes acciones. «Variable mágica» es la salida de una acción anterior que puedes seleccionar al tocar un campo.

1. Pulsa **+**, ponle el nombre **Jarvis** y añade dos acciones **Texto**. La primera contiene la URL base de tu Worker. La segunda, tu token personal. Renombra sus salidas **Servidor** y **Token**.
2. Con **Texto** y **Establecer variable**, asigna «¿Qué necesitas?» a **Pregunta** y texto vacío a **Anterior**.
3. Añade **Repetir 4 veces**. Dentro añade **Solicitar entrada** de tipo Texto. Como pregunta usa la variable **Pregunta**. Renombra la salida **Instrucción**.
4. Añade dos acciones **Número aleatorio**, cada una entre 10000000 y 99999999. Crea un **Texto** con `siri-`, la primera salida, un guion y la segunda salida. Debe quedar, por ejemplo, `siri-12345678-98765432`. Nombra la salida **Petición**.
5. Añade la acción **URL** y coloca dentro la variable **Servidor** seguida de `/v1/commands`. Justo debajo añade **Obtener contenido de URL** y selecciona la salida de la acción **URL** como dirección. En **Mostrar más** elige método **POST**. En cabeceras agrega **Authorization** con valor **Bearer** seguido de un espacio y la variable **Token**. En **Cuerpo de la solicitud → JSON** añade tres campos de tipo Texto.

   | Campo | Valor |
   |---|---|
   | text | Instrucción |
   | request_id | Petición |
   | reply_to | Anterior |

6. Nombra la salida de la acción web **Respuesta**. Con **Obtener valor del diccionario**, lee **speech** y **status** de **Respuesta**, usando siempre el diccionario original.
7. Añade **Si status es clarification**. En esa rama establece **Pregunta** al valor de **speech** y **Anterior** al valor de **reply_to** del diccionario **Respuesta**. El bucle vuelve a preguntar por voz. En **Si no**, usa **Leer texto** con **speech** y después **Detener este atajo**. Tras **Fin de repetición**, lee «Repite la petición en una frase más concreta».
8. Para distribuirlo, abre **Detalles → Configuración → Añadir pregunta de importación** y vincula una pregunta a cada uno de los dos primeros campos Texto. Las preguntas piden la URL sin barra final y el token personal. Comprueba la personalización con **Personalizar atajo**. Usa una copia vacía antes de compartir. [Preguntas de importación](https://support.apple.com/guide/shortcuts/apdf330fd3a0/ios)
9. Para crear el enlace instalable abre el editor del atajo limpio, pulsa **Compartir → Copiar enlace de iCloud → Copiar enlace**. Prueba el enlace desde otra cuenta con su propia URL y token. [Instrucciones de Apple](https://support.apple.com/guide/shortcuts/apdf01f8c054/ios)
