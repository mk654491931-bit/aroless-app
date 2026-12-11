/**
 * Genişletmeler (İspanyolca). Anahtar, yazının İspanyolca slug'ıdır.
 */
import type { BlogSection } from "./index";

export const EXPANSIONS_ES: Record<string, BlogSection[]> = {
  "verificacion-de-proveedores": [
    {
      heading: "7. Rutina de verificación en un día",
      paragraphs: [
        "Mañana: pide el documento de constitución, el número fiscal y los datos bancarios. Comprueba el registro. Mediodía: videollamada con la línea y el almacén a la vista. Tarde: abre el informe de ensayo y compara el número de modelo.",
        "Noche: paga una muestra y envía una orden de compra de una página. Si estos cuatro pasos no terminan en un día, el proveedor oculta información.",
      ],
      bullets: [
        "Mañana: documentos y banco",
        "Mediodía: videollamada",
        "Tarde: certificado del modelo",
        "Noche: muestra y orden de compra",
      ],
    },
    {
      heading: "8. Cinco cláusulas que debe tener la orden",
      paragraphs: [
        "Medidas con tolerancia, material, embalaje, fecha de entrega y tasa de defectos. Sin estas cinco por escrito no hay acuerdo, solo una conversación.",
        "Fija un techo de defectos: por encima del 2% el proveedor repone el lote o devuelve la diferencia. Esa cláusula cambia el control de calidad real.",
        "Una penalización por retraso es habitual en el primer pedido. Mantenla moderada: protege la fecha, no rompe la relación.",
      ],
    },
    {
      heading: "9. Plan de pago del primer pedido",
      paragraphs: [
        "Treinta por ciento de anticipo y setenta por ciento tras aprobar fotos del lote terminado es el plan más equilibrado. Las fotos demuestran que la mercancía existe.",
        "Usa escrow o carta de crédito cuando el importe lo justifique. En un pedido pequeño, al menos confirma que la cuenta pertenece a la empresa verificada.",
      ],
      bullets: [
        "30% anticipo, 70% tras fotos",
        "Titular igual a la empresa",
        "Escrow en importes altos",
      ],
    },
  ],
  "negociar-moq-alibaba": [
    {
      heading: "6. Un primer mensaje que obtiene respuesta",
      paragraphs: [
        "Sé breve: «Hola, ¿pueden compartir el precio para 100, 300 y 1.000 unidades? Empezaríamos con un color y un embalaje. ¿Cuál es el plazo de muestra y el coste de envío?».",
        "El mensaje contiene cantidad, simplificación y petición de muestra. El proveedor responde con números primero; una presentación larga retrasa la respuesta.",
        "En el segundo mensaje indica país y puerto de destino. El mismo precio cambia según el destino.",
      ],
    },
    {
      heading: "7. Respuestas que cierran la conversación",
      paragraphs: [
        "Que respondan «¿cuánto quieres?» en lugar de dar precio significa que no conocen su coste. El mismo precio para tres cantidades indica un colchón de divisa o un proveedor que no va a producir.",
        "Vigila una cuenta bancaria a nombre distinto, el intento de pasar el chat a otra persona o un descuento grande inmediato. Cada uno es un riesgo de calidad.",
      ],
      bullets: [
        "Sin tabla de precios, no hay trato",
        "Titular distinto, para",
        "Descuento inmediato, revisa calidad",
      ],
    },
    {
      heading: "8. Construye la relación, no solo el precio",
      paragraphs: [
        "Apretar el precio al máximo en el primer pedido gana hoy y cuesta el próximo trimestre. Si planeas un segundo pedido, acepta un precio justo ahora.",
        "Paga a tiempo y envía comentarios escritos sobre defectos, plazos y quejas. El comprador que informa con claridad recibe prioridad cuando la capacidad está llena.",
      ],
    },
  ],
  "seo-de-listados-amazon": [
    {
      heading: "7. Fórmula de título con ejemplo",
      paragraphs: [
        "Palabra clave principal, marca, característica clave, medida o cantidad. Ejemplo: «Corrector de Postura Ergonómico con Soporte Lumbar, Ajustable, Adulto, Negro». La palabra clave y la característica caben en los primeros 60 caracteres.",
        "Evita «mejor», «oferta», «envío gratis» y el nombre del vendedor. Pueden sacar el listado de la búsqueda e incumplir reglas de categoría.",
        "En móvil el título se corta hacia los 150 caracteres. Las palabras que quedan detrás indexan peor, así que pon las valiosas primero.",
      ],
      bullets: [
        "Palabra clave + marca + característica + medida",
        "Palabra clave en 60 caracteres",
        "Sin palabras promocionales",
      ],
    },
    {
      heading: "8. Medir qué palabras se indexan",
      paragraphs: [
        "Busca tu ASIN junto con la palabra. Si el producto aparece, la palabra está indexada. Si no aparece, el texto no sirve para esa búsqueda.",
        "Prueba tres palabras por semana y anota el resultado. Mueve las palabras ya indexadas al campo oculto y usa el espacio libre para las que faltan.",
      ],
    },
    {
      heading: "9. Tres detalles que deciden la conversión",
      paragraphs: [
        "Uno: precio más envío visible en la primera pantalla. Dos: fecha de entrega en lugar de «envío rápido». Tres: escena de escala entre las cinco primeras imágenes.",
        "Con estos tres bien, el texto trabaja menos. Sin ellos, ni el mejor título cierra la venta.",
      ],
      bullets: [
        "Precio total en la primera pantalla",
        "Fecha de entrega escrita",
        "Escala y uso en las cinco primeras imágenes",
      ],
    },
  ],
  "tendencias-productos-tiktok-shop": [
    {
      heading: "6. Construir la hoja semanal",
      paragraphs: [
        "Elige cinco productos. Cada día a la misma hora anota tres números: unidades vendidas, estado del stock y número de vídeos nuevos con ese producto. Tras una semana la hoja muestra la dirección.",
        "Ventas subiendo con vídeos subiendo significa demanda creciente. Ventas subiendo con vídeos planos significa demanda concentrada y entrada posible. Ventas bajando con vídeos subiendo significa que el mercado llega tarde.",
      ],
      bullets: [
        "Ventas arriba, vídeos arriba: crece",
        "Ventas arriba, vídeos planos: hay hueco",
        "Ventas abajo, vídeos arriba: tarde",
      ],
    },
    {
      heading: "7. Reglas de stock y caja",
      paragraphs: [
        "El primer lote debe cubrir unas dos semanas de ventas. Como el plazo es de 15 a 20 días, el segundo pedido se hace antes de agotar el primero.",
        "Las dos reglas van juntas: lote pequeño, segundo pedido temprano. Evitas quedarte sin stock y evitas un almacén lleno de una tendencia muerta.",
        "No planifiques un tercer lote. En productos de tendencia el tercero suele borrar el beneficio.",
      ],
    },
    {
      heading: "8. Pasar de pago a orgánico",
      paragraphs: [
        "Las primeras ventas vienen de anuncios. El beneficio real llega cuando los vídeos se difunden sin pagar. Incluye una tarjeta de uso y un hashtag en cada paquete.",
        "Pide un vídeo al comprador y ofrece un pequeño descuento. Si dos de cada diez se difunden, tu coste publicitario baja a la mitad.",
      ],
      bullets: [
        "Tarjeta y hashtag en el paquete",
        "Descuento por un vídeo",
        "El alcance orgánico baja el coste",
      ],
    },
  ],
  "ganchos-anuncios-ugc": [
    {
      heading: "6. Crear un banco de frases",
      paragraphs: [
        "Los ganchos se recogen, no se inventan. Copia las frases exactas de reseñas, mensajes de soporte y formularios de devolución. No las edites.",
        "Con veinte frases elige cinco. Cada una debe tocar un sentimiento distinto: vergüenza, tiempo perdido, dinero perdido, decepción, curiosidad. Cinco ganchos con el mismo sentimiento son uno solo.",
      ],
      bullets: [
        "Palabras del cliente, sin retocar",
        "Cinco ganchos, cinco emociones",
        "No busques frases ingeniosas",
      ],
    },
    {
      heading: "7. Qué debe pasar en tres segundos",
      paragraphs: [
        "Un solo movimiento en cuadro: una mano, un objeto o una cara. Fondo limpio. Texto grande desde el primer fotograma; los subtítulos pequeños desaparecen.",
        "El sonido importa, pero no en el primer segundo. Mucha gente mira sin audio, así que pon el mensaje también en texto.",
        "El producto o el resultado debe aparecer en el segundo tres. El resultado va antes que el producto; el producto entra a los tres segundos.",
      ],
    },
    {
      heading: "8. Después de la prueba",
      paragraphs: [
        "Cuando un gancho gana, vuelve a rodarlo con material nuevo. La misma apertura funciona con tres personas y tres lugares. Es más rápido que buscar otro gancho.",
        "Guarda los ganchos perdedores. Lo que falló con un producto puede ganar con otra audiencia. Revisa el archivo cada trimestre.",
      ],
      bullets: [
        "Rueda de nuevo el ganador",
        "Tres personas, tres lugares, una apertura",
        "Archiva los fallos",
      ],
    },
  ],
  "economia-unitaria-margen": [
    {
      heading: "6. Ejemplo completo desde cero",
      paragraphs: [
        "Producto 8, flete 1,20, arancel 0,90. Coste real 10,10. Precio 34, comisión 5,10, pago 1,02, envío 4,30, embalaje 0,65, previsión de devolución 1,70. Margen de contribución 11,23, cerca del 33%.",
        "ROAS de equilibrio: 34 / 11,23 = 3,03. Por debajo de 3,03 cada venta pierde dinero; por encima empieza el beneficio.",
        "Haz este cálculo antes de elegir producto. Un cálculo posterior no recupera el dinero.",
      ],
      bullets: [
        "Margen = precio menos costes variables",
        "ROAS de equilibrio = precio / margen",
        "Calcula antes de pedir",
      ],
    },
    {
      heading: "7. CAC y recuperación",
      paragraphs: [
        "El CAC es el gasto publicitario por pedido. Con CAC 8 y margen 11,23, el primer pedido deja 3,23.",
        "Sin recompra ese margen es fino: un euro más de publicidad lo borra. En productos de compra única mantén el CAC por debajo del 70% del margen.",
        "Con recompra el cálculo cambia: el segundo pedido no tiene CAC y todo el margen es beneficio. La recuperación puede repartirse en dos pedidos.",
      ],
    },
    {
      heading: "8. Costes que olvidamos",
      paragraphs: [
        "Embalaje, cinta, etiquetas y tarjeta. Parecen 0,60 por pedido y son 3.000 al año con 5.000 pedidos.",
        "Comisión del proveedor de pago, diferencial de divisa, procesamiento de devoluciones y suscripción de plataforma también cuentan. Divide el coste fijo mensual por el número de pedidos y súmalo por unidad.",
        "Por último, impuestos. Tratar el IVA como beneficio extra es la forma más común de inflar el margen.",
      ],
      bullets: [
        "Embalaje y etiquetas",
        "Comisiones y divisa",
        "Coste fijo por pedido",
        "Impuestos dentro del precio",
      ],
    },
  ],
  "reducir-tasa-devoluciones": [
    {
      heading: "6. Valorar bien la devolución",
      paragraphs: [
        "Una devolución cuesta más que una etiqueta. Envío de ida, envío de vuelta, reempaquetado, revisión y pérdida de valor de reventa. En moda llega a 14 o 18 euros por devolución.",
        "Con 300 pedidos al mes y 20% de devoluciones hay 60 devoluciones. A 14 euros son 840 al mes. Si esa cifra no está en el precio, el margen es ficción.",
        "Ver 840 frente a 630 tras bajar cinco puntos explica por qué la tabla de tallas merece una tarde.",
      ],
      bullets: [
        "Envío de ida y vuelta",
        "Reempaquetado y revisión",
        "Pérdida de valor",
      ],
    },
    {
      heading: "7. Escribir la tabla de tallas",
      paragraphs: [
        "Da pecho, cintura, cadera y largo en centímetros para cada talla. «Corte holgado» no es una medida.",
        "Indica altura, peso y talla de la modelo. El comprador se compara con ella, y esa línea elimina más devoluciones que cualquier foto.",
        "Añade un dibujo que muestre dónde medir. La gente mide mal, y una medida mal tomada es una devolución segura.",
      ],
    },
    {
      heading: "8. Etiquetar cada motivo",
      paragraphs: [
        "Una sola pregunta con opciones limitadas: talla, color, calidad, daño o cambio de opinión. El texto libre no recoge datos.",
        "Tras 50 devoluciones, lee la tabla. Si un motivo dobla a los demás, el arreglo es único. Si tres empatan, elige uno y arréglalo primero.",
        "Compara las etiquetas mes a mes. Si la tasa no baja, el arreglo estaba en el sitio equivocado.",
      ],
      bullets: [
        "Una pregunta, pocas opciones",
        "Revisa tras 50 devoluciones",
        "Arregla la causa mayor",
      ],
    },
  ],
  "auditoria-tienda-shopify": [
    {
      heading: "6. Medir el embudo en tres números",
      paragraphs: [
        "Visita a añadir al carrito, carrito a inicio de pago, inicio de pago a compra. Cada número señala un problema distinto.",
        "Añadir al carrito por debajo del 5% es un problema de ficha: precio no visible, imágenes débiles, sin fecha de entrega. Inicio de pago por debajo del 30% suele ser coste de envío tardío.",
        "Compra por debajo del 50% significa pago largo. La falta de compra como invitado es la causa habitual.",
      ],
      bullets: [
        "Visita a carrito: más del 5%",
        "Carrito a pago: más del 30%",
        "Pago a compra: más del 50%",
      ],
    },
    {
      heading: "7. Tres arreglos rápidos para móvil",
      paragraphs: [
        "Uno: precio y botón en la primera pantalla. Dos: imágenes por debajo de 200 KB. Tres: mover envío y devoluciones a la ficha.",
        "Los tres se hacen en un día y muestran un cambio medible. Cambiar el tema debe ser la última opción, no la primera.",
      ],
    },
    {
      heading: "8. Fijar la revisión",
      paragraphs: [
        "Ejecuta la lista completa la primera semana de cada mes y anota el resultado en una tabla. Repetir la misma medición demuestra si el arreglo funcionó.",
        "Tras cambiar tema o app, basta una revisión móvil. Prueba lo que cambió y deja el resto para la pasada mensual.",
      ],
      bullets: [
        "Auditoría completa cada mes",
        "Revisión móvil tras cada cambio",
        "Anota el resultado",
      ],
    },
  ],
};
