import type { BlogPost } from "./index";

/**
 * İngilizce yazılar — üçüncü set.
 *
 * Marka kurma, sınır ötesi satış, görsel içerik ve 90 günlük plan konularını
 * İngilizce aramaya uygun slug'larla yayınlar.
 */
export const POSTS_EN_3: BlogPost[] = [
  {
    slug: "dropshipping-to-brand",
    title: "From dropshipping to a brand: the 6 moves that change the business",
    description:
      "Dropshipping is a testing method, not a business model. How to move from random products to owned stock, packaging and repeat customers.",
    category: "Büyüme",
    date: "2026-12-01",
    readMinutes: 9,
    image: "/blog/dropshippingden-markaya.jpg",
    imageAlt: "Branded shipping boxes and product packaging on a studio table",
    keywords: ["dropshipping to brand", "private label", "brand building ecommerce", "dropshipping margins"],
    intro: [
      "Dropshipping works as a test. You learn which product sells, which audience buys and which ad angle wins, without buying inventory. The mistake is staying there after the test is over.",
      "The move to a brand is not a new logo. It is owning three things: the product specification, the customer relationship and the delivery experience.",
    ],
    sections: [
      {
        heading: "1. Keep the winning product, change the supply",
        paragraphs: [
          "After 200 to 400 orders you know the return reasons, the size of the audience and the price ceiling. Order the same product in bulk with one improvement: the fix for your top complaint.",
          "That single change turns a commodity into your product, and it justifies a higher price than the supplier's catalogue listing.",
        ],
      },
      {
        heading: "2. Own the unboxing",
        paragraphs: [
          "A branded box, a card with the return policy and one line about why the product exists cost about one dollar per order. Buyers photograph it and share it.",
          "Packaging is the only marketing channel you fully control after the sale, and it is where reviews come from.",
        ],
        bullets: [
          "Custom box or printed mailer",
          "Thank-you card with a support email",
          "Care or usage card inside",
        ],
      },
      {
        heading: "3. Move the email list off the platform",
        paragraphs: [
          "Platforms rent you the customer. A list you own is the only audience that survives an account suspension or an ad ban.",
          "Collect the address at checkout and send one useful message per week: how to use the product, what to expect, what is coming.",
        ],
      },
      {
        heading: "4. Raise the price when quality rises",
        paragraphs: [
          "Brands are not cheap. A 15 to 25% price increase pays for the packaging, the better material and the customer service that keeps returns low.",
          "Test the new price on new traffic for two weeks. Existing ads may need new creative to match the new position.",
        ],
      },
      {
        heading: "5. Add a second product for the same buyer",
        paragraphs: [
          "Do not add a random product. Add the thing the same customer needs next: the refill, the accessory, the larger size.",
          "A second product raises revenue per customer without raising ad cost, which is the only clean way to grow profit.",
        ],
      },
      {
        heading: "6. Build the boring parts",
        paragraphs: [
          "Terms, warranty, a real support inbox and a stock system. These are what separate a store from a page that disappears after three months.",
          "Boring operations protect the reviews you worked to earn.",
        ],
      },
    ],
    takeaways: [
      "Use dropshipping to test, then buy stock for the winner.",
      "Improve one thing the reviews complain about and own the specification.",
      "Packaging is the cheapest marketing you control.",
      "Collect emails from day one.",
      "Raise price with quality and add the next product for the same buyer.",
    ],
    faq: [
      {
        q: "When should I stop dropshipping?",
        a: "When a product sells consistently and you know the return reasons. That is the signal to buy a first batch.",
      },
      {
        q: "Do I need a registered company to build a brand?",
        a: "You need one for wholesale accounts and payments in most markets. Register before the first bulk order.",
      },
    ],
  },
  {
    slug: "sell-from-turkey-internationally",
    title: "Selling from Turkey to international marketplaces: costs and rules",
    description:
      "Export documents, VAT and customs for Turkish sellers on Amazon, Etsy and Shopify. What changes in the landed cost when you ship abroad.",
    category: "Tedarik",
    date: "2026-11-30",
    readMinutes: 10,
    image: "/blog/turkiyeden-yurtdisi-satis.jpg",
    imageAlt: "Export documents and parcels prepared for international shipping",
    keywords: ["sell from turkey", "export ecommerce", "amazon turkey seller", "international shipping costs"],
    intro: [
      "Selling from Turkey to the EU or the US changes the cost structure, not only the shipping label. Duty, VAT, returns and payment fees each take a share before your margin.",
      "This is the checklist we use before opening a new marketplace account from Turkey.",
    ],
    sections: [
      {
        heading: "1. Calculate duty before the first listing",
        paragraphs: [
          "Every product has a customs code and a duty rate. A 12% duty on a 20 dollar product removes 2.40 dollars of margin before shipping.",
          "The buyer often pays import VAT at delivery in the EU and the UK. Say this clearly on the product page, or the parcel comes back and you pay the return shipping.",
        ],
      },
      {
        heading: "2. Choose one fulfilment route",
        paragraphs: [
          "Three options: ship each order from Turkey, send stock to a marketplace warehouse, or use a third-party warehouse in the destination country.",
          "Per-order shipping is the most flexible and the most expensive. For a product above 500 sales a month, a destination warehouse usually wins on cost and delivery time.",
        ],
        bullets: [
          "Per order: no stock risk, slow delivery, high unit shipping",
          "Marketplace warehouse: fast, but strict stock rules",
          "Third-party warehouse: middle ground, needs a partner",
        ],
      },
      {
        heading: "3. Get the paperwork right once",
        paragraphs: [
          "An exporter needs an invoice with the correct customs code, the origin declaration and a shipping document that matches the parcel weight.",
          "One mismatch stops the parcel at customs and the buyer cancels. Keep a template and check it for every new product.",
        ],
      },
      {
        heading: "4. Price in the buyer's currency",
        paragraphs: [
          "Currency movement of 10% can erase the whole margin. Set prices in the destination currency and review them monthly.",
          "Keep a buffer in the price, not in the shipping cost. Buyers compare product prices, not shipping lines.",
        ],
      },
      {
        heading: "5. Plan returns before they happen",
        paragraphs: [
          "Returning a parcel to Turkey usually costs more than the product. Offer a refund without return for low-value items and a local return address for higher-value ones.",
          "Write the rule in the product page and in the confirmation email. Buyers accept a clear rule far better than a surprise.",
        ],
      },
    ],
    takeaways: [
      "Include duty in the landed cost before listing.",
      "Explain who pays import VAT on the product page.",
      "Pick one fulfilment route per product and scale it.",
      "Use a customs document template and check it every time.",
      "Decide a return rule that costs less than the product.",
    ],
    faq: [
      {
        q: "Can a Turkish seller use Amazon FBA?",
        a: "Yes, through a marketplace account in the destination country and a shipment to its warehouse. Duty and VAT still apply at import.",
      },
      {
        q: "Who pays customs duty, the seller or the buyer?",
        a: "It depends on the shipping terms. With DDP the seller pays; with DAP the buyer pays at delivery. State it clearly.",
      },
    ],
  },
  {
    slug: "visual-and-a-plus-content",
    title: "Product visuals and A+ content: the 7 images that sell",
    description:
      "A shot list for marketplace and store listings: main image, size reference, use case, detail, comparison and A+ modules that answer objections.",
    category: "Pazarlama",
    date: "2026-11-29",
    readMinutes: 9,
    image: "/blog/gorsel-ve-a-plus-icerik.jpg",
    imageAlt: "Product photography setup with softbox and styled props",
    keywords: ["product photography", "a+ content", "amazon images", "listing visuals"],
    intro: [
      "Buyers do not read first. They look. The images decide whether the copy gets read at all, and on a marketplace the first image alone decides the click rate.",
      "This is the shot list we send to every photographer, in the order the buyer asks the questions.",
    ],
    sections: [
      {
        heading: "1. Main image: clean, bright, one product",
        paragraphs: [
          "Pure white background, product filling about 85% of the frame, no text and no props on marketplaces. On your own store you can add a lifestyle main image, but keep a clean one as the second photo.",
          "Check the thumbnail at 200 pixels wide. If the product is not recognisable at that size, the photo fails.",
        ],
      },
      {
        heading: "2. Size reference and scale",
        paragraphs: [
          "A hand, a ruler or a common object shows scale faster than a number. The size question is the top return reason in almost every category.",
          "Add the measurement in the image, in the same unit the market uses.",
        ],
      },
      {
        heading: "3. Use case in the real environment",
        paragraphs: [
          "Show the product where it will live: the kitchen counter, the desk, the car seat. One scene per main use case, not five versions of the same scene.",
          "Real environments build trust faster than studio backgrounds, especially for home and outdoor products.",
        ],
        bullets: [
          "One scene per main use case",
          "Real light, not studio light",
          "A person using it when the product is wearable",
        ],
      },
      {
        heading: "4. Detail and material close-up",
        paragraphs: [
          "The stitch, the seal, the hinge, the plug. Buyers look for proof of quality in the details and use it to justify the price.",
          "Add a short caption in the image: 220 gsm cotton, IPX6, 18/10 steel. Specific words raise perceived quality.",
        ],
      },
      {
        heading: "5. Comparison and what is in the box",
        paragraphs: [
          "A comparison chart against the obvious alternative answers the last question before purchase. Keep it honest and factual.",
          "Show everything in the box. Missing accessory photos create support tickets and one-star reviews.",
        ],
      },
      {
        heading: "6. A+ modules that repeat the objections",
        paragraphs: [
          "A+ content is not a poster. Use four to six modules: problem, solution, detail, how to use, comparison, brand promise.",
          "Keep text short and readable on mobile. Most A+ traffic is mobile, and small text is invisible there.",
        ],
      },
    ],
    takeaways: [
      "The main image must work as a 200-pixel thumbnail.",
      "Add scale, use case, detail and contents photos.",
      "Write specific material and spec words into the images.",
      "Compare honestly with the obvious alternative.",
      "Build A+ modules around objections, readable on mobile.",
    ],
    faq: [
      {
        q: "How many images does a listing need?",
        a: "Seven is a good target: main, scale, use case, detail, comparison, contents and lifestyle.",
      },
      {
        q: "Can I use supplier photos?",
        a: "As a start, yes, but three other sellers use the same files. One original photo of the detail is often enough to stand out.",
      },
    ],
  },
  {
    slug: "90-day-growth-plan",
    title: "A 90-day growth plan for a new store, week by week",
    description:
      "What to do in weeks 1 to 12: product validation, first sales, creative tests, stock decisions and the numbers to check each week.",
    category: "Büyüme",
    date: "2026-11-28",
    readMinutes: 10,
    image: "/blog/90-gunluk-buyume-plani.jpg",
    imageAlt: "Printed 90-day plan with weekly milestones on a desk",
    keywords: ["90 day plan ecommerce", "store growth plan", "first 90 days", "ecommerce roadmap"],
    intro: [
      "Most new stores fail for one reason: they do everything at once and learn nothing. A 90-day plan gives each week one job and one number to check.",
      "The plan below assumes a small budget and one person. It is deliberately boring. Boring plans finish.",
    ],
    sections: [
      {
        heading: "Weeks 1–2: validate before you buy",
        paragraphs: [
          "Pick three products. For each, check demand, competition and landed cost. Build one landing page and run a small test campaign to the best of the three.",
          "The goal is not sales. The goal is a click-through rate above 2% and an add-to-cart above 5%. If neither happens, move to the next product.",
        ],
        bullets: [
          "Three products researched, one selected",
          "One landing page live",
          "Small test budget with a clear stop rule",
        ],
      },
      {
        heading: "Weeks 3–4: first real orders",
        paragraphs: [
          "Place a small inventory order or use a supplier with fast dispatch. Deliver on time and collect every review you can.",
          "Set up the funnel report now, so every later change has a baseline.",
        ],
      },
      {
        heading: "Weeks 5–6: creative and offer tests",
        paragraphs: [
          "Test three hooks and two offers: a discount versus a bundle. Keep the product page fixed so the result is readable.",
          "By the end of week six you should know your best hook and your best offer. Write both down.",
        ],
      },
      {
        heading: "Weeks 7–8: fix the leaks",
        paragraphs: [
          "Look at the three funnel numbers. Fix the lowest one first. Usually it is the product page images or the shipping cost surprise.",
          "Ask ten buyers one question: what almost stopped you from buying? The answers are worth more than any tool.",
        ],
      },
      {
        heading: "Weeks 9–10: scale what works",
        paragraphs: [
          "Increase the budget on the winning creative in steps of 20% every three days. Watch contribution margin, not revenue.",
          "Prepare the second product for the same audience before you need it.",
        ],
      },
      {
        heading: "Weeks 11–12: review and decide",
        paragraphs: [
          "Write one page: what sold, what cost, what returned, what you would repeat. Decide to double down, change the product or stop.",
          "A decision made on numbers at day 90 saves a year of guessing.",
        ],
      },
    ],
    takeaways: [
      "Validate demand before buying inventory.",
      "One job and one number per two weeks.",
      "Set the funnel baseline before you change anything.",
      "Ask buyers what almost stopped them.",
      "Scale in 20% steps and review margin, not revenue.",
    ],
    faq: [
      {
        q: "How much budget does a 90-day plan need?",
        a: "Enough for a product test and two months of ads. The plan works at a small budget if the stop rules are honest.",
      },
      {
        q: "Should I add products during the 90 days?",
        a: "Only for the same audience. A new category resets everything you learned.",
      },
    ],
  },
];
