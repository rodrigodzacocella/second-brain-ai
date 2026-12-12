# Cuánto cuesta usarlo

Precios consultados el 12 de diciembre de 2026. Importes en USD, sin impuestos, cambio de moneda ni descuentos por caché. Los costes corresponden a la cuenta de cada persona.

GPT-5.6 Luna admite llamadas a herramientas y cobra 0,20 USD por millón de tokens de entrada y 1,20 USD por millón de salida en el servicio estándar. Un token es un fragmento de texto. El modelo recibe también instrucciones y la estructura de las secciones. Se usa esfuerzo de razonamiento mínimo en la configuración inicial para priorizar la voz. La disponibilidad del modelo depende de la cuenta. [Ficha y precios](https://developers.openai.com/api/docs/models/gpt-5.6-luna)

| Uso diario | Instrucciones en 30 días | Capturas sencillas | Consultas con resumen o acciones complejas |
|---:|---:|---:|---:|
| 10 | 300 | 0,18 USD | 0,48 USD |
| 30 | 900 | 0,54 USD | 1,44 USD |
| 50 | 1.500 | 0,90 USD | 2,40 USD |
| 100 | 3.000 | 1,80 USD | 4,80 USD |

Cada columna estima un mes entero con ese tipo de uso. Captura sencilla estimada con 1.800 tokens de entrada y 200 de salida en una llamada. Operación compleja estimada con un total de 5.000 de entrada y 500 de salida entre todas sus llamadas. Fórmula por petición en dólares: (entrada × 0,20 + salida × 1,20) / 1.000.000. Un mes con mitad de cada tipo a 30 al día sale por unos 0,99 USD. Un catálogo grande, preguntas largas, más consultas por lote, aclaraciones o cambiar de modelo pueden elevar el importe. Son escenarios de cálculo pendientes de medir con una cuenta real.

## Servicios

| Servicio | Coste previsto para estas cuatro cargas | Pago inicial |
|---|---|---|
| OpenAI API | Según la tabla. El uso normal consume saldo | Método de pago propio. Con prepago, normalmente desde 5 USD de crédito. ChatGPT y API tienen facturación separada. |
| Workers Free | 0 USD dentro de cuotas. 100.000 solicitudes al día, 10 ms de CPU por invocación del Worker y 50 subpeticiones externas por invocación. La espera de red se distingue de la CPU | Cloudflare anuncia el alta gratuita sin tarjeta. Elige Workers Free. |
| Durable Object de la instancia | Incluido dentro de su cuota Free. Ordena peticiones simultáneas. El código usa memoria temporal | Se aprovisiona al desplegar. |
| Notion personal Free | 0 USD. Las llamadas usan la integración propia y están sujetas a límites de frecuencia | Cuenta gratuita. Puedes omitir pruebas de funciones de pago. |
| GitHub Free, Siri, Atajos y voz del dispositivo | Sin coste adicional por petición. Se presupone dispositivo y conexión existentes | GitHub Free y Apple Account. No necesitas contratar Notion AI ni un plan de voz de OpenAI. |

Fuentes de los planes y cuotas. [Alta sin tarjeta](https://www.cloudflare.com/products/workers/) · [Workers](https://developers.cloudflare.com/workers/platform/pricing/) · [Límites](https://developers.cloudflare.com/workers/platform/limits/) · [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) · [Notion](https://www.notion.com/pricing) · [Prepago de OpenAI](https://help.openai.com/en/articles/8264644-setting-up-and-managing-prepaid-api-billing)

## Por qué Cloudflare

Workers ofrece HTTPS, secretos desde el navegador y un botón que copia el proyecto en la cuenta del instalador. El proceso de voz depende sobre todo de las esperas en OpenAI y Notion. La primera llamada tras un periodo inactivo también descubre el esquema. Las mediciones reales de latencia quedan para el ensayo. [Botón de despliegue](https://developers.cloudflare.com/workers/platform/deploy-buttons/)

Render también ofrece HTTPS, variables de entorno y plantillas Blueprint. Free cuesta 0 USD e incluye 750 horas por espacio de trabajo al mes. Después de 15 minutos sin tráfico detiene el servicio y documenta aproximadamente un minuto para despertarlo. Esa pausa perjudica la primera orden de Siri. Render contempla cuentas gratuitas sin método de pago y puede requerir verificación de tarjeta en el alta. Un servicio con compute de pago evita la suspensión por inactividad. [Render Free](https://render.com/docs/free) · [Tarifas de Render](https://render.com/pricing) · [Blueprints](https://render.com/docs/infrastructure-as-code)

## Controlar el gasto

1. Crea un proyecto de OpenAI exclusivo para el asistente. En **Settings → Projects → tu proyecto → Limits**, establece el presupuesto y los avisos. Revisa el correo destinatario.
2. Si aparece **Enforce a hard limit**, actívalo para bloquear peticiones tras alcanzar el límite. Algunas cuentas también permiten fijar un máximo mensual al crear la clave. Puede haber retrasos de contabilización. Un aviso por sí solo permite que siga el consumo.
3. En **Billing**, mantén desactivada la recarga automática si prefieres utilizar solo el crédito comprado. El corte al agotarse el crédito puede demorarse. Compara los primeros días en Usage con las estimaciones.
4. Si pierdes el atajo o compartes el token, reemplaza ASSISTANT_TOKEN en tu Worker y en el atajo. Para detener el gasto de inmediato, revoca también la clave dedicada en OpenAI.

[Presupuestos y límites de proyecto y clave](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform) · [Consumo](https://platform.openai.com/usage) · [Facturación](https://platform.openai.com/settings/organization/billing/overview)
