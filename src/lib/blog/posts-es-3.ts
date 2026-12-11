import type { BlogPost } from "./index";

/**
 * İspanyolca yazılar — üçüncü set.
 *
 * Marka kurma, sınır ötesi satış, görsel içerik ve 90 günlük plan konularını
 * İspanyolca aramaya uygun slug'larla yayınlar.
 */
export const POSTS_ES_3: BlogPost[] = [
  {
    slug: "de-dropshipping-a-marca",
    title: "De dropshipping a marca: los 6 cambios que transforman el negocio",
    description:
      "El dropshipping es un método de prueba, no un modelo de negocio. Cómo pasar de productos sueltos a stock propio, embalaje y clientes que repiten.",
    category: "Büyüme",
    date: "2026-12-01",
    readMinutes: 9,
    image: "/blog/dropshippingden-markaya.jpg",
    imageAlt: "Cajas de envío y embalaje de marca sobre una mesa de estudio",
    keywords: ["dropshipping a marca", "marca propia", "construir marca ecommerce", "margenes dropshipping"],
    intro: [
      "El dropshipping sirve para probar. Aprendes qué producto vende, qué audiencia compra y qué anuncio gana, sin comprar inventario. El error es quedarse ahí cuando la prueba ya terminó.",
      "Pasar a marca no es un logo nuevo. Es controlar tres cosas: la especificación del producto, la relación con el cliente y la experiencia de entrega.",
    ],
    sections: [
      {
        heading: "1. Conserva el producto ganador y cambia el suministro",
        paragraphs: [
          "Después de 200 a 400 pedidos conoces los motivos de devolución, el tamaño de la audiencia y el techo de precio. Pide el mismo producto al por mayor con una mejora: la solución a tu principal queja.",
          "Ese cambio convierte un producto genérico en tu producto y justifica un precio más alto que el del catálogo del proveedor.",
        ],
      },
      {
        heading: "2. Haz tuyo el momento de abrir el paquete",
        paragraphs: [
          "Una caja de marca, una tarjeta con la política de devoluciones y una frase sobre por qué existe el producto cuestan cerca de un dólar por pedido. Los compradores lo fotografían y lo comparten.",
          "El embalaje es el único canal de marketing que controlas después de la venta, y de ahí salen las reseñas.",
        ],
        bullets: [
          "Caja propia o sobre impreso",
          "Tarjeta de agradecimiento con correo de soporte",
          "Tarjeta de uso o cuidado dentro",
        ],
      },
      {
        heading: "3. Saca la lista de correo de la plataforma",
        paragraphs: [
          "Las plataformas te alquilan el cliente. Una lista propia es la única audiencia que sobrevive a una suspensión de cuenta o al bloqueo de un anuncio.",
          "Recoge el correo en el pago y envía un mensaje útil por semana: cómo usar el producto, qué esperar, qué viene después.",
        ],
      },
      {
        heading: "4. Sube el precio cuando sube la calidad",
        paragraphs: [
          "Las marcas no son baratas. Una subida del 15% al 25% paga el embalaje, el mejor material y el servicio que mantiene bajas las devoluciones.",
          "Prueba el nuevo precio con tráfico nuevo durante dos semanas. Puede que necesites creatividades nuevas para la nueva posición.",
        ],
      },
      {
        heading: "5. Añade un segundo producto para el mismo comprador",
        paragraphs: [
          "No añadas un producto al azar. Añade lo que el mismo cliente necesita después: el recambio, el accesorio, la talla mayor.",
          "Un segundo producto sube el ingreso por cliente sin subir el coste de publicidad, la única forma limpia de crecer en beneficio.",
        ],
      },
      {
        heading: "6. Construye la parte aburrida",
        paragraphs: [
          "Condiciones, garantía, un correo de soporte real y un sistema de stock. Eso separa una tienda de una página que desaparece en tres meses.",
          "La operación aburrida protege las reseñas que ganaste.",
        ],
      },
    ],
    takeaways: [
      "Usa el dropshipping para probar y luego compra stock del ganador.",
      "Mejora lo que dicen las reseñas y haz tuya la especificación.",
      "El embalaje es el marketing más barato que controlas.",
      "Recoge correos desde el primer día.",
      "Sube el precio con la calidad y añade el siguiente producto.",
    ],
    faq: [
      {
        q: "¿Cuándo dejo el dropshipping?",
        a: "Cuando un producto vende de forma constante y conoces los motivos de devolución. Esa es la señal para comprar el primer lote.",
      },
      {
        q: "¿Necesito empresa para crear una marca?",
        a: "La necesitas para cuentas mayoristas y pagos en la mayoría de mercados. Regístrala antes del primer pedido grande.",
      },
    ],
  },
  {
    slug: "vender-desde-turquia",
    title: "Vender desde Turquía a marketplaces internacionales: costes y normas",
    description:
      "Documentos de exportación, IVA y aduanas para vendedores turcos en Amazon, Etsy y Shopify. Qué cambia en el coste real al enviar al extranjero.",
    category: "Tedarik",
    date: "2026-11-30",
    readMinutes: 10,
    image: "/blog/turkiyeden-yurtdisi-satis.jpg",
    imageAlt: "Documentos de exportación y paquetes preparados para envío internacional",
    keywords: ["vender desde turquia", "exportar ecommerce", "vendedor amazon turquia", "envio internacional"],
    intro: [
      "Vender desde Turquía a la UE o a Estados Unidos cambia la estructura de coste, no solo la etiqueta de envío. Aranceles, IVA, devoluciones y comisiones se llevan una parte antes del margen.",
      "Esta es la lista que usamos antes de abrir una cuenta nueva desde Turquía.",
    ],
    sections: [
      {
        heading: "1. Calcula el arancel antes del primer listado",
        paragraphs: [
          "Cada producto tiene un código aduanero y un tipo. Un 12% sobre un producto de 20 dólares quita 2,40 dólares de margen antes del envío.",
          "En la UE y Reino Unido el comprador suele pagar el IVA de importación al recibir. Dilo claro en la ficha, o el paquete vuelve y tú pagas el retorno.",
        ],
      },
      {
        heading: "2. Elige una sola ruta de preparación",
        paragraphs: [
          "Tres opciones: enviar cada pedido desde Turquía, mandar stock al almacén del marketplace o usar un almacén externo en el país de destino.",
          "El envío por pedido es el más flexible y el más caro. Por encima de 500 ventas al mes, un almacén en destino suele ganar en coste y plazo.",
        ],
        bullets: [
          "Por pedido: sin riesgo de stock, entrega lenta, envío caro",
          "Almacén del marketplace: rápido, reglas estrictas de stock",
          "Almacén externo: punto medio, necesita un socio",
        ],
      },
      {
        heading: "3. Deja el papeleo bien una vez",
        paragraphs: [
          "Un exportador necesita factura con el código aduanero correcto, declaración de origen y documento de envío que coincida con el peso del paquete.",
          "Un error detiene el paquete en aduana y el comprador cancela. Ten una plantilla y revísala con cada producto nuevo.",
        ],
      },
      {
        heading: "4. Fija el precio en la moneda del comprador",
        paragraphs: [
          "Un movimiento de divisa del 10% borra todo el margen. Fija precios en la moneda de destino y revísalos cada mes.",
          "Pon el colchón en el precio del producto, no en el envío. El comprador compara precios, no líneas de envío.",
        ],
      },
      {
        heading: "5. Planifica las devoluciones antes de que ocurran",
        paragraphs: [
          "Devolver un paquete a Turquía suele costar más que el producto. Ofrece reembolso sin devolución en artículos baratos y dirección local en los caros.",
          "Escribe la regla en la ficha y en el correo de confirmación. El comprador acepta una regla clara mucho mejor que una sorpresa.",
        ],
      },
    ],
    takeaways: [
      "Incluye el arancel en el coste real antes de listar.",
      "Explica quién paga el IVA de importación.",
      "Elige una ruta de preparación por producto.",
      "Usa una plantilla aduanera y revísala siempre.",
      "Define una regla de devolución que cueste menos que el producto.",
    ],
    faq: [
      {
        q: "¿Puede un vendedor turco usar Amazon FBA?",
        a: "Sí, con una cuenta en el país de destino y un envío a su almacén. Los aranceles e IVA siguen aplicándose.",
      },
      {
        q: "¿Quién paga el arancel?",
        a: "Depende del incoterm. Con DDP paga el vendedor; con DAP paga el comprador al recibir. Indícalo.",
      },
    ],
  },
  {
    slug: "imagenes-y-contenido-a-plus",
    title: "Imágenes de producto y contenido A+: las 7 fotos que venden",
    description:
      "Lista de planos para marketplace y tienda: imagen principal, escala, uso real, detalle, comparativa y módulos A+ que responden objeciones.",
    category: "Pazarlama",
    date: "2026-11-29",
    readMinutes: 9,
    image: "/blog/gorsel-ve-a-plus-icerik.jpg",
    imageAlt: "Estudio de fotografía de producto con softbox y accesorios",
    keywords: ["fotografia de producto", "contenido a+", "imagenes amazon", "ficha de producto"],
    intro: [
      "El comprador no lee primero, mira. Las imágenes deciden si el texto se lee, y en un marketplace la primera imagen decide el porcentaje de clic.",
      "Esta es la lista de planos que enviamos a cada fotógrafo, en el orden en que el comprador hace las preguntas.",
    ],
    sections: [
      {
        heading: "1. Imagen principal: limpia, clara, un producto",
        paragraphs: [
          "Fondo blanco, producto ocupando cerca del 85% del marco, sin texto ni accesorios en marketplaces. En tu tienda puedes añadir una imagen de ambiente, pero mantén una limpia como segunda foto.",
          "Mira la miniatura a 200 píxeles. Si el producto no se reconoce a ese tamaño, la foto no sirve.",
        ],
      },
      {
        heading: "2. Escala y referencia de tamaño",
        paragraphs: [
          "Una mano, una regla o un objeto común muestran la escala más rápido que un número. La talla es el primer motivo de devolución en casi todas las categorías.",
          "Escribe la medida en la imagen, en la unidad del mercado.",
        ],
      },
      {
        heading: "3. Uso real en el entorno",
        paragraphs: [
          "Muestra el producto donde vivirá: la encimera, el escritorio, el asiento del coche. Una escena por uso principal, no cinco versiones de la misma.",
          "Los entornos reales generan confianza más rápido que los fondos de estudio, sobre todo en hogar y exterior.",
        ],
        bullets: [
          "Una escena por uso principal",
          "Luz natural, no de estudio",
          "Una persona usándolo si es wearable",
        ],
      },
      {
        heading: "4. Detalle y material",
        paragraphs: [
          "La costura, el cierre, la bisagra, el enchufe. El comprador busca pruebas de calidad en el detalle y las usa para justificar el precio.",
          "Añade un texto corto en la imagen: algodón de 220 g, IPX6, acero 18/10. Las palabras concretas suben la calidad percibida.",
        ],
      },
      {
        heading: "5. Comparativa y contenido de la caja",
        paragraphs: [
          "Una tabla comparativa con la alternativa obvia responde la última pregunta antes de comprar. Mantenla honesta y factual.",
          "Muestra todo lo que hay en la caja. Un accesorio que no aparece genera tickets y una estrella.",
        ],
      },
      {
        heading: "6. Módulos A+ que repiten las objeciones",
        paragraphs: [
          "El contenido A+ no es un póster. Usa de cuatro a seis módulos: problema, solución, detalle, uso, comparativa y promesa de marca.",
          "Texto corto y legible en móvil. La mayoría del tráfico A+ es móvil y el texto pequeño es invisible ahí.",
        ],
      },
    ],
    takeaways: [
      "La imagen principal debe funcionar como miniatura de 200 píxeles.",
      "Añade escala, uso real, detalle y contenido de la caja.",
      "Escribe especificaciones concretas dentro de las imágenes.",
      "Compara con honestidad frente a la alternativa obvia.",
      "Construye los módulos A+ sobre objeciones y legibles en móvil.",
    ],
    faq: [
      {
        q: "¿Cuántas imágenes necesita una ficha?",
        a: "Siete es un buen objetivo: principal, escala, uso, detalle, comparativa, caja y ambiente.",
      },
      {
        q: "¿Puedo usar fotos del proveedor?",
        a: "Para empezar sí, pero otros tres vendedores usan los mismos archivos. Una foto propia del detalle suele bastar para destacar.",
      },
    ],
  },
  {
    slug: "plan-de-crecimiento-90-dias",
    title: "Plan de crecimiento de 90 días para una tienda nueva",
    description:
      "Qué hacer de la semana 1 a la 12: validar producto, primeras ventas, pruebas de creatividad, decisión de stock y números semanales.",
    category: "Büyüme",
    date: "2026-11-28",
    readMinutes: 10,
    image: "/blog/90-gunluk-buyume-plani.jpg",
    imageAlt: "Plan de 90 días impreso con hitos semanales sobre una mesa",
    keywords: ["plan 90 dias ecommerce", "crecer tienda online", "primeros 90 dias", "hoja de ruta ecommerce"],
    intro: [
      "La mayoría de tiendas nuevas falla por una razón: hacen todo a la vez y no aprenden nada. Un plan de 90 días da a cada semana un trabajo y un número.",
      "El plan supone presupuesto pequeño y una sola persona. Es aburrido a propósito. Los planes aburridos se terminan.",
    ],
    sections: [
      {
        heading: "Semanas 1 y 2: valida antes de comprar",
        paragraphs: [
          "Elige tres productos. Para cada uno revisa demanda, competencia y coste real. Crea una landing y lanza una prueba pequeña al mejor de los tres.",
          "El objetivo no son ventas. Es un CTR por encima del 2% y un añadir al carrito por encima del 5%. Si ninguno ocurre, pasa al siguiente producto.",
        ],
        bullets: [
          "Tres productos investigados, uno elegido",
          "Una landing publicada",
          "Presupuesto de prueba con regla de parada clara",
        ],
      },
      {
        heading: "Semanas 3 y 4: primeros pedidos reales",
        paragraphs: [
          "Haz un pedido pequeño de stock o trabaja con un proveedor que envíe rápido. Entrega a tiempo y recoge todas las reseñas posibles.",
          "Configura ahora el informe de embudo, para que cada cambio tenga una base de comparación.",
        ],
      },
      {
        heading: "Semanas 5 y 6: pruebas de creatividad y oferta",
        paragraphs: [
          "Prueba tres ganchos y dos ofertas: descuento contra pack. Mantén la ficha fija para que el resultado sea legible.",
          "Al final de la semana seis debes saber tu mejor gancho y tu mejor oferta. Anota los dos.",
        ],
      },
      {
        heading: "Semanas 7 y 8: arregla las fugas",
        paragraphs: [
          "Mira los tres números del embudo y arregla el más bajo. Casi siempre son las imágenes de la ficha o el coste de envío sorpresa.",
          "Pregunta a diez compradores una cosa: ¿qué casi te impidió comprar? Las respuestas valen más que cualquier herramienta.",
        ],
      },
      {
        heading: "Semanas 9 y 10: escala lo que funciona",
        paragraphs: [
          "Sube el presupuesto de la creatividad ganadora en pasos del 20% cada tres días. Vigila el margen de contribución, no los ingresos.",
          "Prepara el segundo producto para la misma audiencia antes de necesitarlo.",
        ],
      },
      {
        heading: "Semanas 11 y 12: revisa y decide",
        paragraphs: [
          "Escribe una página: qué vendió, qué costó, qué volvió y qué repetirías. Decide duplicar, cambiar de producto o parar.",
          "Una decisión con números en el día 90 ahorra un año de adivinar.",
        ],
      },
    ],
    takeaways: [
      "Valida la demanda antes de comprar inventario.",
      "Un trabajo y un número cada dos semanas.",
      "Fija la base del embudo antes de cambiar nada.",
      "Pregunta a los compradores qué casi les detuvo.",
      "Escala en pasos del 20% y mide margen, no ingresos.",
    ],
    faq: [
      {
        q: "¿Cuánto presupuesto necesita el plan?",
        a: "Lo suficiente para una prueba de producto y dos meses de anuncios. Funciona con poco si las reglas de parada son honestas.",
      },
      {
        q: "¿Debo añadir productos durante los 90 días?",
        a: "Solo para la misma audiencia. Una categoría nueva reinicia todo lo aprendido.",
      },
    ],
  },
];
