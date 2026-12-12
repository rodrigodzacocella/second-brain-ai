# Tu panel de Notion

**Segundo cerebro** es una página normal y privada. La agenda muestra la base de tareas en línea. Puedes consultar el día y cambiar al tablero desde la portada. Las secciones Ideas y Mi diario agrupan las bases con iconos. La memoria queda al pie, en Configuración. La orden «Preparar mi panel» crea este diseño mediante la API. Puedes reordenar los bloques, elegir una portada y poner las secciones que más usas arriba.

| Sección | Organización |
|---|---|
| ☑️ Tareas | Título, descripción, creación automática, plazo, prioridad alta/media/baja, proyecto y estado. El tablero agrupa por Pendiente, En progreso y Completada. Hoy muestra tareas abiertas que vencen hoy. Próximas muestra abiertas con plazo posterior, en orden de vencimiento. |
| 🎬 Ideas de contenido | Título, descripción, gancho, formato, plataforma, temática, estado y fecha de creación. Los detalles que aún desconozcas pueden quedar vacíos. |
| 💡 Ideas generales | Descripción estructurada y categoría editable. Incluye negocio, proyecto, propuesta, reflexión y mejora. |
| 🏋️ Entrenamientos | Una fila por ejercicio, fecha y sesión. La columna Series guarda una línea por serie en orden. Peso total y kg/lado se distinguen. Una serie admite repeticiones, peso y una observación. Puedes registrar dos sesiones el mismo día dando un nombre a cada una. |
| 📖 Aprendizajes | Explicación, fuente, ejemplos y aplicaciones. Al dictar una afirmación de un podcast, se conserva su atribución. |
| 📝 Notas personales | Título y descripción para datos, recordatorios informativos o reflexiones. |
| 📥 Sin clasificar | Capturas con destino incierto. Revisa esta bandeja y mueve lo que corresponda. |
| 🔒 Memoria del asistente | Diario técnico de peticiones, resultados y referencias. El asistente excluye esta base de las secciones disponibles al modelo. |

La API permite crear las bases, propiedades, iconos, bloques, vistas Kanban, filtros y ordenaciones. El filtro «Hoy» utiliza la fecha relativa de Notion y sigue funcionando al día siguiente. El panel principal usa una página navegable. Notion también ofrece vistas de tipo dashboard con widgets. La publicación y el permiso para duplicar se preparan en la interfaz del propietario. [Crear bases](https://developers.notion.com/reference/create-a-database) · [Crear vistas](https://developers.notion.com/reference/create-view) · [Duplicación](https://www.notion.com/help/duplicate-public-pages)

## Habilitar Recetas, Viajes u otra sección

1. En **Segundo cerebro** crea una base nueva de página completa, directamente dentro de la página principal. Usa una sola fuente de datos propia.
2. Nómbrala **IA · Recetas**. Copia el prefijo con espacios y punto medio. El prefijo habilita esa base. Para deshabilitarla quita el prefijo. Comprueba también qué integrantes pueden editar el panel y sus configuraciones.
3. En la descripción de la base explica su uso, por ejemplo «Recetas que quiero volver a cocinar. Guarda los ingredientes en Ingredientes y los pasos en Preparación». Añade esas dos columnas de texto. Puedes usar título, texto, número, casilla, fecha, selección, selección múltiple y estado. Define previamente las opciones de selección.
4. Di «Guarda mi receta de pan con harina y agua». Revisa la fila. El servidor descubre los nombres en cada orden. Las descripciones, propiedades y opciones pueden tardar un minuto en refrescarse.
5. Usa nombres distintos para cada base. Conserva los nombres de las propiedades de Tareas y Entrenamientos para sus comportamientos especiales. En Entrenamientos, una vista agrupada por Fecha y luego por Sesión facilita revisar varios ejercicios el mismo día. Las columnas de relación, personas, fórmulas, archivos y el texto libre del cuerpo de página quedan fuera de la lectura y escritura por voz.

## Preparar una plantilla duplicable

Usa un espacio de muestra y ejecuta la preparación sobre una página vacía. Revisa todas las vistas. Puedes agregar una portada y ordenar los accesos a tu gusto. Mantén vacías las bases, especialmente Memoria del asistente. Si has probado órdenes personales, prepara otra página limpia. En **Compartir → Publicar**, revisa el contenido que se hará visible y activa la duplicación como plantilla. Copia el enlace y ensaya **Duplicar** en otro espacio. Cada instalador conecta su propia integración a la copia. La instalación con página vacía está disponible aunque el mantenedor decida omitir la publicación de una plantilla.

## Si necesitas reconstruir las vistas a mano

En Tareas, pulsa el **+** de vistas. Crea **Tablero**, diseño Tablero, agrupado por Estado. Crea **Hoy**, diseño Tabla, con los filtros «Estado no es Completada» y «Plazo es hoy». Duplica Hoy como **Próximas**, cambia el filtro de fecha a «Plazo es posterior a hoy» y ordena por Plazo ascendente. Esta edición también sirve para personalizar qué considera cada persona su próxima tarea.
