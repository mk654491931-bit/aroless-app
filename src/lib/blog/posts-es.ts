import type { BlogPost } from "./index";

/** İspanyolca yazılar. Her dil kendi aramasını hedefler. */
export const POSTS_ES: BlogPost[] = [
  {
    slug: "como-encontrar-productos-ganadores",
    title: "Cómo encontrar productos ganadores: 7 señales para decidir",
    description:
      "Demanda, competencia, margen y logística en una sola tabla. Una lista de control repetible para elegir un producto que venda y deje beneficio.",
    category: "Ürün Araştırması",
    date: "2026-12-10",
    readMinutes: 9,
    image: "/blog/kazanan-urun-nasil-bulunur.jpg",
    imageAlt: "Mesa de investigación de producto con portátil, gráficos y una caja",
    keywords: [
      "productos ganadores",
      "investigación de producto",
      "ecommerce",
      "dropshipping",
    ],
    intro: [
      "Un producto ganador no es el más vendido. Es un producto con demanda comprobada, competencia manejable, un margen que sobrevive al envío y a las devoluciones, y un proveedor que no falla en el segundo mes.",
      "Esta guía convierte la selección de producto en una lista de control que puedes repetir cada mes.",
    ],
    sections: [
      {
        heading: "1. Demuestra la demanda, no la adivines",
        paragraphs: [
          "La primera pregunta es simple: ¿alguien está pagando por esto hoy? Lee comportamiento, no opiniones. El número de reseñas en marketplaces, cuántas cuentas distintas muestran el mismo producto en vídeos cortos y la dirección de la tendencia de búsqueda son tres pruebas independientes.",
          "Una sola señal nunca basta. Un vídeo viral muestra atención; las reseñas que crecen muestran dinero.",
        ],
        bullets: [
          "¿Crecen las reseñas en los últimos 90 días?",
          "¿Varios vendedores se quedan sin stock?",
          "¿La demanda es estacional o constante?",
        ],
      },
      {
        heading: "2. Mide la competencia",
        paragraphs: [
          "La competencia no es mala: el problema es cuando la primera página la ocupan tiendas antiguas con más de 10.000 reseñas. Si hay fichas con 200–2.000 reseñas, fotos débiles y sin tabla de medidas, existe un hueco.",
          "Mide la debilidad, no el número de vendedores.",
        ],
      },
      {
        heading: "3. Calcula envío, comisiones y devoluciones antes del margen",
        paragraphs: [
          "Un producto de 6 dólares vendido a 25 no deja 19. Envío, comisión del marketplace, publicidad, devoluciones e impuestos salen primero. Umbral sano: beneficio neto de al menos el 25% del precio de venta.",
          "En categorías con muchas devoluciones, como moda o muebles, sube el umbral al 35%.",
        ],
        bullets: [
          "Producto + flete + aranceles = coste real",
          "Comisión y pasarela de pago se descuentan del precio",
          "El coste publicitario (CAC) es la mayor línea los primeros meses",
        ],
      },
      {
        heading: "4. Prueba la logística",
        paragraphs: [
          "El peso volumétrico decide el flete. Un producto ligero en una caja de 30x20x10 cm puede costar más que uno pesado y compacto. Lo frágil añade embalaje y reclamaciones.",
          "Regla única: el envío debe quedar por debajo del 15% del precio de venta.",
        ],
      },
      {
        heading: "5. Valida al proveedor antes que al producto",
        paragraphs: [
          "Buenos productos mueren con malos proveedores. Pide muestra, mide, compara con las fotos. Certificados, garantía y repuestos por escrito. Si no hay continuidad de stock, no es un ganador.",
        ],
      },
      {
        heading: "6. Ten un plan de diferenciación",
        paragraphs: [
          "Vender el mismo producto con las mismas fotos es una guerra de precios. Diferénciate en tres capas: embalaje, contenido (tabla de medidas, vídeo de uso, guía de cuidado) y servicio. Sé mejor en dos de las tres.",
        ],
      },
      {
        heading: "7. Valida con una prueba de 100 dólares",
        paragraphs: [
          "No compres stock grande por una hoja de cálculo. Haz una prueba pequeña de publicidad. El objetivo no es el beneficio, sino el porcentaje de clics y de carrito.",
          "Si falla, descarta el producto. Si funciona, compra stock por etapas.",
        ],
      },
    ],
    takeaways: [
      "Un ganador cumple cuatro condiciones: demanda, competencia manejable, margen neto del 25% y suministro fiable.",
      "Usa tres señales de demanda independientes, no un vídeo viral.",
      "Un envío por encima del 15% del precio destruye la economía unitaria.",
      "Gasta 100 dólares en una prueba antes de comprar stock.",
    ],
    faq: [
      {
        q: "¿Cuántos candidatos debo revisar?",
        a: "En la práctica 30–50 candidatos, 3–5 que pasan los filtros y 1–2 con presupuesto de prueba.",
      },
      {
        q: "¿Debo evitar categorías saturadas?",
        a: "No por defecto: concentran la mayor demanda. Entra solo si puedes nombrar un hueco concreto en visuales, contenido o servicio.",
      },
    ],
  },
  {
    slug: "radar-de-tendencias-nichos",
    title: "Radar de tendencias: detecta nichos antes de que se saturen",
    description:
      "Separa el ruido viral de la demanda real, lee la curva de tendencia y prueba un nicho en 14 días con poco presupuesto.",
    category: "Ürün Araştırması",
    date: "2026-12-05",
    readMinutes: 8,
    image: "/blog/trend-radari-yukselen-nisler.jpg",
    imageAlt: "Gráfico de demanda creciente con bolsas de compra",
    keywords: ["radar de tendencias", "nicho emergente", "análisis de tendencias"],
    intro: [
      "Una tendencia es la dirección de la demanda. El contenido viral es la dirección de la atención. No son lo mismo.",
      "Esta guía convierte la detección de tendencias en un hábito semanal de 30 minutos con tres fuentes y una tabla de decisión.",
    ],
    sections: [
      {
        heading: "La moda dura semanas, la tendencia dura meses",
        paragraphs: [
          "La moda dura 2–8 semanas; la tendencia, 6–24 meses. Mira la curva de búsqueda de 12 meses: un pico agudo es moda, un suelo que sube es tendencia.",
        ],
      },
      {
        heading: "Paso 1: observa tres fuentes a la vez",
        paragraphs: [
          "El vídeo corto da señal temprana, el marketplace demuestra el dinero y la búsqueda demuestra que la intención dura. Sigue las mismas diez frases cada semana.",
        ],
        bullets: [
          "Vídeo corto: nuevos usos",
          "Marketplace: crecimiento de reseñas y roturas de stock",
          "Búsqueda: dirección de 12 meses",
        ],
      },
      {
        heading: "Paso 2: sigue problemas, no nombres de producto",
        paragraphs: [
          "«Mini batidora» es un nombre. «Mezclar proteína en el gimnasio» es un problema. Un problema que crece hace crecer tres soluciones distintas.",
        ],
      },
      {
        heading: "Paso 3: mide el hueco de oferta",
        paragraphs: [
          "Demanda creciente con cuatro vendedores en la primera página es un hueco. Con cuarenta vendedores, llegas tarde: busca una variante o un pack.",
        ],
      },
      {
        heading: "Paso 4: define la banda de precio y el comprador",
        paragraphs: [
          "Anota la banda antes de entrar: 12–19 dólares o 40–70 dólares. Las bandas bajas se las comen el envío y las comisiones; las altas traen devoluciones y soporte.",
        ],
      },
      {
        heading: "Paso 5: prueba de 14 días",
        paragraphs: [
          "No necesitas inventario para validar. Una página, poco presupuesto y la tasa de carrito dan la señal. Por debajo de los objetivos en 14 días, descarta el nicho.",
        ],
        bullets: [
          "CTR por encima del 2%",
          "Añadir al carrito por encima del 5%",
          "Coste de prueba por debajo de 100 dólares",
        ],
      },
      {
        heading: "Paso 6: convierte la tendencia en línea de productos",
        paragraphs: [
          "Una tienda atada a una sola tendencia es frágil. Construye una línea: producto principal, accesorio, repuesto, pack. Cuando la tendencia baje, los accesorios mantienen los ingresos.",
        ],
      },
    ],
    takeaways: [
      "La moda dura semanas; la tendencia, meses. La curva de 12 meses los separa.",
      "Vigila las mismas diez frases en tres fuentes cada semana.",
      "Hueco de oferta = demanda creciente con pocos vendedores.",
      "Convierte la tendencia en línea de productos, no en un solo SKU.",
    ],
    faq: [
      {
        q: "¿Cada cuánto reviso el radar?",
        a: "Una vez por semana, 30 minutos. A diario genera ruido; una vez al mes llegas tarde.",
      },
      {
        q: "¿Debo probar todo lo viral?",
        a: "No. Lo viral muestra atención, no demanda. Espera el crecimiento de reseñas y la curva de búsqueda.",
      },
    ],
  },
  {
    slug: "landed-cost-coste-real",
    title: "Landed cost: el coste real de un producto en 7 líneas",
    description:
      "Flete, arancel, impuestos, seguro, banca y almacén en una tabla. Incluye un ejemplo calculado y la fórmula reutilizable.",
    category: "Maliyet & Kâr",
    date: "2026-11-28",
    readMinutes: 9,
    image: "/blog/landed-cost-gercek-maliyet.jpg",
    imageAlt: "Puerto con contenedores que ilustra el coste de importación",
    keywords: ["landed cost", "coste de importación", "margen", "aranceles"],
    intro: [
      "El landed cost es lo que cuesta un producto cuando entra en tu almacén. El precio de fábrica es solo el inicio: flete, arancel, impuestos y financiación suelen añadir entre el 25% y el 45%.",
      "Un landed cost equivocado significa un precio equivocado, y eso se traduce en clientes perdidos o pérdidas en cada venta.",
    ],
    sections: [
      {
        heading: "1. Precio de producto (FOB o EXW)",
        paragraphs: [
          "FOB incluye los costes hasta la carga en el barco. EXW es salida de fábrica: carga y transporte interior son tuyos. Deja el término por escrito: el mismo producto puede variar un 10%.",
        ],
      },
      {
        heading: "2. Flete y seguro",
        paragraphs: [
          "El marítimo es barato pero lento; el aéreo es rápido pero caro. Calcula por peso volumétrico, no por peso bruto. El seguro ronda el 0,3–0,5% del valor y es tu única protección ante una pérdida.",
        ],
        bullets: [
          "Peso volumétrico = (L × A × H) / 5000",
          "Pide siempre cotización puerta a puerta",
          "Asegurar no es un gasto, es cobertura",
        ],
      },
      {
        heading: "3. Arancel e IVA",
        paragraphs: [
          "El código HS define el arancel. Un código incorrecto trae sanciones y retrasos. El IVA de importación suele ser deducible, pero inmoviliza caja: cuéntalo como financiación.",
        ],
      },
      {
        heading: "4. Transporte interior y almacén",
        paragraphs: [
          "Del puerto al almacén, descarga y estantería suman 0,5–2 dólares por unidad. El alquiler es un coste fijo: divídelo por unidades.",
        ],
      },
      {
        heading: "5. Financiación y banca",
        paragraphs: [
          "Comisiones de transferencia, tipo de cambio y caja inmovilizada son costes reales. Si vendes a 60 días y pagas al pedir, financias 90 días: al 3% mensual, un 9% del coste.",
        ],
      },
      {
        heading: "6. Reserva de calidad y devoluciones",
        paragraphs: [
          "Llegadas dañadas, piezas faltantes y envíos de devolución necesitan reserva. En la práctica: 3–5% en frágiles, 1–2% en duraderos.",
        ],
      },
      {
        heading: "7. Ejemplo calculado",
        paragraphs: [
          "FOB 6,00; flete y seguro 1,10; arancel 8% (0,48); transporte y almacén 0,40; financiación 0,35; reserva 0,25. Landed cost: 8,58. Pon precio contra 8,58, no contra 6,00.",
          "Con una comisión del 15% y publicidad, una venta de 25 dólares deja 5–6 dólares netos: un 22%. Para llegar al 25% necesitas 27 dólares.",
        ],
      },
    ],
    takeaways: [
      "Landed cost = producto + flete + seguro + arancel + financiación del IVA + almacén + reserva.",
      "Fijar precio desde el FOB es la causa más común de pérdidas ocultas.",
      "El peso volumétrico decide el flete; lo voluminoso necesita más precio.",
      "Mantén una línea de beneficio por producto y actualízala cada mes.",
    ],
    faq: [
      {
        q: "¿La publicidad entra en el landed cost?",
        a: "No. El landed cost es lo que cuesta en tu almacén. El CAC se descuenta aparte en la economía unitaria.",
      },
      {
        q: "¿Por qué contar el IVA como coste?",
        a: "Aunque sea deducible, inmoviliza caja entre el pago y el cobro. Ese coste de financiación va en la tabla.",
      },
    ],
  },
  {
    slug: "investigacion-de-productos-amazon-fba",
    title: "Investigación de productos en Amazon FBA: 8 filtros para 2026",
    description:
      "Usa BSR, crecimiento de reseñas, número de vendedores, tarifas FBA y estacionalidad juntos para aceptar o descartar un candidato en diez minutos.",
    category: "Pazaryeri",
    date: "2026-11-22",
    readMinutes: 10,
    image: "/blog/amazon-fba-urun-arastirmasi.jpg",
    imageAlt: "Estación de embalaje con cajas y lector de códigos",
    keywords: ["amazon fba", "investigación de producto", "BSR", "vender en amazon"],
    intro: [
      "La investigación en Amazon es un trabajo de filtrado. El objetivo no es encontrar el producto perfecto, sino descartar malos candidatos rápido. Estos ocho filtros llevan un candidato a sí o no en diez minutos.",
    ],
    sections: [
      {
        heading: "Filtro 1: categoría y rango de BSR",
        paragraphs: [
          "El BSR es la señal de demanda más rápida. Por debajo de 50.000 en la categoría principal suele implicar ventas diarias. Mira también la subcategoría: top 500 significa fuerza dentro del nicho.",
        ],
      },
      {
        heading: "Filtro 2: número y distribución de reseñas",
        paragraphs: [
          "Si las tres primeras fichas tienen más de 10.000 reseñas, el coste de entrada es altísimo. Las de 200–3.000 son batibles. Comprueba si crecieron en tres meses: si están planas, el producto puede estar muriendo.",
        ],
      },
      {
        heading: "Filtro 3: número de vendedores",
        paragraphs: [
          "Quince vendedores en una ficha es guerra de precios. Tres a seis es sano. Si todos son FBA, la pugna por el buy box es más dura; si alguno es FBM, la velocidad de entrega puede ser tu ventaja.",
        ],
      },
      {
        heading: "Filtro 4: tarifa FBA y tamaño",
        paragraphs: [
          "Los productos de gran tamaño duplican la tarifa FBA. Nunca estimes beneficio sin medidas y peso exactos. Reducir el embalaje ahorra 1–3 dólares por unidad.",
        ],
      },
      {
        heading: "Filtro 5: estacionalidad",
        paragraphs: [
          "Un producto que vende todo el año es más seguro que uno que explota una vez. Una línea de BSR plana es estable; un serrucho complica el stock.",
        ],
      },
      {
        heading: "Filtro 6: categorías restringidas y registro de marca",
        paragraphs: [
          "Algunas categorías necesitan aprobación: alimentación, medicina, juguetes, accesorios electrónicos. Las marcas registradas bloquean fichas nuevas. Comprueba el gating antes de invertir tiempo.",
        ],
      },
      {
        heading: "Filtro 7: quejas en las reseñas",
        paragraphs: [
          "Lee reseñas de competidores y anota las tres quejas más comunes. Una variante o pack que resuelva una queja es la diferenciación más barata.",
        ],
      },
      {
        heading: "Filtro 8: umbral de beneficio",
        paragraphs: [
          "Tras comisión, tarifa FBA, publicidad y devoluciones, deben quedar al menos 5 dólares o el 25% del precio. Por debajo es un juego de volumen, y el volumen exige capital.",
        ],
      },
    ],
    takeaways: [
      "Aplica los ocho filtros en orden; cada uno debe reducir la lista a la mitad.",
      "El BSR no decide solo: léelo con reseñas y número de vendedores.",
      "Las tarifas FBA y el tamaño destruyen márgenes más rápido que nada.",
      "Las quejas de la competencia son la fuente más barata de diferenciación.",
    ],
    faq: [
      {
        q: "¿Cuántas reseñas hacen batible a un competidor?",
        a: "Normalmente menos de 3.000. En productos caros, incluso 1.000 puede ser un muro; cuenta tu presupuesto de anuncios.",
      },
      {
        q: "¿Es obligatorio el private label?",
        a: "No, pero sin registro de marca pierdes protección de ficha y contenido A+. A largo plazo es más sano.",
      },
    ],
  },
  {
    slug: "seleccion-de-nichos-etsy",
    title: "Selección de nichos en Etsy: encuentra un hueco rentable",
    description:
      "Mide demanda de búsqueda, competencia, banda de precio y potencial de personalización en Etsy con una lista práctica.",
    category: "Pazaryeri",
    date: "2026-11-15",
    readMinutes: 8,
    image: "/blog/etsy-nis-secimi.jpg",
    imageAlt: "Mesa de taller con productos artesanales y un portátil",
    keywords: ["nicho etsy", "vender en etsy", "artesanía", "etsy seo"],
    intro: [
      "En Etsy un nicho ganador no es un producto bonito: es un regalo concreto para un momento concreto. Por eso la investigación empieza por el comprador y la ocasión.",
    ],
    sections: [
      {
        heading: "Empieza por la ocasión",
        paragraphs: [
          "La mayoría de compras en Etsy son regalos: cumpleaños, aniversarios, bebés, graduaciones. Posicionar la misma taza como «regalo de aniversario personalizado» convierte mucho mejor que «taza de cerámica».",
        ],
      },
      {
        heading: "Estima la demanda de búsqueda",
        paragraphs: [
          "Las sugerencias de Etsy son la señal más clara. Si una frase aparece en sugerencias, la gente la busca. Después revisa el número de fichas y reseñas de la primera página.",
        ],
        bullets: [
          "¿Aparece en sugerencias?",
          "¿Cuántas fichas hay en la primera página?",
          "¿Las reseñas están por debajo de 1.000?",
        ],
      },
      {
        heading: "Define la banda de precio",
        paragraphs: [
          "La banda de 15–35 dólares es la más saturada; la de 45–120 es la más rentable. La personalización y el envío rápido suben el ticket. Un envío caro mata la banda baja.",
        ],
      },
      {
        heading: "Comprueba el tiempo de producción",
        paragraphs: [
          "En artesanía el cuello de botella es producir. Tiempo por unidad × objetivo mensual debe caber en tus horas. Suma el tiempo de mensajes si personalizas.",
        ],
      },
      {
        heading: "Diferénciate en tres capas",
        paragraphs: [
          "Producto (material, color, tamaño), embalaje (nota, envoltorio) y extras digitales (tarjeta de cuidado, etiqueta personalizada). Sé mejor en dos de las tres.",
        ],
      },
      {
        heading: "Tres reglas de SEO en Etsy",
        paragraphs: [
          "Los primeros 40 caracteres del título deben llevar la frase principal. Las etiquetas deben ser frases largas de dos o tres palabras. Las fotos deben mostrar el producto y el momento de uso.",
        ],
      },
    ],
    takeaways: [
      "En Etsy el nicho es una ocasión de regalo, no un producto.",
      "La banda de 45–120 dólares es más rentable que la baja.",
      "Si el tiempo de producción no encaja, el nicho no escala.",
      "Título, etiquetas y fotos son el motor de tráfico.",
    ],
    faq: [
      {
        q: "¿Merecen la pena los productos digitales?",
        a: "Sí: sin stock ni envío. Hay mucha competencia, así que apuesta por plantillas personalizables.",
      },
      {
        q: "¿Cuándo llega la primera venta?",
        a: "Con publicación regular, entre 2 y 6 semanas. Abrir diez fichas gana a esperar con una.",
      },
    ],
  },
];
