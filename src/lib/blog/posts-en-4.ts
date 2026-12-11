import type { BlogPost } from "./index";

/** İngilizce yazılar — dördüncü set (rakip analizi, yorum madenciliği, fiyat, FBA). */
export const POSTS_EN_4: BlogPost[] = [
  {
    slug: "competitor-analysis-by-asin",
    title: "Competitor analysis by ASIN: a 30-minute read of a market",
    description:
      "Read reviews, price history, variations and ad placement of the top ten ASINs to find the gap you can actually fill.",
    category: "Ürün Araştırması",
    date: "2026-11-27",
    readMinutes: 9,
    image: "/blog/rakip-analizi-asin.jpg",
    imageAlt: "Competitor listings and price charts on two screens",
    keywords: ["competitor analysis amazon", "asin research", "market gap analysis", "amazon competition"],
    intro: [
      "A market looks crowded until you read it properly. The top ten listings usually share the same three weaknesses, and those weaknesses are your entry point.",
      "Thirty minutes with a spreadsheet is enough. No paid tool is required for the first pass.",
    ],
    sections: [
      {
        heading: "1. Build the list of ten",
        paragraphs: [
          "Search your main keyword and take the first ten organic results. For each, note the price, review count, rating, number of variations and whether it is sold by the brand or a reseller.",
          "This table alone shows whether the market is brand-owned or reseller-owned. That changes your strategy completely.",
        ],
      },
      {
        heading: "2. Read the three-star reviews",
        paragraphs: [
          "One-star reviews are emotional. Five-star reviews describe the product. Three-star reviews describe the compromise the buyer accepted, which is the exact gap you can fill.",
          "Group the complaints into size, quality, instructions and packaging. The largest group is your product improvement.",
        ],
        bullets: [
          "Top complaint category",
          "How many reviews mention it",
          "Whether the listing already answers it",
        ],
      },
      {
        heading: "3. Check the price history",
        paragraphs: [
          "A listing that ran at 40 dollars for a year and dropped to 25 in the last month is in trouble. A listing that never discounts has pricing power.",
          "Know the real price band before you set yours. Entering below a collapse is entering a price war.",
        ],
      },
      {
        heading: "4. Look at the variations no one sells",
        paragraphs: [
          "Often the top listing offers five colours but only two are ever in stock. The missing size or colour is demand with no supply.",
          "A variation gap is the cheapest way to enter a market that already has search volume.",
        ],
      },
      {
        heading: "5. Learn from the ads, not only the organic list",
        paragraphs: [
          "The sponsored results show which keywords have money behind them. If eight sellers bid on the same term, the term converts.",
          "Write down the ad copy of the top three. Their promises tell you the objections they meet every day.",
        ],
      },
    ],
    takeaways: [
      "Build a ten-listing table before choosing a product.",
      "Three-star reviews show the compromise you can remove.",
      "Check price history to avoid entering a collapsing market.",
      "Missing variations are demand without supply.",
      "Sponsored results show which keywords actually convert.",
    ],
    faq: [
      {
        q: "Do I need a paid tool for this?",
        a: "No for the first pass. A spreadsheet and the marketplace pages are enough. Paid tools help later with tracking.",
      },
      {
        q: "How many competitors should I study?",
        a: "Ten is enough for a market read. More adds detail but rarely changes the decision.",
      },
    ],
  },
  {
    slug: "review-mining-product-development",
    title: "Review mining: turn 500 reviews into a product improvement",
    description:
      "A repeatable method to collect complaints, rank them by frequency and cost, and design the change that raises your price.",
    category: "Ürün Araştırması",
    date: "2026-11-26",
    readMinutes: 9,
    image: "/blog/yorum-analizi-urun-gelistirme.jpg",
    imageAlt: "Printed reviews with highlighted complaints on a desk",
    keywords: ["review mining", "product improvement", "voice of customer", "product development ecommerce"],
    intro: [
      "Reviews are free product research that your competitors paid for. Five hundred reviews contain about fifteen recurring complaints, and one of them is worth a redesign.",
      "The method is simple: collect, group, weigh by cost, then change one thing.",
    ],
    sections: [
      {
        heading: "1. Collect from more than one competitor",
        paragraphs: [
          "Take 150 reviews from each of three competitors. Mix one-star, three-star and five-star. Save them in a sheet with the rating and the date.",
          "Recent reviews matter more. A 2026 complaint about a 2023 model may already be fixed.",
        ],
      },
      {
        heading: "2. Group into physical causes",
        paragraphs: [
          "Do not group by emotion. Group by cause: the zipper breaks, the size runs small, the instructions are missing, the battery lasts two hours.",
          "A group with the same physical cause can be fixed with one change. Emotion cannot.",
        ],
        bullets: [
          "Cause, not feeling",
          "At least five reviews per group",
          "Note the price level of the reviewer",
        ],
      },
      {
        heading: "3. Weigh frequency against cost",
        paragraphs: [
          "A complaint that appears 40 times and costs 2 dollars to fix should be fixed first. A rare complaint that costs 40 dollars may not be worth it.",
          "Make a two-column list: frequency and fix cost. The top right corner is your product plan.",
        ],
      },
      {
        heading: "4. Design the change into the listing",
        paragraphs: [
          "If the fix is invisible, show it. A reinforced zipper needs a close-up photo and one line of copy, otherwise the buyer cannot value it.",
          "The improvement justifies a price above the market only when the buyer can see it before purchase.",
        ],
      },
      {
        heading: "5. Verify with a small batch",
        paragraphs: [
          "Order 100 units with the change and ask buyers one question after delivery: what made you choose this over the cheaper option?",
          "If that answer matches your improvement, you have a position in the market, not just a product.",
        ],
      },
    ],
    takeaways: [
      "Use 450 reviews from three competitors.",
      "Group by physical cause, not by emotion.",
      "Rank by frequency against fix cost.",
      "Show the fix visibly in the listing.",
      "Confirm with a small batch before scaling.",
    ],
    faq: [
      {
        q: "How many reviews are enough?",
        a: "Around 450 across three competitors. Fewer than 200 and one loud reviewer distorts the result.",
      },
      {
        q: "What if the complaint is about shipping?",
        a: "That is an operations fix, not a product fix. It still matters and it is usually cheaper.",
      },
    ],
  },
  {
    slug: "pricing-and-buy-box",
    title: "Pricing and the Buy Box: how to win without destroying margin",
    description:
      "Buy Box rules, repricing risks and a price ladder that keeps contribution margin healthy while staying competitive.",
    category: "Maliyet & Kâr",
    date: "2026-11-25",
    readMinutes: 9,
    image: "/blog/fiyatlandirma-buy-box.jpg",
    imageAlt: "Price comparison sheet and calculator for a marketplace listing",
    keywords: ["buy box", "amazon repricing", "product pricing strategy", "marketplace pricing"],
    intro: [
      "The Buy Box is not won by the lowest price alone. Delivery speed, stock reliability, seller metrics and price all feed the same decision.",
      "Chasing the lowest price wins the box and loses the business. The goal is the highest price that still wins the box.",
    ],
    sections: [
      {
        heading: "1. Know the price band, not a single price",
        paragraphs: [
          "Every product has a band where buyers act: below it they doubt quality, above it they compare. Find the band from the competitor table, then place yourself inside it.",
          "A price ladder with three steps (entry, standard, premium bundle) captures buyers at different levels of urgency.",
        ],
      },
      {
        heading: "2. Fix the operational factors first",
        paragraphs: [
          "Fast dispatch, stock availability and a low defect rate keep the box even when you are not the cheapest. Sellers with 20% higher prices often keep the box because they never go out of stock.",
          "Cancel rate is the fastest way to lose it. Never oversell.",
        ],
        bullets: [
          "Dispatch on time, every time",
          "Keep at least 14 days of stock cover",
          "No cancellations from overselling",
        ],
      },
      {
        heading: "3. Use repricing with a floor",
        paragraphs: [
          "Automatic repricing without a floor is a race to zero. Set a minimum equal to landed cost plus fees plus the contribution margin you require.",
          "Review the floor monthly against real costs. Currency and shipping change faster than prices.",
        ],
      },
      {
        heading: "4. Compete with bundles, not with discounts",
        paragraphs: [
          "Two units, a refill, an accessory. A bundle raises the average order value and cannot be compared directly with a single-unit listing.",
          "Discounting teaches the market to wait. Bundling teaches it to buy more.",
        ],
      },
      {
        heading: "5. Track margin per order, not per unit",
        paragraphs: [
          "A sold unit at a 10% discount plus a return is a loss. Track contribution margin after returns every week.",
          "If margin falls for two weeks while volume rises, the price is too low. Raise it or stop the campaign.",
        ],
      },
    ],
    takeaways: [
      "Price inside a band, not at a single point.",
      "Operational reliability wins the box as often as price.",
      "Never reprice below a cost-based floor.",
      "Use bundles instead of discounts.",
      "Measure margin after returns, weekly.",
    ],
    faq: [
      {
        q: "Does the cheapest seller always win the Buy Box?",
        a: "No. Stock reliability, delivery speed and seller health carry a lot of weight.",
      },
      {
        q: "Is repricing software necessary?",
        a: "Not at low volume. Above a few hundred orders a month it saves time, but only with a hard floor.",
      },
    ],
  },
  {
    slug: "fba-product-research-numbers",
    title: "Amazon FBA product research: the numbers that decide",
    description:
      "Monthly sales, review velocity, size tier and fee stack. A worked example of a product that passes and one that fails.",
    category: "Ürün Araştırması",
    date: "2026-11-24",
    readMinutes: 10,
    image: "/blog/amazon-fba-urun-arastirmasi.jpg",
    imageAlt: "FBA fee breakdown and product research notes on a desk",
    keywords: ["amazon fba product research", "fba fees", "fba profitable product", "amazon product validation"],
    intro: [
      "FBA changes the maths because fees depend on size and weight, and long-term storage punishes slow sellers. A product can be profitable in a spreadsheet and lose money in a warehouse.",
      "These are the numbers we check before any FBA order.",
    ],
    sections: [
      {
        heading: "1. Estimate monthly sales honestly",
        paragraphs: [
          "Use the best-seller rank movement, review velocity and the sold count if the marketplace shows it. Three methods that point to the same range is a real estimate.",
          "Aim for 100 to 500 units a month in the top ten listings. Below 50, the market is too thin for a new entrant.",
        ],
      },
      {
        heading: "2. Add the full fee stack",
        paragraphs: [
          "Referral fee, fulfilment fee, monthly storage, inbound shipping and a return allowance. The fulfilment fee depends on the size tier, so one centimetre can change the whole calculation.",
          "Model the fees at your real dimensions, not at the supplier's claimed ones.",
        ],
        bullets: [
          "Referral fee (usually 15%)",
          "Fulfilment fee by size tier",
          "Inbound freight and duty",
          "Storage and return allowance",
        ],
      },
      {
        heading: "3. Check the review barrier",
        paragraphs: [
          "The top listing with 8,000 reviews is not your competitor. Look at listings ranked 10 to 20 with 200 to 800 reviews; that is the level you must beat in six months.",
          "If position 20 already has 5,000 reviews, the market is locked and your budget should go elsewhere.",
        ],
      },
      {
        heading: "4. Reject seasonal and fragile products early",
        paragraphs: [
          "Seasonal products sit in storage for nine months and pay fees while they wait. Fragile products turn into returns and one-star reviews.",
          "A small, light, non-fragile product with year-round demand is boring and profitable.",
        ],
      },
      {
        heading: "5. Run one worked example to the end",
        paragraphs: [
          "Take the best candidate and model 300 units for six months: cost, fees, ads, returns, storage and the cash you need upfront.",
          "If the cash needed is above what you can lose without stress, the product is too big for now.",
        ],
      },
    ],
    takeaways: [
      "Estimate sales with three methods, not one.",
      "Model fees at real dimensions and weight.",
      "Compare with positions 10 to 20, not with the leader.",
      "Avoid seasonal and fragile products at the start.",
      "Run the full six-month cash model before ordering.",
    ],
    faq: [
      {
        q: "How much capital does FBA need?",
        a: "Enough for the first batch plus three months of fees and ads. Most sellers underestimate the ad period.",
      },
      {
        q: "Is a private label required?",
        a: "No, but it protects the listing and the price. Without it, any seller can undercut you on the same ASIN.",
      },
    ],
  },
];
