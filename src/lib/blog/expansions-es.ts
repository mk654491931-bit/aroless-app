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
  "como-encontrar-productos-ganadores": [
    {
      heading: "8. Convierte la lista en una tabla de puntos",
      paragraphs: [
        "Decide con una tabla, no con la memoria. Cinco columnas bastan: demanda, competencia, margen, logística y suministro. Puntúa de 1 a 5. Da un 1 a la demanda cuando solo una fuente muestra interés; da un 1 al margen cuando está por debajo del 25%.",
        "Descarta lo que quede por debajo de 20 puntos. Prueba 20 a 22 con un presupuesto pequeño. Habla de stock por encima de 23. Rellena la tabla igual cada mes para comparar dos meses.",
        "El error más común es enamorarse de un producto. Elige porque lo dice la tabla, no porque te guste.",
      ],
      bullets: [
        "Demanda, competencia, margen, logística, suministro",
        "Menos de 20: descartar",
        "20 a 22: prueba pequeña",
        "Más de 23: hablar de pedido",
      ],
    },
    {
      heading: "9. Dos productos, dos respuestas",
      paragraphs: [
        "Producto A se vende a 25, coste real 9, comisiones 7. Quedan 9, un 36%. Producto B se vende a 40, coste 18, comisiones 14. Quedan 8, un 20%.",
        "B parece mejor por la cifra de ingresos. Pero el coste publicitario es parecido y B pierde dinero antes. Decide por lo que queda, no por los ingresos.",
        "Anota los números de cada candidato y guarda el archivo. Cuando los costes cambien en seis meses, la comparación ya está hecha.",
      ],
    },
    {
      heading: "10. Cinco errores que se repiten",
      paragraphs: [
        "Uno: tomar un vídeo viral como prueba de demanda. Dos: contar listados como competencia. Tres: ignorar envío y devoluciones en el margen. Cuatro: pedir 500 unidades sin ver una muestra. Cinco: trabajar con un solo proveedor y quedarse sin stock en el mes dos.",
        "Los cinco vienen del mismo sitio: decidir con sensación en lugar de medición. Si rellenas la tabla, ninguno ocurre en silencio.",
      ],
      bullets: [
        "Un vídeo viral no es prueba de demanda",
        "El número de listados no es competencia",
        "Envío y devoluciones se restan primero",
        "Ningún pedido grande sin muestra",
        "Siempre un segundo proveedor",
      ],
    },
  ],
  "radar-de-tendencias-nichos": [
    {
      heading: "6. Rutina semanal de seguimiento",
      paragraphs: [
        "Seguir tendencias es un hábito, no una búsqueda suelta. Cada lunes abre las mismas tres páginas: los más vendidos del marketplace, los productos que suben en los últimos siete días y la curva de búsqueda. Si el mismo producto aparece en tres sitios, anótalo.",
        "Mantén una tabla: producto, primera fecha, número de vendedores ese día, precio y reseñas. Actualiza la misma fila a las cuatro semanas. Si suben los vendedores y baja el precio, el nicho está maduro y llegas tarde.",
      ],
      bullets: [
        "Lunes: más vendidos",
        "Martes: productos que suben, 7 días",
        "Miércoles: curva de búsqueda",
        "Viernes: precio y vendedores",
      ],
    },
    {
      heading: "7. Tres números que confirman el nicho",
      paragraphs: [
        "Reseñas nuevas en los últimos 30 días. Número de vendedores distintos. Cambio del precio medio en 60 días. Reseñas subiendo, vendedores estables y precio plano significa un nicho sano.",
        "Reseñas subiendo pero vendedores duplicados en dos semanas significa que la oferta crece más rápido que la demanda. El precio caerá pronto. Entra con un lote pequeño y rápido, o no entres.",
        "Si el precio medio cayó más del 20% en 60 días, el nicho está maduro y el margen para un nuevo vendedor ya no existe.",
      ],
    },
    {
      heading: "8. El calendario del pedido",
      paragraphs: [
        "Si el plazo es de 20 días, pide en el primer mes de la tendencia. Un pedido hecho en el pico llega cuando el precio ya bajó.",
        "Haz la cuenta: fecha de pedido más producción más flete más aduana es la fecha en que está en tu estantería. Esa fecha debe quedar al menos tres semanas antes del pico esperado.",
        "Si la cuenta no sale, salta el producto. Siempre llega otra tendencia; el stock parado no se va.",
      ],
      bullets: [
        "Pedido + producción + flete + aduana = fecha en estantería",
        "Al menos 3 semanas antes del pico",
        "Si no cuadra, no lo compres",
      ],
    },
  ],
  "landed-cost-coste-real": [
    {
      heading: "6. Ejemplo línea por línea",
      paragraphs: [
        "Compras una unidad a 8. El flete añade 1,20, el arancel del 12% añade 0,96, el despacho y los documentos añaden 0,30. El coste real es 10,46, un 31% por encima del precio de catálogo.",
        "Precio 29, comisión 4,35, pago 0,87, envío 4,00, previsión de devolución 1,45. Quedan 8,33, cerca del 29%. Con el coste de catálogo habrías creído un 42%.",
        "Cuatro preguntas fijan el número: ¿incluye flete?, ¿quién paga el arancel?, ¿incluye embalaje?, ¿en qué moneda se paga?",
      ],
      bullets: [
        "Mercancía + flete + arancel + papeleo = coste real",
        "Comisiones, envío y devoluciones se restan aparte",
        "El coste de catálogo infla el beneficio",
      ],
    },
    {
      heading: "7. Sorpresas de divisa y embalaje",
      paragraphs: [
        "Los precios suelen estar en dólares o euros. Si la divisa se mueve un 5% entre pedido y pago, un pedido de 10.000 cuesta 500 más. Eso solo borra el margen.",
        "El embalaje casi nunca está en el precio. Caja, etiqueta, tarjeta y protección suman, y en productos pequeños pueden llegar al 10% del coste unitario.",
      ],
    },
    {
      heading: "8. Cuándo dejar el producto",
      paragraphs: [
        "Un coste real por encima del 45% del precio de venta no crece con publicidad. Al añadir publicidad, lo que queda se acerca a cero.",
        "Segundo caso: un arancel por encima del 20% hace difícil sostener el precio. Tercer caso: en una categoría con devoluciones por encima del 20%, un margen bajo el 35% no basta.",
        "Si cruzas uno de los tres, cambiar de producto es más rápido que forzar el precio.",
      ],
      bullets: [
        "Coste real por debajo del 45% del precio",
        "Evita aranceles muy altos",
        "Mantén un 35% de margen en categorías con devoluciones",
      ],
    },
  ],
  "investigacion-de-productos-amazon-fba": [
    {
      heading: "6. Todas las comisiones en una tabla",
      paragraphs: [
        "FBA no es una comisión. Referencia, preparación, almacenamiento mensual, almacenamiento largo y gestión de devoluciones son líneas distintas. La preparación depende del tramo de tamaño y del peso.",
        "Un centímetro puede cambiar el tramo y subir la comisión unitaria un dólar. Mide el producto tú mismo; no confíes en la cifra del proveedor.",
        "Construye la tabla en este orden: precio, comisión, preparación, almacenamiento, flete de entrada, arancel, devoluciones, publicidad. Lo que queda es el beneficio unitario.",
      ],
      bullets: [
        "Mide el producto tú mismo",
        "Separa almacenamiento normal y largo",
        "Incluye devoluciones desde el día uno",
      ],
    },
    {
      heading: "7. Los primeros tres meses reales",
      paragraphs: [
        "El mes uno suele perder dinero: la publicidad es alta y hay pocas reseñas. El mes dos se estabiliza con el ranking orgánico. El mes tres decide si el modelo funciona.",
        "La caja para esos tres meses se planifica antes del pedido. Quien gasta el dinero del stock y se queda sin presupuesto de anuncios, deja el producto en la estantería.",
      ],
    },
    {
      heading: "8. Productos que rechazar al inicio",
      paragraphs: [
        "Estacionales, frágiles, voluminosos y categorías donde los diez primeros tienen más de 5.000 reseñas. Los cuatro consumen caja rápido.",
        "Busca en cambio demanda todo el año, poco peso, nada frágil y un top ten con menos de 2.000 reseñas.",
      ],
      bullets: ["Estacional: no", "Frágil: no", "Voluminoso: no", "Top ten con más de 5.000 reseñas: no"],
    },
  ],
  "seleccion-de-nichos-etsy": [
    {
      heading: "6. Tres reglas para elegir nicho",
      paragraphs: [
        "Uno: el nicho gira alrededor de un regalo o un uso. «Bisutería» es demasiado amplio; «collar personalizado para una madre primeriza» es suficientemente estrecho.",
        "Dos: debe haber búsquedas sin gran presupuesto publicitario, porque las primeras ventas en Etsy llegan desde la búsqueda. Tres: el producto debe incluir trabajo manual o personalización; si no, la comparación de precios te arrastra.",
      ],
      bullets: ["Un regalo o un uso", "Demanda desde la búsqueda", "La personalización protege el precio"],
    },
    {
      heading: "7. La palabra clave en el título",
      paragraphs: [
        "El título debe contener la frase buscada en los primeros 40 caracteres. Las frases separadas por comas se leen y se indexan: «collar personalizado mamá, collar con nombre, regalo madre primeriza».",
        "No repitas las mismas palabras en las etiquetas. Añade variantes largas: «regalo nacimiento bebé», «bisutería personalizada».",
      ],
    },
    {
      heading: "8. Equilibrar precio y envío",
      paragraphs: [
        "El comprador de Etsy reacciona al coste de envío. Un producto de 18 con 9 de envío pierde el carrito. Incluir el envío en el precio y mostrar «envío gratis» sube la conversión.",
        "A la vez, bajar demasiado el precio daña la percepción de calidad. Calcula la media de los cinco primeros y colócate un 10% por debajo; un descuento mayor se lee como calidad baja.",
      ],
      bullets: ["Incluye el envío en el precio", "Un 10% por debajo de la media", "Los descuentos fuertes dañan la imagen"],
    },
  ],
  "de-dropshipping-a-marca": [
    {
      heading: "7. Un plan de seis meses",
      paragraphs: [
        "Mes uno: precios al por mayor del más vendido y una mejora de producto. Mes dos: diseño del embalaje y la tarjeta. Mes tres: primer pedido de stock.",
        "Mes cuatro: lista de correo y un mensaje por semana. Mes cinco: segundo producto para la misma audiencia. Mes seis: subir el precio un 15% y medir la reacción.",
        "Una persona puede seguir este calendario. El orden importa más que la velocidad.",
      ],
      bullets: ["Mes 1: precio y mejora", "Mes 2: embalaje", "Mes 3: primer stock", "Mes 6: prueba de precio"],
    },
    {
      heading: "8. Cómo financiar el stock",
      paragraphs: [
        "Financiar el primer pedido con el beneficio es lo más sano. El beneficio de 300 pedidos suele cubrirlo. Pedir deuda para el primero salta la prueba.",
        "Dimensiona el pedido en unos 60 días de ventas. Más bloquea caja; menos te deja sin stock.",
      ],
    },
    {
      heading: "9. Tres errores que debilitan la marca",
      paragraphs: [
        "Uno: vender el mismo producto con otro nombre cada mes. Dos: esconder la dirección de devolución. Tres: responder al soporte después de 48 horas.",
        "Los tres bajan la valoración y suben el coste publicitario. La operación es la parte del marketing que nadie ve.",
      ],
      bullets: ["Nombre estable", "Dirección de devolución visible", "Respuesta en 48 horas"],
    },
  ],
  "vender-desde-turquia": [
    {
      heading: "6. Comparar rutas de envío",
      paragraphs: [
        "El mensajero exprés entrega en 3 a 5 días y es el más caro. El correo económico tarda 10 a 20 días y el seguimiento es débil. El envío consolidado junta paquetes en un almacén y sale en bloque: coste unitario más bajo, menos control.",
        "Por debajo de 50 de valor, el económico es aceptable. Por encima, usa mensajería con seguimiento. Un paquete perdido sin seguimiento es tu pérdida.",
      ],
      bullets: ["Exprés: 3-5 días, caro", "Económico: 10-20 días, seguimiento débil", "Consolidado: más barato, menos control"],
    },
    {
      heading: "7. Una sola plantilla de documentos",
      paragraphs: [
        "Factura, lista de bultos, declaración de origen y documento de transporte en una carpeta. Para cada producto nuevo solo cambian el código aduanero y el peso.",
        "Si el peso del documento no coincide con el paquete, la aduana lo retiene. Pesa cada envío y actualiza el archivo.",
      ],
    },
    {
      heading: "8. Costes posteriores a la venta",
      paragraphs: [
        "Las devoluciones transfronterizas son más altas porque el comprador no vio el producto. Pon medida, peso y material en la ficha.",
        "En artículos baratos, un reembolso parcial suele ser más barato que una devolución. Cuando el envío cuesta más que el producto, esa regla se paga sola.",
      ],
      bullets: ["Medida y peso en la ficha", "Reembolso parcial en artículos baratos", "El envío no debe superar el precio"],
    },
  ],
  "imagenes-y-contenido-a-plus": [
    {
      heading: "7. La lista de planos: siete fotos",
      paragraphs: [
        "Uno: producto solo sobre blanco. Dos: en la mano para dar escala. Tres: en uso. Cuatro: detalle. Cinco: caja y contenido. Seis: comparativa. Siete: ambiente.",
        "Da a cada foto una pregunta que responder. En lugar de «que quede bonito», di al fotógrafo «esta foto responde a esta pregunta». El resultado se vuelve medible.",
        "Antes de disparar, encuentra el ángulo donde el producto se ve peor. Conocerlo enseña a arreglarlo, no solo a esconderlo.",
      ],
      bullets: ["Siete fotos, siete preguntas", "Una pregunta por foto", "Encuentra el peor ángulo primero"],
    },
    {
      heading: "8. Orden de los módulos A+",
      paragraphs: [
        "Módulo uno: el problema y para quién. Dos: el producto como solución. Tres: detalle y material. Cuatro: cómo se usa. Cinco: tabla comparativa. Seis: promesa de marca y garantía.",
        "Ese es el orden de las preguntas del comprador. Si lo cambias, la lectura baja.",
        "Un titular y como máximo 30 palabras por módulo. El texto largo no se lee en móvil.",
      ],
    },
    {
      heading: "9. Medir el efecto",
      paragraphs: [
        "Al cambiar la imagen principal, mira el porcentaje de clic. Al cambiar la dos y la tres, mira la conversión. Son dos medidas y dos decisiones distintas.",
        "Espera dos semanas y cambia una imagen cada vez. Cambiar cinco a la vez esconde cuál funcionó.",
      ],
      bullets: ["Imagen principal: clic", "Otras imágenes: conversión", "Un cambio cada vez"],
    },
  ],
  "plan-de-crecimiento-90-dias": [
    {
      heading: "7. El panel semanal",
      paragraphs: [
        "Cuatro números bastan: visitas, añadir al carrito, margen de contribución y tasa de devolución. Anótalos en la misma tabla cada lunes. Tras doce semanas la tendencia es clara.",
        "Si un número empeora dos semanas seguidas, cambia el plan. Una semana mala es normal; dos son una señal.",
        "Mantenlo simple: cuatro números, doce filas. Más complica la decisión.",
      ],
      bullets: ["Visitas", "Añadir al carrito", "Margen de contribución", "Devoluciones"],
    },
    {
      heading: "8. Repartir el presupuesto",
      paragraphs: [
        "El 40% del presupuesto de prueba va a las primeras cuatro semanas, el 35% a las semanas cinco a ocho y el 25% a las últimas cuatro. Al principio se prueba producto y oferta; al final se escala el ganador.",
        "Gastar todo en la primera semana es el error más común. Si el dinero termina antes que los datos, el plan se para.",
      ],
    },
    {
      heading: "9. Decidir en el día 90",
      paragraphs: [
        "Tres resultados: escalar, corregir o parar. Escala cuando el margen es positivo y las devoluciones están bajo objetivo. Corrige cuando hay tráfico pero no conversión.",
        "Parar es la decisión más difícil y la que más dinero ahorra. Si el producto vende pero no gana, el problema es el modelo, no solo el precio.",
      ],
      bullets: ["Escalar: beneficio y pocas devoluciones", "Corregir: tráfico sin conversión", "Parar: ventas sin beneficio"],
    },
  ],
  "analisis-de-competencia-por-asin": [
    {
      heading: "6. Una tabla para diez listados",
      paragraphs: [
        "Columnas: ASIN, precio, reseñas, valoración, número de variantes, tipo de vendedor y stock. Rellenar diez filas lleva 20 minutos y da el mercado de un vistazo.",
        "Busca tres cosas: dónde se agrupan los precios, dónde las reseñas se vuelven un muro y qué variante falta. Esas tres fijan tu entrada.",
        "Si los puestos 10 y 20 tienen menos de 500 reseñas, el mercado está abierto. Si el puesto 10 tiene más de 3.000, seis meses no bastan.",
      ],
      bullets: ["Dónde está el grupo de precios", "Dónde empieza el muro de reseñas", "Qué variante falta"],
    },
    {
      heading: "7. Leer el historial de precio",
      paragraphs: [
        "Mira los últimos 90 días. Un listado que descuenta cada semana dice que su margen es fino. Uno que nunca descuenta dice que la demanda no es sensible al precio.",
        "Dos patrones significan dos tipos de vendedor: uno que liquida stock y otro que construye marca. Únete al segundo.",
      ],
    },
    {
      heading: "8. Contar reseñas y leerlas",
      paragraphs: [
        "Lee las reseñas de tres estrellas de los diez primeros. Diez reseñas son un buen inicio. Si la misma queja aparece tres veces, hay un problema sin resolver.",
        "Si puedes mostrar el arreglo en una imagen, puedes subir el precio. Si no puedes mostrarlo, el arreglo no cambia la compra.",
      ],
      bullets: ["Lee las de tres estrellas", "Tres quejas iguales son una oportunidad", "Muestra el arreglo"],
    },
  ],
  "mineria-de-resenas": [
    {
      heading: "6. Errores al recoger datos",
      paragraphs: [
        "Leer solo las malas reseñas engaña. Las de cinco estrellas dicen por qué gustó, que es la parte que debes conservar.",
        "Mezclar fechas es otro error. La queja de un modelo viejo puede estar resuelta. Céntrate en los últimos doce meses.",
        "El tercer error es usar una sola plataforma. El mismo producto vende a públicos distintos; comparar dos fuentes aclara el patrón.",
      ],
      bullets: ["Lee también las de cinco estrellas", "Limita a los últimos 12 meses", "Recoge de dos plataformas"],
    },
    {
      heading: "7. Convertir la queja en diseño",
      paragraphs: [
        "«Se rompe rápido» debe convertirse en una decisión: grosor de la bisagra, del material o del embalaje. Una queja vaga pide un cambio concreto.",
        "Calcula el coste. Un cambio que añade 0,40 por unidad y baja las devoluciones cinco puntos es rentable. Si no, es solo un coste más.",
        "Muestra el cambio al proveedor con una foto o un dibujo. La descripción verbal se malinterpreta.",
      ],
    },
    {
      heading: "8. Contarlo al cliente",
      paragraphs: [
        "Una mejora que nadie ve no sostiene un precio mayor. Muestra la diferencia en una foto y escríbela en una línea: «bisagra de doble costura».",
        "Repite esa línea en las preguntas frecuentes. Cuando el comprador encuentra la respuesta donde aparece la duda, no devuelve el producto.",
      ],
      bullets: ["Muestra la diferencia", "Una línea clara", "Repítelo en las preguntas"],
    },
  ],
  "precio-y-buy-box": [
    {
      heading: "6. Construir la escalera de precios",
      paragraphs: [
        "Tres pasos: unidad, pack de dos, caja de regalo. La unidad se compara entre vendedores; los packs no. Los packs protegen el margen.",
        "Ejemplo: unidad 24, pack de dos 39, caja 49. Si la segunda unidad cuesta 6, el pack gana 9 más y el comprador ve un ahorro del 19%.",
        "Mantén el paso más bajo por encima del 25% de margen. Creces el pack, no el descuento.",
      ],
      bullets: ["Unidad: comparable", "Pack: no comparable, protege margen", "El paso más bajo por encima del 25%"],
    },
    {
      heading: "7. Errores que pierden el Buy Box",
      paragraphs: [
        "Quedarse sin stock, enviar tarde, cancelar pedidos y una tasa alta de defectos. En los cuatro casos la caja se pierde, sea cual sea el precio.",
        "Otro error: listar unidades nuevas y renovadas en el mismo ASIN. El comprador se queja y la valoración baja.",
        "Cuando pierdes la caja, revisa los últimos 30 días de envíos antes de tocar el precio.",
      ],
      bullets: ["Sin stock se pierde la caja", "La cancelación es la pérdida más rápida", "No mezcles estados en un ASIN"],
    },
    {
      heading: "8. ¿Descuento o pack?",
      paragraphs: [
        "El descuento dice «espera». El pack dice «llévate más». El segundo sube el valor del pedido; el primero baja el precio esperado.",
        "A veces hace falta un descuento para liquidar stock. Úsalo como campaña con fecha de fin. El descuento permanente acaba con el efecto del descuento.",
      ],
    },
  ],
  "investigacion-productos-fba-numeros": [
    {
      heading: "6. Modelo de 300 unidades, línea por línea",
      paragraphs: [
        "Producto 6,50, flete de entrada 0,90 por unidad, arancel 0,78. Coste real 8,18. Precio 27,90, comisión 4,19, preparación 4,60, almacenamiento 0,22, devoluciones 1,40, publicidad 3,35.",
        "El margen de contribución es 6,06 por unidad, cerca del 22%. En 300 unidades son 1.818 antes de costes fijos. Es un producto fino: un dólar más de publicidad borra el beneficio.",
        "Subir el precio dos dólares lleva el margen a 8,06 y el modelo funciona. La palanca es el precio, no el proveedor.",
      ],
      bullets: ["El coste real incluye el flete de entrada", "Un 22% es fino con tráfico pagado", "Prueba el precio antes de cambiar de proveedor"],
    },
    {
      heading: "7. La caja que necesitas para seis meses",
      paragraphs: [
        "300 unidades a 8,18 son 2.454. Tres meses de publicidad a 25 al día son unos 2.250. Almacenamiento y devoluciones de seis meses añaden unos 400. Total: unos 5.100.",
        "Si eso es más de lo que puedes perder sin estrés, pide 150 unidades. Un lote menor prueba el mercado y mantiene vivo el presupuesto de anuncios.",
      ],
    },
    {
      heading: "8. Cuando los números dicen no",
      paragraphs: [
        "Margen por debajo del 25%, caja necesaria por encima de tu límite y un muro de reseñas de más de 3.000 en el puesto diez. Dos de estos juntos significan parar.",
        "Escribe los tres números antes de pedir. Un producto rechazado en una hoja de cálculo no cuesta nada.",
      ],
      bullets: ["Margen por encima del 25%", "Caja dentro del límite", "Muro de reseñas por debajo de 3.000"],
    },
  ],
};
