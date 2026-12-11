import type { BlogPost } from "./index";

/**
 * İngilizce yazılar.
 *
 * BAŞLIK VE SLUG'LAR TÜRKÇE SETLE AYNI DEĞİL: her dil kendi aramasını hedefler
 * ("winning product", "landed cost" gibi). Slug'lar dile göre değişir; hreflang
 * eşleşmesi `translationKey` alanıyla kurulur (bkz. `index.ts`).
 */
export const POSTS_EN: BlogPost[] = [
  {
    slug: "how-to-find-winning-products",
    title: "How to find winning products: a 7-signal decision framework",
    description:
      "Demand, competition, margin and logistics signals in one table. A repeatable checklist for choosing a product that sells and still leaves profit.",
    category: "Ürün Araştırması",
    date: "2026-12-10",
    readMinutes: 9,
    image: "/blog/kazanan-urun-nasil-bulunur.jpg",
    imageAlt: "Product research desk with a laptop, charts and a shipping box",
    keywords: [
      "winning product",
      "product research",
      "ecommerce product selection",
      "dropshipping research",
    ],
    intro: [
      "A winning product is not the best-selling product. It is a product with proven demand, manageable competition, a margin that survives shipping and returns, and a supplier who will not fail you in month two.",
      "This guide turns product selection from a guess into a checklist you can run every month.",
    ],
    sections: [
      {
        heading: "1. Prove demand instead of predicting it",
        paragraphs: [
          "The first question is simple: is anyone paying for this today? Read behaviour, not opinions. Review counts on marketplaces, how many different accounts show the same product in short videos, and the direction of the search trend are three independent pieces of evidence.",
          "One signal is never enough. A viral video shows attention; a rising review count shows money.",
        ],
        bullets: [
          "Are reviews growing in the last 90 days?",
          "Do multiple sellers go out of stock?",
          "Is search volume seasonal or steady?",
        ],
      },
      {
        heading: "2. Size the competition",
        paragraphs: [
          "Competition is not bad. Weak listings are your entry point. If the first page holds listings with 10,000+ reviews from accounts older than three years, organic entry is close to impossible. If the first page has 200–2,000 review listings with bad photos and no size chart, there is a gap.",
          "Measure the weakness, not the number of sellers.",
        ],
      },
      {
        heading: "3. Count shipping, fees and returns before margin",
        paragraphs: [
          "A 6 dollar product sold at 25 dollars does not make 19 dollars. Shipping, marketplace commission, ad cost, return rate and tax all come out first. Healthy threshold: net profit of at least 25% of the sale price.",
          "In high-return categories such as apparel or furniture, raise the threshold to 35%.",
        ],
        bullets: [
          "Product + freight + duty = real cost",
          "Commission and payment fees come off the top",
          "Ad cost (CAC) is the biggest line in the first three months",
        ],
      },
      {
        heading: "4. Test logistics: volume, weight, fragility",
        paragraphs: [
          "Volumetric weight decides the freight bill. A light product in a 30x20x10 cm box can cost more to ship than a heavy compact one. Fragile items add packaging cost and damage claims.",
          "Set one rule: shipping must stay under 15% of the sale price. If it does not, raise the price or find a smaller variant.",
        ],
      },
      {
        heading: "5. Validate the supplier before the product",
        paragraphs: [
          "Good products die with bad suppliers. Order a sample, measure it, compare it with the photos. Get certificates, warranty and spare parts in writing. If stock continuity is not guaranteed, the product is not a winner.",
        ],
      },
      {
        heading: "6. Have a differentiation plan",
        paragraphs: [
          "Selling the same product with the same photos is a price war. Differentiate in three layers: packaging (bundle, gift box), content (size chart, usage video, care guide) and service (fast shipping, 30-day returns). Be better at two of the three.",
        ],
      },
      {
        heading: "7. Validate with a 100 dollar test",
        paragraphs: [
          "Do not place a large order on a spreadsheet. Run a small ad test. The goal is not profit; it is the click-through and add-to-cart rate. Spending 100 dollars to learn demand is cheaper than learning it with 3,000 dollars of stock.",
          "If the test fails, drop the product. If it works, buy stock in stages.",
        ],
      },
    ],
    takeaways: [
      "A winner meets four conditions at once: demand, manageable competition, 25%+ net margin, reliable supply.",
      "Use three independent demand signals, not one viral video.",
      "Shipping above 15% of the sale price kills the unit economics.",
      "Spend 100 dollars on a test before you buy stock.",
    ],
    faq: [
      {
        q: "How many candidates should I review?",
        a: "Practically 30–50 candidates, 3–5 that pass every filter, and 1–2 that get a test budget.",
      },
      {
        q: "Should I avoid crowded categories?",
        a: "Not automatically. Crowded categories hold the largest demand. Enter only if you can name a concrete gap in visuals, content or service.",
      },
    ],
  },
  {
    slug: "trend-radar-finding-rising-niches",
    title: "Trend radar: how to catch rising niches before they get crowded",
    description:
      "Separate viral noise from real demand, read a trend curve and test a niche in 14 days with a small budget.",
    category: "Ürün Araştırması",
    date: "2026-12-05",
    readMinutes: 8,
    image: "/blog/trend-radari-yukselen-nisler.jpg",
    imageAlt: "Abstract rising demand chart with shopping bags",
    keywords: ["trend radar", "rising niche", "trend analysis", "ecommerce trends"],
    intro: [
      "A trend is the direction of demand. Viral content is the direction of attention. They are not the same thing.",
      "This guide turns trend spotting into a 30-minute weekly habit with three sources and one decision table.",
    ],
    sections: [
      {
        heading: "Fashion is short, a trend is long",
        paragraphs: [
          "Fashion lasts 2–8 weeks; a trend lasts 6–24 months. Stock bought for fashion stays in your warehouse. Read the 12-month search curve: one sharp peak is fashion, a rising floor is a trend.",
        ],
      },
      {
        heading: "Step 1: watch three sources together",
        paragraphs: [
          "Short video gives early signal, marketplaces prove the money, search data proves intent lasts. Track the same ten phrases in all three every week.",
        ],
        bullets: [
          "Short video: new usage patterns",
          "Marketplace: review growth and stock-outs",
          "Search data: 12-month direction",
        ],
      },
      {
        heading: "Step 2: track problems, not product names",
        paragraphs: [
          "\"Mini blender\" is a product name. \"Mixing protein at the gym\" is a problem. A growing problem grows three different solutions at once.",
        ],
      },
      {
        heading: "Step 3: measure the supply gap",
        paragraphs: [
          "Rising demand plus four sellers on page one means a gap. Rising demand plus forty sellers means you are late; look for a variant or a bundle.",
        ],
      },
      {
        heading: "Step 4: write the price band and the buyer",
        paragraphs: [
          "Note the price band before you enter: 12–19 dollars or 40–70 dollars. Low bands are eaten by shipping and fees; high bands carry returns and support load. Then write who buys, for which need, how often.",
        ],
      },
      {
        heading: "Step 5: run a 14-day mini test",
        paragraphs: [
          "You do not need inventory to validate a niche. A one-page test, a small budget and an add-to-cart rate give you the signal. Below the targets after 14 days, drop the niche.",
        ],
        bullets: [
          "Click-through rate above 2%",
          "Add-to-cart rate above 5%",
          "Test cost under 100 dollars",
        ],
      },
      {
        heading: "Step 6: turn the trend into a product line",
        paragraphs: [
          "A store tied to one trend is fragile. Build a line: main product, accessory, spare part, bundle. When the trend cools, accessories keep revenue alive.",
        ],
      },
    ],
    takeaways: [
      "Fashion lasts weeks, trends last months; the 12-month curve tells them apart.",
      "Watch the same ten phrases in three sources weekly.",
      "Supply gap = rising demand with few sellers on page one.",
      "Convert a trend into a product line, not a single SKU.",
    ],
    faq: [
      {
        q: "How often should I run the trend radar?",
        a: "Once a week for 30 minutes. Daily tracking creates noise; monthly tracking makes you late.",
      },
      {
        q: "Should I test every viral product?",
        a: "No. Viral content shows attention, not demand. Wait for review growth and a rising search curve.",
      },
    ],
  },
  {
    slug: "landed-cost-real-cost",
    title: "Landed cost: the real cost of a product in 7 lines",
    description:
      "Freight, duty, tax, insurance, banking and storage in one table. Includes a worked example and the formula you can reuse.",
    category: "Maliyet & Kâr",
    date: "2026-11-28",
    readMinutes: 9,
    image: "/blog/landed-cost-gercek-maliyet.jpg",
    imageAlt: "Port with cargo containers illustrating import costs",
    keywords: ["landed cost", "import cost", "product cost", "customs duty", "margin"],
    intro: [
      "Landed cost is what a product costs when it enters your warehouse. The factory price is only the start; freight, duty, tax and financing usually add 25% to 45%.",
      "Wrong landed cost means wrong pricing, and wrong pricing means either lost customers or losses on every sale.",
    ],
    sections: [
      {
        heading: "1. Product price (FOB or EXW)",
        paragraphs: [
          "FOB includes costs up to loading on the vessel. EXW is ex-works; loading and inland transport are yours. Put the term in writing: the same product can be 10% cheaper or dearer depending on the term.",
        ],
      },
      {
        heading: "2. Freight and insurance",
        paragraphs: [
          "Sea freight is cheap but slow; air is fast but expensive. Calculate freight on volumetric weight, not gross weight. Insurance runs around 0.3–0.5% of the goods value and is your only protection if cargo is lost.",
        ],
        bullets: [
          "Volumetric weight = (L × W × H) / 5000",
          "Always ask for a door-to-door quote",
          "Uninsured cargo is not a saving",
        ],
      },
      {
        heading: "3. Duty and VAT",
        paragraphs: [
          "The HS code sets the duty rate. A wrong code brings penalties and delays. Import VAT is usually reclaimable but ties up cash; add it as a financing line, not a zero.",
        ],
      },
      {
        heading: "4. Inland transport and storage",
        paragraphs: [
          "Port to warehouse, pallet handling and racking add roughly 0.5–2 dollars per unit. Warehouse rent is a fixed cost; divide it by units handled.",
        ],
      },
      {
        heading: "5. Financing and banking",
        paragraphs: [
          "Transfer fees, FX spread and cash tied up in prepayment are real costs. If you sell on 60-day terms but pay 30 days after ordering, finance 90 days of cash: at 3% per month that is about 9% of product cost.",
        ],
      },
      {
        heading: "6. Quality and return reserve",
        paragraphs: [
          "Damaged arrivals, missing parts and return shipping need a reserve. In practice: 3–5% for fragile goods, 1–2% for durable goods. This line is what makes a profit table honest.",
        ],
      },
      {
        heading: "7. Worked example",
        paragraphs: [
          "FOB 6.00; freight and insurance 1.10; duty 8% (0.48); inland transport and storage 0.40; financing 0.35; quality reserve 0.25. Landed cost is 8.58. Price against 8.58, not against 6.00.",
          "Add a 15% marketplace commission and ad cost, and a 25 dollar sale leaves about 5–6 dollars of net profit: a 22% margin. To hit 25% you need to price at 27 dollars.",
        ],
      },
    ],
    takeaways: [
      "Landed cost = product + freight + insurance + duty + VAT financing + storage + quality reserve.",
      "Pricing from the FOB price is the most common source of hidden losses.",
      "Volumetric weight decides freight; bulky products need a higher price.",
      "Keep one profit line per product and update it monthly.",
    ],
    faq: [
      {
        q: "Does ad cost belong in landed cost?",
        a: "No. Landed cost is what the product costs in your warehouse. Ad cost (CAC) is deducted separately in the unit economics.",
      },
      {
        q: "Why count VAT as a cost?",
        a: "Even when reclaimable, it ties up cash between payment and collection. That financing cost belongs in the table.",
      },
    ],
  },
  {
    slug: "amazon-fba-product-research",
    title: "Amazon FBA product research: 8 filters for 2026",
    description:
      "Use BSR, review growth, seller count, FBA fees and seasonality together to accept or reject a candidate in ten minutes.",
    category: "Pazaryeri",
    date: "2026-11-22",
    readMinutes: 10,
    image: "/blog/amazon-fba-urun-arastirmasi.jpg",
    imageAlt: "Packing station with cartons and a barcode scanner",
    keywords: ["amazon fba", "product research", "BSR", "amazon selling", "private label"],
    intro: [
      "Amazon product research is a filtering job. The goal is not to find the perfect product; it is to reject bad candidates fast. These eight filters get a candidate to a yes or no in ten minutes.",
    ],
    sections: [
      {
        heading: "Filter 1: category and BSR range",
        paragraphs: [
          "BSR is the fastest demand signal. Under 50,000 in the main category usually means daily sales. Check the subcategory rank too: top 500 in a subcategory means you are strong inside that niche.",
        ],
      },
      {
        heading: "Filter 2: review count and distribution",
        paragraphs: [
          "If the top three listings have 10,000+ reviews, entry cost is very high. Listings with 200–3,000 reviews are beatable. Check whether reviews grew in the last three months; flat reviews can mean a dying product.",
        ],
      },
      {
        heading: "Filter 3: seller count",
        paragraphs: [
          "Fifteen sellers on one listing means a price war. Three to six is healthy. If all sellers are FBA, buy box competition is harder; if some are FBM, delivery speed can be your edge.",
        ],
      },
      {
        heading: "Filter 4: FBA fee and size tier",
        paragraphs: [
          "Oversize products double the FBA fee. Never estimate profit without the exact dimensions and weight. Shrinking the packaging often saves 1–3 dollars per unit.",
        ],
        bullets: [
          "Small standard: best margins",
          "Large standard: control volumetric weight",
          "Oversize: margins rarely survive",
        ],
      },
      {
        heading: "Filter 5: seasonality",
        paragraphs: [
          "A product that sells all year is safer than one that spikes once. A flat three-month BSR line is stable. A sawtooth line makes stock planning hard.",
        ],
      },
      {
        heading: "Filter 6: gated categories and brand registry",
        paragraphs: [
          "Some categories need approval: food, medicine, toys, electronics accessories. Branded products block new listings. Check gating before you invest time.",
        ],
      },
      {
        heading: "Filter 7: complaints inside reviews",
        paragraphs: [
          "Read competitor reviews and write the three most common complaints. A variant or bundle that solves one complaint is the cheapest differentiation available.",
        ],
      },
      {
        heading: "Filter 8: profit threshold",
        paragraphs: [
          "After commission, FBA fee, ads and returns, at least 5 dollars or 25% of the sale price must remain. Below that it is a volume game, and volume needs capital.",
        ],
      },
    ],
    takeaways: [
      "Apply the eight filters in order; each should halve the candidate list.",
      "BSR never decides alone; read it with review growth and seller count.",
      "FBA fees and size tier destroy margins faster than anything else.",
      "Competitor complaints are the cheapest source of differentiation.",
    ],
    faq: [
      {
        q: "How many reviews make a competitor beatable?",
        a: "Usually under 3,000. On high-ticket products even 1,000 reviews can be a hard wall; factor in your ad budget.",
      },
      {
        q: "Is private label mandatory?",
        a: "No, but without brand registry you lose listing protection and A+ content. Long term, private label is healthier.",
      },
    ],
  },
  {
    slug: "etsy-niche-selection",
    title: "Etsy niche selection: finding a profitable gap in handmade",
    description:
      "Measure search demand, competition, price band and personalisation potential on Etsy with a practical checklist.",
    category: "Pazaryeri",
    date: "2026-11-15",
    readMinutes: 8,
    image: "/blog/etsy-nis-secimi.jpg",
    imageAlt: "Warm craft studio table with handmade products and a laptop",
    keywords: ["etsy niche", "etsy selling", "handmade business", "etsy seo"],
    intro: [
      "On Etsy a winning niche is not a pretty product. It is a specific gift for a specific moment. That is why research starts with the buyer and the occasion, not the product.",
    ],
    sections: [
      {
        heading: "Start with the occasion",
        paragraphs: [
          "Most Etsy purchases are gifts: birthdays, anniversaries, new babies, graduations, housewarmings. Positioning the same mug as a 'personalised anniversary gift' converts far better than 'ceramic mug'.",
        ],
      },
      {
        heading: "Estimate search demand",
        paragraphs: [
          "Etsy search suggestions and related searches are the clearest demand signal. If a phrase appears in the suggestion list, people search it. Then check listing count and review counts on page one.",
        ],
        bullets: [
          "Does it appear in suggestions?",
          "How many listings on page one?",
          "Are reviews mostly under 1,000?",
        ],
      },
      {
        heading: "Set the price band",
        paragraphs: [
          "The 15–35 dollar band is the most crowded; 45–120 dollars is the most profitable. Personalisation, gift wrap and fast shipping raise the average order value. High shipping kills the low band.",
        ],
      },
      {
        heading: "Check production time honestly",
        paragraphs: [
          "In handmade, production is the bottleneck. Build time × monthly target must fit your working hours. Add customer messaging time for personalised items.",
        ],
      },
      {
        heading: "Differentiate in three layers",
        paragraphs: [
          "Product (material, colour, size), packaging (gift note, wrapping) and digital extras (care card, personalised label, downloadable gift card). Be better at two of the three.",
        ],
      },
      {
        heading: "Three Etsy SEO rules",
        paragraphs: [
          "The first 40 characters of the title must carry the main phrase. Tags should be two or three word long-tail phrases. Photos must show the product and the moment of use, not only a white background.",
        ],
      },
    ],
    takeaways: [
      "On Etsy the niche is a gifting occasion, not a product.",
      "The 45–120 dollar band is more profitable than the crowded low band.",
      "If production time does not fit the plan, the niche cannot scale.",
      "Title, tags and photos are the main traffic engine.",
    ],
    faq: [
      {
        q: "Are digital products worth it on Etsy?",
        a: "Yes: no stock, no shipping. Competition is heavy, so focus on personalised templates and niche gift bundles.",
      },
      {
        q: "How long until a new shop gets its first sale?",
        a: "With regular listing, usually 2–6 weeks. Opening ten listings beats waiting with one.",
      },
    ],
  },
];
