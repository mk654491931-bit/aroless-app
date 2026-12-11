import type { BlogPost } from "./index";

/**
 * İspanyolca yazılar — ikinci set.
 *
 * Slug'lar İspanyolca aramayı hedefler. Görseller mevcut 20 görselden
 * dönüşümlü kullanılır; her yazının kendi alt metni vardır.
 */
export const POSTS_ES_2: BlogPost[] = [
  {
    slug: "verificacion-de-proveedores",
    title: "Cómo verificar un proveedor: 12 controles antes de pagar el anticipo",
    description:
      "Comprueba licencia, fábrica, muestras, certificados y condiciones de pago en un día de trabajo. Señales de alerta que aparecen antes de enviar el dinero.",
    category: "Tedarik",
    date: "2026-12-09",
    readMinutes: 10,
    image: "/blog/tedarikci-dogrulama.jpg",
    imageAlt: "Documentos de proveedor y muestras de producto sobre una mesa",
    keywords: [
      "verificar proveedor",
      "proveedor fiable",
      "estafa alibaba",
      "comprar a proveedores chinos",
    ],
    intro: [
      "La mayoría de las pérdidas en abastecimiento no vienen del precio. Vienen de pagar a un proveedor que nunca verificaste. Un anticipo enviado a una empresa que no puede mostrar fábrica, número fiscal ni cuenta bancaria a su nombre es dinero que no recuperas.",
      "Esta lista se completa en un día y es el seguro más barato del comercio electrónico. Úsala antes de cada primer pedido.",
    ],
    sections: [
      {
        heading: "1. El nombre legal debe coincidir con la cuenta bancaria",
        paragraphs: [
          "Pide el documento de constitución de la empresa y los datos bancarios en el mismo hilo de mensajes. El titular debe ser la empresa, no una persona ni un tercero en otra ciudad. Pagar a cuentas personales es el patrón más común del fraude.",
          "Comprueba el número de registro en el registro público de empresas del país. Dos minutos de búsqueda eliminan la mayor parte del riesgo.",
        ],
        bullets: [
          "Titular de la cuenta igual al nombre de la empresa",
          "Número de registro localizable en un registro público",
          "Banco en el mismo país que la fábrica declarada",
        ],
      },
      {
        heading: "2. Prueba de que la fábrica existe",
        paragraphs: [
          "Una foto de catálogo no es una prueba. Pide una videollamada donde la persona camine desde la entrada hasta la línea de producción y muestre la máquina fabricando tu categoría. Pide que escriban la fecha de hoy en un papel y lo muestren.",
          "Si el proveedor rechaza la videollamada pero envía un vídeo grabado, trátalo como intermediario. No es malo por sí mismo, pero no hablas con el fabricante y el precio lleva un margen invisible.",
        ],
      },
      {
        heading: "3. Los certificados deben corresponder al producto",
        paragraphs: [
          "Los proveedores envían certificados ISO que no dicen nada de tu artículo. Lo que importa es el informe del modelo exacto: composición del material, norma de seguridad y, en electrónica, la documentación CE o FCC con número de informe.",
          "Abre el informe y comprueba tres cosas: el modelo coincide con tu muestra, el laboratorio está acreditado y la fecha es de los últimos dos años.",
        ],
      },
      {
        heading: "4. Compra una muestra y mídela",
        paragraphs: [
          "Nunca aceptes una muestra gratuita. Una muestra gratis se prepara para ti. Una muestra pagada sale de la misma línea que tu pedido futuro. Pésala, mídela, lávela, déjala caer y compara con las fotos del anuncio.",
          "Anota la diferencia entre la muestra y la descripción. Esa nota será la cláusula de calidad de tu contrato.",
        ],
      },
      {
        heading: "5. Lee las condiciones de pago como un contrato",
        paragraphs: [
          "Un 30% de anticipo y un 70% antes del envío es normal. El 100% por adelantado es una alerta. También lo es pedir el pago a la cuenta de un amigo, en criptomonedas o con tarjetas regalo.",
          "Usa la opción de garantía comercial o escrow cuando la plataforma la ofrezca. La comisión es pequeña comparada con perder el anticipo.",
        ],
      },
      {
        heading: "6. Señales de alerta que terminan la conversación",
        paragraphs: [
          "Precios muy por debajo del mercado, un cambio de cuenta bancaria a mitad del pedido, presión para pagar antes de un festivo y negativa a firmar una orden de compra simple.",
          "Una señal es una pregunta. Dos señales significan buscar otro proveedor. Siempre hay otros.",
        ],
        bullets: [
          "Nuevos datos bancarios enviados por correo",
          "Solo almacén, sin dirección de fábrica",
          "Ninguna respuesta a la videollamada",
          "Anticipo exigido antes de cualquier documento",
        ],
      },
    ],
    takeaways: [
      "Verifica el nombre legal contra la cuenta bancaria antes de pagar.",
      "La videollamada desde la línea de producción es la prueba más rápida.",
      "Los informes deben coincidir con tu modelo exacto y ser recientes.",
      "Paga la muestra: las muestras gratis esconden la calidad real.",
      "Dos señales de alerta bastan para cambiar de proveedor.",
    ],
    faq: [
      {
        q: "¿Cuánto tarda verificar un proveedor?",
        a: "Un día de trabajo si responde rápido. La videollamada y los documentos llevan una hora; la muestra, el resto.",
      },
      {
        q: "¿Un intermediario es siempre mala señal?",
        a: "No. Un buen intermediario controla calidad y envío. El problema es cuando oculta que no es la fábrica.",
      },
    ],
  },
  {
    slug: "negociar-moq-alibaba",
    title: "Cómo bajar el MOQ en Alibaba: mensajes, números y momento",
    description:
      "Te piden 1.000 unidades y necesitas 100. Cómo negociar un mínimo menor sin perder el precio, con plantillas de mensaje listas.",
    category: "Tedarik",
    date: "2026-12-08",
    readMinutes: 9,
    image: "/blog/alibaba-moq-pazarlik.jpg",
    imageAlt: "Dos personas negociando un pedido con listas de precios impresas",
    keywords: ["moq alibaba", "bajar pedido mínimo", "negociar moq", "compras por lotes pequeños"],
    intro: [
      "La primera cotización casi nunca es el mínimo real. El proveedor pone un MOQ alto para filtrar compradores que no repetirán, y lo baja cuando cree que vas en serio.",
      "La clave es bajar la cantidad sin pedir descuento al mismo tiempo. No puedes ganar las dos cosas en un solo mensaje.",
    ],
    sections: [
      {
        heading: "1. Pide la curva de coste, no un favor",
        paragraphs: [
          "En lugar de escribir «¿puedes hacer 100 piezas?», pide el precio para 100, 300 y 1.000. Ahora hablas de su estructura de coste, no de tu presupuesto, y la mayoría responde con una tabla real.",
          "De esa tabla ves el coste fijo de preparación. Si el precio a 100 es un 30% más alto que a 1.000, la diferencia es preparación y merma: negociable. Si es un 300% más alto, el mínimo es un lote de máquina y conviene otro proveedor.",
        ],
      },
      {
        heading: "2. Ofrece un pedido de prueba con continuidad por escrito",
        paragraphs: [
          "Los proveedores bajan el MOQ a quien describe un pedido repetido con fecha. Di qué harás después de la prueba: canal, cantidad y mes.",
          "Sé honesto. Una promesa incumplida cuesta la relación y el proveedor no priorizará tu segundo pedido.",
        ],
        bullets: [
          "Indica cantidad de prueba y fecha de entrega",
          "Indica volumen mensual esperado después",
          "Ofrece pagar un pequeño coste de preparación",
        ],
      },
      {
        heading: "3. Acepta un precio unitario mayor por un lote menor",
        paragraphs: [
          "Menos cantidad significa más coste unitario. Es justo. Calcula el efectivo total, no el precio unitario: 100 unidades a 4,20 puede ser mejor primer pedido que 1.000 a 3,10, porque tu dinero queda libre para publicidad.",
          "Fija un techo antes de escribir: el precio al que el producto aún deja un 25% de margen neto. No lo cruces por conseguir un lote pequeño.",
        ],
      },
      {
        heading: "4. Usa color y embalaje como moneda de cambio",
        paragraphs: [
          "El proveedor paga por número de referencias, no por número de unidades. Ofrece empezar con un color y un diseño de embalaje. Eso suele eliminar la objeción del MOQ.",
          "Añade colores después de la primera venta. También reduce tu riesgo de inventario, que vale más que el descuento.",
        ],
      },
      {
        heading: "5. Elige el momento en su calendario",
        paragraphs: [
          "Las dos semanas antes del Año Nuevo chino son el peor momento para negociar y el mejor para reservar hueco después. Pregunta cuándo está vacía su línea.",
          "El proveedor valora a quien planifica con su calendario. Un mensaje que nombre la ventana de producción hace más que tres rondas de precio.",
        ],
      },
    ],
    takeaways: [
      "Pide precios para tres cantidades en lugar de discutir un número.",
      "Cambia precio unitario más alto por un primer lote pequeño.",
      "Un color y un embalaje eliminan la mayoría de objeciones de MOQ.",
      "No prometas un pedido repetido que no puedes hacer.",
      "Calcula el efectivo necesario, no solo el coste unitario.",
    ],
    faq: [
      {
        q: "¿Qué MOQ es realista en el primer pedido?",
        a: "Entre 100 y 300 unidades para productos simples si aceptas un color y un precio unitario mayor.",
      },
      {
        q: "¿Debo pagar un coste de preparación?",
        a: "Sí, si es pequeño y desbloquea un lote de prueba. Pídelo en la factura para que no se repita.",
      },
    ],
  },
  {
    slug: "seo-de-listados-amazon",
    title: "SEO en Amazon: título, viñetas y palabras clave que posicionan",
    description:
      "Estructura práctica para títulos, viñetas y términos de búsqueda en Amazon, con límites de caracteres y errores que bloquean la indexación.",
    category: "Pazaryeri",
    date: "2026-12-07",
    readMinutes: 10,
    image: "/blog/amazon-listing-seo.jpg",
    imageAlt: "Borrador de listado de Amazon en pantalla con notas de palabras clave",
    keywords: ["seo amazon", "optimizar titulo amazon", "palabras clave amazon", "algoritmo a9"],
    intro: [
      "Amazon no posiciona el mejor texto. Posiciona el listado que coincide con una búsqueda, convierte el clic y retiene al cliente. El texto es la parte que controlas directamente.",
      "Esta es la estructura que usamos en cada ASIN nuevo: una palabra clave principal, un título que se lee como producto, viñetas que responden objeciones y términos ocultos sin repeticiones.",
    ],
    sections: [
      {
        heading: "1. Una palabra clave principal por listado",
        paragraphs: [
          "Un listado que apunta a cinco palabras iguales no posiciona para ninguna. Elige una frase con volumen real y competencia alcanzable, y construye el título alrededor.",
          "Coloca la palabra clave al inicio del título. Amazon pesa más las primeras palabras y en móvil el título se corta hacia los 70 caracteres.",
        ],
        bullets: [
          "Palabra clave en los primeros 70 caracteres",
          "Marca en segundo lugar",
          "Talla, cantidad o especificación clave después",
        ],
      },
      {
        heading: "2. Viñetas que responden, no que describen",
        paragraphs: [
          "Cada viñeta responde una pregunta previa a la compra: ¿me servirá?, ¿se rompe?, ¿cómo lo limpio?, ¿qué incluye la caja? Empieza con una etiqueta de dos a cuatro palabras en mayúsculas y sigue con una frase clara.",
          "Mantén cada viñeta por debajo de 200 caracteres. Las largas se cortan en móvil y el argumento fuerte desaparece.",
        ],
      },
      {
        heading: "3. Términos ocultos sin repetir",
        paragraphs: [
          "El campo oculto tiene límite de bytes, no de palabras. No repitas palabras que ya están en el título; Amazon las indexa igual. Usa sinónimos, errores de escritura, términos en inglés si vendes allí y frases de uso.",
          "No necesitas comas. Los espacios separan términos y cada duplicado desperdicia espacio.",
        ],
      },
      {
        heading: "4. Corrige lo que bloquea la indexación",
        paragraphs: [
          "Los listados pierden indexación cuando el título incluye palabras promocionales, mayúsculas totales, emojis, nombre del vendedor o afirmaciones de precio. Las reglas de categoría también limitan el título.",
          "Comprueba buscando tu ASIN más una palabra. Si el producto no aparece, esa palabra no está indexada.",
        ],
      },
      {
        heading: "5. Conecta el texto con las imágenes",
        paragraphs: [
          "La imagen principal gana el clic; de la dos a la seis ganan la venta. Cada una de las cinco primeras debe responder una viñeta. Si la viñeta tres dice que cabe un portátil de 15 pulgadas, la imagen tres lo muestra.",
          "Texto e imágenes con la misma historia suben la conversión, y la conversión es la señal de posicionamiento que más controlas.",
        ],
      },
      {
        heading: "6. Mide y cambia una cosa cada vez",
        paragraphs: [
          "Cambia el título esta semana y las viñetas la siguiente. Si cambias todo a la vez nunca sabrás qué funcionó.",
          "Sigue el porcentaje de sesión y de conversión en los informes. Más sesiones con conversión plana significa que el texto atrae al comprador equivocado.",
        ],
      },
    ],
    takeaways: [
      "Una palabra clave principal por listado, al inicio del título.",
      "Viñetas como respuestas, por debajo de 200 caracteres.",
      "Términos ocultos sin repetir y sin comas.",
      "El lenguaje promocional y las mayúsculas pueden bloquear la indexación.",
      "Cambia un elemento por semana y mide la conversión.",
    ],
    faq: [
      {
        q: "¿Cuántas palabras clave debe tener el título?",
        a: "Dos o tres frases naturales. Meter más lo hace ilegible y no añade posicionamiento.",
      },
      {
        q: "¿Sirven todavía los términos ocultos?",
        a: "Sí, para sinónimos y errores que no caben en el texto visible. Son un complemento, no un sustituto del título.",
      },
    ],
  },
  {
    slug: "tendencias-productos-tiktok-shop",
    title: "Tendencias en TikTok Shop: cómo leer una moda antes del pico",
    description:
      "Qué señales muestran que un producto sigue subiendo, cómo separar un pico corto de una tendencia duradera y cuándo dejar de comprar inventario.",
    category: "Ürün Araştırması",
    date: "2026-12-06",
    readMinutes: 9,
    image: "/blog/tiktok-shop-urun-trendleri.jpg",
    imageAlt: "Móvil con vídeos cortos de producto y gráfico en ascenso",
    keywords: ["tiktok shop productos", "productos tendencia 2026", "producto viral", "investigacion de producto"],
    intro: [
      "TikTok crea demanda más rápido que cualquier otro canal y la destruye igual de rápido. Comprar inventario en la cima del pico es la forma habitual de perder dinero con un producto que parecía ganador.",
      "Necesitas tres señales antes de pedir: más vídeos cada semana, varios vendedores sin stock y un precio que deje margen después del envío.",
    ],
    sections: [
      {
        heading: "1. Cuenta vídeos, no visualizaciones",
        paragraphs: [
          "Un vídeo con dos millones de visitas es un accidente. Cuarenta vídeos de cuentas distintas con 20.000 a 200.000 visitas es una tendencia. Cuenta cuántos creadores publicaron el mismo producto en los últimos siete días.",
          "Si el número sube cada semana, la demanda crece. Si está plano y las visitas bajan, el pico pasó.",
        ],
      },
      {
        heading: "2. Los agotados confirman la demanda",
        paragraphs: [
          "Cuando varios vendedores se quedan sin stock, la demanda supera la oferta. Esa es tu ventana: un lote pequeño llega mientras la gente sigue buscando.",
          "Sigue los mismos cinco listados durante una semana. Un listado que vende 300 unidades al día y repone cada tres días es un mercado real.",
        ],
        bullets: [
          "Ventas subiendo más rápido que nuevos vendedores",
          "Agotados repetidos en los cinco primeros",
          "Comentarios preguntando dónde comprar",
        ],
      },
      {
        heading: "3. Prueba el techo de precio pronto",
        paragraphs: [
          "Los productos virales suelen venderse con descuento las primeras semanas. Mira el precio original y si los compradores lo aceptan. Si todo el mercado vende al precio rebajado, tu margen será fino desde el día uno.",
          "Calcula peso y volumen antes de pedir. Un producto ligero sobrevive una guerra de precios; uno voluminoso no.",
        ],
      },
      {
        heading: "4. Decide la salida antes de entrar",
        paragraphs: [
          "Escribe la fecha en la que dejarás de reponer. Las tendencias suelen durar de ocho a catorce semanas desde el primer vídeo viral hasta la caída del precio.",
          "Planifica vender el último lote a coste. El inventario que queda después de la tendencia es pérdida total, no venta lenta.",
        ],
      },
      {
        heading: "5. Construye el segundo producto con la misma audiencia",
        paragraphs: [
          "La audiencia vale más que el producto. Si 5.000 personas te compraron un corrector de postura, mirarán el siguiente producto que les muestres.",
          "Recoge correos desde el primer día. Así una tendencia se convierte en una tienda y no en un pico.",
        ],
      },
    ],
    takeaways: [
      "Cuenta creadores únicos por semana, no visitas totales.",
      "Los agotados en varios vendedores confirman la demanda.",
      "Comprueba si el mercado acepta el precio completo.",
      "Fija una fecha de salida y deja de reponer antes de la caída.",
      "Usa a los compradores de la tendencia para lanzar el siguiente producto.",
    ],
    faq: [
      {
        q: "¿Cuánto dura una tendencia de TikTok?",
        a: "Normalmente de ocho a catorce semanas desde el primer vídeo viral. Algunas categorías se repiten por temporada.",
      },
      {
        q: "¿Es tarde si ya hay muchos vídeos?",
        a: "No siempre. Si hay agotados y reseñas recientes, aún queda espacio para un lote pequeño y rápido.",
      },
    ],
  },
  {
    slug: "ganchos-anuncios-ugc",
    title: "Ganchos para anuncios UGC: 15 aperturas que paran el scroll",
    description:
      "Por qué la mayoría de anuncios UGC muere en tres segundos, cómo escribir ganchos con el lenguaje del cliente y un plan de prueba con poco presupuesto.",
    category: "Pazarlama",
    date: "2026-12-05",
    readMinutes: 9,
    image: "/blog/ugc-reklam-hooklari.jpg",
    imageAlt: "Creadora grabando un vídeo de producto con el móvil en un trípode",
    keywords: ["anuncios ugc", "ganchos publicitarios", "creatividades tiktok", "anuncios facebook"],
    intro: [
      "Un anuncio UGC no es un testimonio. Es una historia corta que parece una amiga hablando con otra amiga, y los primeros tres segundos deciden si alguien escucha el resto.",
      "Los ganchos no son frases ingeniosas. Son la frase exacta que usó un cliente al describir el problema. Tu trabajo es recoger esas frases y ponerlas en pantalla.",
    ],
    sections: [
      {
        heading: "1. Saca los ganchos de reseñas y mensajes de soporte",
        paragraphs: [
          "Lee las reseñas de una y tres estrellas de la competencia. La queja es el gancho: «me dolía la espalda a las tres de la tarde» gana a «soporte ergonómico para la postura». Antes de mostrar la solución, el cliente debe reconocerse en la escena: el cajón desordenado, el cable enredado, la camisa que no se queda dentro.",
          "El reconocimiento te compra los siguientes cinco segundos. Ahí entra el producto.",
        ],
        bullets: [
          "El problema con las palabras del cliente",
          "El momento en que abandonó la solución anterior",
          "El resultado que describe después de comprar",
        ],
      },
      {
        heading: "2. No muestres el producto en el primer segundo",
        paragraphs: [
          "Gancho, prueba, resultado y llamada a la acción. Cuatro tiempos en menos de veinte segundos. Cada segundo extra baja la finalización y sube el coste por clic.",
          "Corta la introducción entera. Nadie necesita saber quién eres antes de saber por qué le importa.",
        ],
      },
      {
        heading: "3. Prueba ganchos, no anuncios completos",
        paragraphs: [
          "Mantén el mismo cuerpo y edita tres aperturas distintas. Ejecútalas con el mismo presupuesto tres días. Compara primero la retención a tres segundos y después el clic.",
          "Un gancho con buena retención y pocos clics trae la audiencia equivocada. Un gancho sin retención no tiene futuro, por buena que sea la imagen del producto.",
        ],
      },
      {
        heading: "4. Renueva antes de que caiga el rendimiento",
        paragraphs: [
          "La fatiga creativa es predecible. Cuando la frecuencia pasa de tres y el clic baja tres días seguidos, el anuncio está cansado. Prepara los dos ganchos siguientes con antelación.",
          "Reutiliza el gancho ganador con material nuevo. La apertura es lo caro de encontrar; el vídeo es barato de cambiar.",
        ],
      },
    ],
    takeaways: [
      "Escribe ganchos con frases reales de clientes.",
      "No muestres el producto en el primer segundo.",
      "Cuatro tiempos en menos de veinte segundos.",
      "Prueba aperturas con el mismo cuerpo y presupuesto igual.",
      "Vigila la frecuencia y prepara sustitutos pronto.",
    ],
    faq: [
      {
        q: "¿Necesito un creador profesional?",
        a: "No. Un móvil con luz natural y una persona real hablando convierte mejor que un vídeo de estudio en la mayoría de categorías.",
      },
      {
        q: "¿Cuánto presupuesto necesita una prueba creativa?",
        a: "Lo suficiente para unas 2.000 impresiones por variante. Menos que eso es ruido.",
      },
    ],
  },
  {
    slug: "economia-unitaria-margen",
    title: "Economía unitaria: el cálculo de beneficio que va antes de todo",
    description:
      "Margen de contribución, CAC, ROAS de equilibrio y recuperación en un ejemplo real. Deja de juzgar un producto por su precio de venta.",
    category: "Maliyet & Kâr",
    date: "2026-12-04",
    readMinutes: 10,
    image: "/blog/birim-ekonomi-kar-hesabi.jpg",
    imageAlt: "Calculadora, factura y hoja de cálculo de beneficio sobre una mesa",
    keywords: ["economia unitaria", "margen de contribucion", "roas de equilibrio", "beneficio ecommerce"],
    intro: [
      "Un producto que se vende a 40 euros y cuesta 10 puede perder dinero. El número que importa es lo que queda después de cada coste variable, por unidad y por pedido.",
      "Este es el cálculo que hacemos antes de cualquier compra de inventario. Tarda diez minutos y evita la mayoría de las malas decisiones.",
    ],
    sections: [
      {
        heading: "1. Empieza por el coste real puesto en almacén",
        paragraphs: [
          "El coste real es precio del producto más flete, aranceles, inspección y comisiones de pago del lado del proveedor. Siempre es mayor que la cotización.",
          "Suma un 3% de margen por movimiento de divisa y un 2% por unidades dañadas. Son líneas pequeñas que deciden si el producto es rentable. A continuación resta comisión del marketplace, comisión de pago, envío al cliente, previsión de devoluciones y embalaje. Lo que queda es el margen de contribución: el dinero que paga la publicidad y los costes fijos.",
        ],
        bullets: [
          "Precio de venta menos costes variables = margen de contribución",
          "El margen paga primero la publicidad, luego los fijos",
          "Por debajo del 25% no hay espacio para un mes malo",
        ],
      },
      {
        heading: "2. Calcula el ROAS de equilibrio antes de lanzar",
        paragraphs: [
          "El ROAS de equilibrio es el precio de venta dividido por el margen de contribución. Un producto de 40 euros con 16 de margen está en equilibrio con un ROAS de 2,5.",
          "Escribe ese número en la pared. Cada decisión de publicidad se compara con él, no con una sensación sobre la creatividad.",
        ],
      },
      {
        heading: "3. Añade la tasa de recompra",
        paragraphs: [
          "Un primer pedido en equilibrio puede ser excelente si el 30% de los compradores vuelve. Modela el mes uno, dos y tres con la recompra incluida.",
          "Si el producto no se recompra, el primer pedido debe ser rentable por sí mismo. No planifiques una segunda venta que no ocurrirá.",
        ],
      },
      {
        heading: "4. Somete los números a estrés",
        paragraphs: [
          "Ejecuta el modelo con un coste 10% mayor, un precio 10% menor y una tasa de devolución 20% mayor. Si el producto sobrevive a los tres, es sólido.",
          "La mayoría falla uno de los tres. Mejor saberlo en una hoja de cálculo que en un almacén.",
        ],
      },
    ],
    takeaways: [
      "Usa el coste puesto en almacén, nunca la cotización.",
      "El margen de contribución debe ser al menos el 35% del precio.",
      "ROAS de equilibrio = precio dividido por margen de contribución.",
      "Modela recompras solo cuando existen.",
      "Prueba coste, precio y devoluciones con estrés.",
    ],
    faq: [
      {
        q: "¿Qué margen de contribución es bueno?",
        a: "El 35% o más con tráfico pagado. Las suscripciones pueden funcionar con menos por los ingresos recurrentes.",
      },
      {
        q: "¿El coste publicitario entra en la economía unitaria?",
        a: "Mantenlo aparte. El margen dice cuánto puedes gastar; el CAC dice cuánto gastas de verdad.",
      },
    ],
  },
  {
    slug: "reducir-tasa-devoluciones",
    title: "Cómo bajar las devoluciones: 9 arreglos para moda y hogar",
    description:
      "Las devoluciones se comen el margen calculado. Corrige tallas, fotos, embalaje y mensajes posteriores a la compra.",
    category: "Büyüme",
    date: "2026-12-03",
    readMinutes: 9,
    image: "/blog/iade-orani-dusurmek.jpg",
    imageAlt: "Paquete preparado para una devolución en una mesa de almacén",
    keywords: ["reducir devoluciones", "devoluciones ecommerce", "guia de tallas", "coste de devolucion"],
    intro: [
      "Una tasa de devolución del 25% no cuesta el 25% de los ingresos. Cuesta el envío de ida y vuelta, el reempaquetado, la publicidad perdida y el riesgo de no poder revender el artículo a precio completo.",
      "En moda el coste real por devolución suele ser 1,5 veces el envío. Suficiente para convertir un producto sano en uno en equilibrio.",
    ],
    sections: [
      {
        heading: "1. Publica medidas, no tallas",
        paragraphs: [
          "Una tabla con S, M y L es una adivinanza. Una tabla con pecho, cintura y largo en centímetros es una decisión. Añade altura, peso y talla de la modelo en la foto.",
          "Los productos con tabla medida reciben menos devoluciones por «queda pequeño». Es el arreglo más barato que existe.",
        ],
      },
      {
        heading: "2. Muestra el color real y el material",
        paragraphs: [
          "La luz de estudio convierte el azul marino en azul. El comprador devuelve lo que no coincide con la foto. Añade una foto con luz de día y un vídeo corto donde se vea el color. Para reducir quejas, indica también la entrega exacta y una foto de la talla en uso.",
        ],
      },
      {
        heading: "3. Fija expectativas antes del envío",
        paragraphs: [
          "Un correo de confirmación con fecha de entrega, talla pedida y enlace a la tabla de tallas reduce cancelaciones por cambio de opinión.",
          "En preventa, indica la fecha exacta de envío. El silencio genera cancelaciones.",
        ],
      },
      {
        heading: "4. Convierte la devolución en dato",
        paragraphs: [
          "Pregunta un solo motivo: talla, calidad, color, daño o cambio de opinión. Etiqueta cada respuesta. Después de 50 devoluciones verás una causa dominante.",
          "Arregla esa causa primero. Casi siempre es la tabla de tallas o una foto que engaña.",
        ],
      },
      {
        heading: "5. Incluye la devolución en el precio",
        paragraphs: [
          "Suma el coste esperado de devolución a la economía unitaria. Un 15% de devoluciones con 8 euros de coste es 1,20 euros por pedido. Si el margen no lo aguanta, el precio está mal.",
          "No escondas el coste rechazando devoluciones. En la mayoría de mercados la ley ya da ese derecho al comprador.",
        ],
      },
    ],
    takeaways: [
      "Usa una tabla de medidas, no solo letras.",
      "Muestra el color real y describe el material.",
      "Envía la fecha de entrega al confirmar el pedido.",
      "Etiqueta cada devolución con un motivo y corrige el principal.",
      "Incluye el coste esperado de devolución en el margen.",
    ],
    faq: [
      {
        q: "¿Qué tasa de devolución es normal?",
        a: "Entre el 5% y el 10% en hogar y entre el 15% y el 30% en moda.",
      },
      {
        q: "¿Las devoluciones gratis se pagan solas?",
        a: "Solo si la tasa se mantiene baja. Pruébalo un mes con pedidos etiquetados antes de hacerlo permanente.",
      },
    ],
  },
  {
    slug: "auditoria-tienda-shopify",
    title: "Auditoría de Shopify: 21 controles que suben la conversión",
    description:
      "Revisión práctica de ficha de producto, carrito, pago y móvil. Cada control trae un arreglo que puedes publicar el mismo día.",
    category: "Büyüme",
    date: "2026-12-02",
    readMinutes: 10,
    image: "/blog/shopify-magaza-kontrol-listesi.jpg",
    imageAlt: "Panel de analítica de tienda en un portátil junto a un cuaderno",
    keywords: ["auditoria shopify", "tasa de conversion", "ficha de producto", "carrito abandonado"],
    intro: [
      "La mayoría de tiendas no necesita más tráfico. Necesita que el tráfico que ya paga convierta. Pasar del 1% al 3% de conversión triplica los ingresos con el mismo gasto.",
      "Haz la auditoría primero en móvil. Ahí está la mayoría de tus visitas y ahí aparecen todos los problemas de diseño.",
    ],
    sections: [
      {
        heading: "1. Ficha de producto: cinco controles",
        paragraphs: [
          "La primera pantalla debe mostrar producto, precio, promesa de envío y un botón de compra claro. Sin carrusel que obligue a deslizar para ver el precio.",
          "Debajo, imágenes que respondan objeciones, tabla de medidas, stock y fecha estimada. Las reseñas con foto van después, pero visibles.",
        ],
        bullets: [
          "Precio y botón visibles sin desplazar en móvil",
          "Al menos cinco imágenes, una con referencia de tamaño",
          "Fecha de entrega, no «envío rápido»",
          "Stock visible cuando es bajo",
          "Ningún vídeo automático con sonido",
        ],
      },
      {
        heading: "2. Carrito y pago: cinco controles",
        paragraphs: [
          "Elimina el registro obligatorio. Ofrece compra como invitado. Mantén el resumen visible en móvil.",
          "Muestra el coste total con envío antes del paso de pago. Los costes sorpresa al final son la primera causa de abandono.",
        ],
      },
      {
        heading: "3. Confianza: cuatro controles",
        paragraphs: [
          "Contacto, dirección o razón social, política de devoluciones en lenguaje claro y un sello de pago seguro visible. El comprador busca esto antes de escribir la tarjeta.",
          "No uses sellos de confianza que no sean tuyos. Bajan la confianza cuando el comprador reconoce la plantilla.",
        ],
      },
      {
        heading: "4. Velocidad y técnica: cuatro controles",
        paragraphs: [
          "Prueba la ficha con conexión limitada. Si la imagen más grande tarda más de 2,5 segundos, pierdes compradores antes del precio.",
          "Comprime imágenes, quita apps sin uso y comprueba que el tema no carga tres pesos de fuente que nunca usas.",
        ],
      },
      {
        heading: "5. Medición: tres controles",
        paragraphs: [
          "Mide por separado añadir al carrito, inicio de pago y compra. Un añadir bajo es un problema de ficha; una compra baja es un problema de pago.",
          "Configura un informe de embudo y revísalo cada semana. Sin embudo, cada arreglo es una suposición.",
        ],
      },
    ],
    takeaways: [
      "Audita primero en móvil.",
      "Precio y botón visibles sin desplazarse.",
      "Elimina el registro obligatorio.",
      "Muestra el coste total antes del pago.",
      "Separa el embudo en tres pasos.",
    ],
    faq: [
      {
        q: "¿Qué conversión es normal en Shopify?",
        a: "Entre el 1,5% y el 3% con tráfico pagado. Por debajo del 1% suele haber un problema de ficha o de tráfico.",
      },
      {
        q: "¿Cada cuánto hago la auditoría?",
        a: "Una completa cada trimestre y una revisión móvil después de cada cambio de tema o app.",
      },
    ],
  },
];
