import type { BlogPost } from "./index";

/** İspanyolca yazılar — dördüncü set (rakip analizi, yorum madenciliği, fiyat, FBA). */
export const POSTS_ES_4: BlogPost[] = [
  {
    slug: "analisis-de-competencia-por-asin",
    title: "Análisis de competencia por ASIN: leer un mercado en 30 minutos",
    description:
      "Lee reseñas, historial de precios, variantes y anuncios de los diez primeros ASIN para encontrar el hueco que puedes llenar.",
    category: "Ürün Araştırması",
    date: "2026-11-27",
    readMinutes: 9,
    image: "/blog/rakip-analizi-asin.jpg",
    imageAlt: "Listados de competencia y gráficos de precio en dos pantallas",
    keywords: ["analisis competencia amazon", "investigacion asin", "hueco de mercado", "competencia amazon"],
    intro: [
      "Un mercado parece saturado hasta que lo lees bien. Los diez primeros listados suelen compartir las mismas tres debilidades, y esas debilidades son tu entrada.",
      "Treinta minutos con una hoja de cálculo bastan. No necesitas herramienta de pago para la primera pasada.",
    ],
    sections: [
      {
        heading: "1. Construye la lista de diez",
        paragraphs: [
          "Busca tu palabra clave principal y toma los diez primeros resultados orgánicos. Anota precio, número de reseñas, valoración, variantes y si vende la marca o un revendedor.",
          "Esa tabla ya muestra si el mercado es de marcas o de revendedores. Eso cambia la estrategia por completo.",
        ],
      },
      {
        heading: "2. Lee las reseñas de tres estrellas",
        paragraphs: [
          "Las de una estrella son emoción. Las de cinco describen el producto. Las de tres describen el compromiso que el comprador aceptó, que es exactamente el hueco que puedes llenar.",
          "Agrupa las quejas en talla, calidad, instrucciones y embalaje. El grupo mayor es tu mejora de producto.",
        ],
        bullets: [
          "Categoría de queja principal",
          "Cuántas reseñas la mencionan",
          "Si el listado ya la responde",
        ],
      },
      {
        heading: "3. Revisa el historial de precio",
        paragraphs: [
          "Un listado que estuvo a 40 euros un año y bajó a 25 el último mes está en apuros. Un listado que nunca descuenta tiene poder de precio.",
          "Conoce la banda real antes de fijar la tuya. Entrar por debajo de una caída es entrar en una guerra de precios.",
        ],
      },
      {
        heading: "4. Busca las variantes que nadie vende",
        paragraphs: [
          "A menudo el listado líder ofrece cinco colores y solo dos tienen stock. La talla o el color ausente es demanda sin oferta.",
          "Un hueco de variante es la forma más barata de entrar en un mercado con búsqueda existente.",
        ],
      },
      {
        heading: "5. Aprende de los anuncios, no solo del orgánico",
        paragraphs: [
          "Los resultados patrocinados muestran qué palabras tienen dinero detrás. Si ocho vendedores pujan por el mismo término, ese término convierte.",
          "Anota el texto de los tres primeros. Sus promesas te dicen qué objeciones enfrentan cada día.",
        ],
      },
    ],
    takeaways: [
      "Haz la tabla de diez listados antes de elegir producto.",
      "Las reseñas de tres estrellas muestran el compromiso que puedes eliminar.",
      "Revisa el historial para no entrar en un mercado en caída.",
      "Las variantes ausentes son demanda sin oferta.",
      "Los patrocinados muestran qué palabras convierten.",
    ],
    faq: [
      {
        q: "¿Necesito una herramienta de pago?",
        a: "No para la primera pasada. Una hoja de cálculo y las páginas del marketplace bastan.",
      },
      {
        q: "¿Cuántos competidores debo estudiar?",
        a: "Diez son suficientes para leer el mercado. Más añade detalle pero rara vez cambia la decisión.",
      },
    ],
  },
  {
    slug: "mineria-de-resenas",
    title: "Minería de reseñas: convierte 500 opiniones en una mejora",
    description:
      "Método repetible para recoger quejas, ordenarlas por frecuencia y coste, y diseñar el cambio que sube tu precio.",
    category: "Ürün Araştırması",
    date: "2026-11-26",
    readMinutes: 9,
    image: "/blog/yorum-analizi-urun-gelistirme.jpg",
    imageAlt: "Reseñas impresas con quejas marcadas sobre una mesa",
    keywords: ["mineria de resenas", "mejora de producto", "voz del cliente", "desarrollo de producto"],
    intro: [
      "Las reseñas son investigación gratuita que pagó tu competencia. Quinientas reseñas contienen unas quince quejas repetidas y una de ellas merece un rediseño.",
      "El método es simple: recoger, agrupar, pesar por coste y cambiar una cosa.",
    ],
    sections: [
      {
        heading: "1. Recoge de más de un competidor",
        paragraphs: [
          "Toma 150 reseñas de cada uno de tres competidores. Mezcla una, tres y cinco estrellas. Guárdalas en una hoja con valoración y fecha.",
          "Las recientes importan más. Una queja de 2026 sobre un modelo de 2023 puede estar ya resuelta.",
        ],
      },
      {
        heading: "2. Agrupa por causa física",
        paragraphs: [
          "No agrupes por emoción. Agrupa por causa: la cremallera se rompe, la talla queda pequeña, faltan instrucciones, la batería dura dos horas.",
          "Un grupo con la misma causa física se arregla con un cambio. La emoción no.",
        ],
        bullets: [
          "Causa, no sentimiento",
          "Al menos cinco reseñas por grupo",
          "Nivel de precio del comprador",
        ],
      },
      {
        heading: "3. Pesa frecuencia contra coste",
        paragraphs: [
          "Una queja que aparece 40 veces y cuesta 2 euros arreglar va primero. Una queja rara que cuesta 40 puede no valer la pena.",
          "Haz una lista de dos columnas: frecuencia y coste del arreglo. La esquina superior derecha es tu plan de producto.",
        ],
      },
      {
        heading: "4. Diseña el cambio dentro del listado",
        paragraphs: [
          "Si el arreglo es invisible, muéstralo. Una cremallera reforzada necesita una foto de detalle y una línea de texto, o el comprador no puede valorarla.",
          "La mejora justifica un precio mayor solo cuando el comprador la ve antes de comprar.",
        ],
      },
      {
        heading: "5. Verifica con un lote pequeño",
        paragraphs: [
          "Pide 100 unidades con el cambio y pregunta a los compradores una cosa tras la entrega: ¿qué te hizo elegir esto frente a la opción más barata?",
          "Si la respuesta coincide con tu mejora, tienes una posición en el mercado, no solo un producto.",
        ],
      },
    ],
    takeaways: [
      "Usa 450 reseñas de tres competidores.",
      "Agrupa por causa física, no por emoción.",
      "Ordena por frecuencia frente a coste del arreglo.",
      "Muestra el arreglo de forma visible en el listado.",
      "Confirma con un lote pequeño antes de escalar.",
    ],
    faq: [
      {
        q: "¿Cuántas reseñas bastan?",
        a: "Unas 450 entre tres competidores. Menos de 200 y un solo reseñador distorsiona el resultado.",
      },
      {
        q: "¿Y si la queja es sobre el envío?",
        a: "Es un arreglo de operación, no de producto. Sigue importando y suele ser más barato.",
      },
    ],
  },
  {
    slug: "precio-y-buy-box",
    title: "Precio y Buy Box: ganar sin destruir el margen",
    description:
      "Reglas del Buy Box, riesgos del reprecio y una escalera de precios que mantiene el margen sano y sigue siendo competitiva.",
    category: "Maliyet & Kâr",
    date: "2026-11-25",
    readMinutes: 9,
    image: "/blog/fiyatlandirma-buy-box.jpg",
    imageAlt: "Hoja de comparación de precios y calculadora para un listado",
    keywords: ["buy box", "reprecio amazon", "estrategia de precios", "precios marketplace"],
    intro: [
      "El Buy Box no se gana solo con el precio más bajo. Rapidez de envío, fiabilidad de stock, métricas de vendedor y precio alimentan la misma decisión.",
      "Perseguir el precio más bajo gana la caja y pierde el negocio. El objetivo es el precio más alto que aún gana la caja.",
    ],
    sections: [
      {
        heading: "1. Conoce una banda de precio, no un número",
        paragraphs: [
          "Cada producto tiene una banda en la que el comprador actúa: por debajo duda de la calidad, por encima compara. Encuentra la banda en la tabla de competencia y colócate dentro.",
          "Una escalera de tres pasos (entrada, estándar, pack premium) captura compradores con distinta urgencia.",
        ],
      },
      {
        heading: "2. Arregla primero los factores operativos",
        paragraphs: [
          "Envío rápido, disponibilidad y baja tasa de defectos mantienen la caja aunque no seas el más barato. Muchos vendedores con un 20% más de precio conservan la caja porque nunca se quedan sin stock.",
          "La tasa de cancelación es la vía más rápida para perderla. Nunca vendas más de lo que tienes.",
        ],
        bullets: [
          "Enviar a tiempo, siempre",
          "Al menos 14 días de cobertura de stock",
          "Cero cancelaciones por sobreventa",
        ],
      },
      {
        heading: "3. Usa reprecio con un suelo",
        paragraphs: [
          "El reprecio automático sin suelo es una carrera a cero. Fija un mínimo igual a coste real más comisiones más el margen que exiges.",
          "Revisa el suelo cada mes con costes reales. La divisa y el envío cambian más rápido que los precios.",
        ],
      },
      {
        heading: "4. Compite con packs, no con descuentos",
        paragraphs: [
          "Dos unidades, un recambio, un accesorio. Un pack sube el valor medio del pedido y no se compara directamente con un listado de una unidad.",
          "Descontar enseña al mercado a esperar. Empaquetar le enseña a comprar más.",
        ],
      },
      {
        heading: "5. Mide margen por pedido, no por unidad",
        paragraphs: [
          "Una unidad vendida con 10% de descuento más una devolución es pérdida. Sigue el margen de contribución después de devoluciones cada semana.",
          "Si el margen baja dos semanas mientras el volumen sube, el precio es bajo. Súbelo o para la campaña.",
        ],
      },
    ],
    takeaways: [
      "Precio dentro de una banda, no en un punto.",
      "La fiabilidad operativa gana la caja tanto como el precio.",
      "Nunca reprecies por debajo de un suelo de coste.",
      "Usa packs en lugar de descuentos.",
      "Mide margen después de devoluciones, cada semana.",
    ],
    faq: [
      {
        q: "¿El más barato gana siempre el Buy Box?",
        a: "No. La fiabilidad de stock, la velocidad de envío y la salud del vendedor pesan mucho.",
      },
      {
        q: "¿Es necesario un software de reprecio?",
        a: "No con volumen bajo. Por encima de unos cientos de pedidos al mes ahorra tiempo, pero solo con un suelo fijo.",
      },
    ],
  },
  {
    slug: "investigacion-productos-fba-numeros",
    title: "Investigación de producto para Amazon FBA: los números que deciden",
    description:
      "Ventas mensuales, velocidad de reseñas, categoría de tamaño y pila de comisiones. Un ejemplo que pasa y otro que falla.",
    category: "Ürün Araştırması",
    date: "2026-11-24",
    readMinutes: 10,
    image: "/blog/amazon-fba-urun-arastirmasi.jpg",
    imageAlt: "Desglose de comisiones FBA y notas de investigación de producto",
    keywords: ["amazon fba investigacion", "comisiones fba", "producto rentable fba", "validar producto"],
    intro: [
      "FBA cambia las cuentas porque las comisiones dependen de tamaño y peso, y el almacenamiento largo castiga a quien vende despacio. Un producto puede ser rentable en la hoja de cálculo y perder dinero en el almacén.",
      "Estos son los números que revisamos antes de cualquier pedido FBA.",
    ],
    sections: [
      {
        heading: "1. Estima las ventas mensuales con honestidad",
        paragraphs: [
          "Usa el movimiento del ranking de los más vendidos, la velocidad de reseñas y el contador de vendidos si existe. Tres métodos que apuntan al mismo rango son una estimación real.",
          "Busca entre 100 y 500 unidades al mes en los diez primeros. Por debajo de 50, el mercado es demasiado fino.",
        ],
      },
      {
        heading: "2. Suma la pila completa de comisiones",
        paragraphs: [
          "Comisión de referencia, comisión de preparación, almacenamiento mensual, envío de entrada y previsión de devoluciones. La comisión de preparación depende del tramo de tamaño: un centímetro cambia el cálculo.",
          "Modela las comisiones con tus dimensiones reales, no con las que declara el proveedor.",
        ],
        bullets: [
          "Comisión de referencia (normalmente 15%)",
          "Comisión de preparación por tramo",
          "Flete de entrada y arancel",
          "Almacenamiento y devoluciones",
        ],
      },
      {
        heading: "3. Revisa la barrera de reseñas",
        paragraphs: [
          "El líder con 8.000 reseñas no es tu competidor. Mira los puestos 10 a 20 con 200 a 800 reseñas: ese es el nivel que debes superar en seis meses.",
          "Si el puesto 20 ya tiene 5.000 reseñas, el mercado está cerrado y tu presupuesto debe ir a otro sitio.",
        ],
      },
      {
        heading: "4. Rechaza pronto lo estacional y lo frágil",
        paragraphs: [
          "Lo estacional duerme nueve meses en almacén y paga comisiones mientras espera. Lo frágil se convierte en devoluciones y una estrella.",
          "Un producto pequeño, ligero, no frágil y con demanda todo el año es aburrido y rentable.",
        ],
      },
      {
        heading: "5. Lleva un ejemplo completo hasta el final",
        paragraphs: [
          "Toma el mejor candidato y modela 300 unidades a seis meses: coste, comisiones, publicidad, devoluciones, almacenamiento y el efectivo necesario.",
          "Si el efectivo necesario supera lo que puedes perder sin estrés, el producto es demasiado grande por ahora.",
        ],
      },
    ],
    takeaways: [
      "Estima ventas con tres métodos, no con uno.",
      "Modela comisiones con dimensiones y peso reales.",
      "Compárate con los puestos 10 a 20, no con el líder.",
      "Evita estacional y frágil al principio.",
      "Haz el modelo de caja a seis meses antes de pedir.",
    ],
    faq: [
      {
        q: "¿Cuánto capital necesita FBA?",
        a: "El primer lote más tres meses de comisiones y publicidad. La mayoría subestima el periodo de anuncios.",
      },
      {
        q: "¿Es obligatorio tener marca propia?",
        a: "No, pero protege el listado y el precio. Sin ella, cualquier vendedor puede bajar el precio en el mismo ASIN.",
      },
    ],
  },
];
