import type { BlogPost } from "./index";

/**
 * İngilizce yazılar — ikinci set.
 *
 * Slug'lar İngilizce aramayı hedefler ("supplier verification", "MOQ
 * negotiation" gibi). Görseller mevcut 20 görselden dönüşümlü kullanılır.
 */
export const POSTS_EN_2: BlogPost[] = [
  {
    slug: "supplier-verification-checklist",
    title: "Supplier verification checklist: 12 checks before you pay a deposit",
    description:
      "How to verify a supplier in one working day: business licence, factory proof, sample order, payment terms and the red flags that appear before money leaves your account.",
    category: "Tedarik",
    date: "2026-12-09",
    readMinutes: 10,
    image: "/blog/tedarikci-dogrulama.jpg",
    imageAlt: "Supplier documents and product samples on a desk with a laptop",
    keywords: [
      "supplier verification",
      "how to verify a supplier",
      "aliexpress supplier check",
      "alibaba supplier scam",
    ],
    intro: [
      "Most sourcing losses do not come from a bad price. They come from paying a supplier you never verified. A deposit sent to a company that cannot show a factory, a tax number or a bank account in its own name is money you cannot recover.",
      "This checklist takes about one working day and it is the cheapest insurance in e-commerce. Run it before every first order.",
    ],
    sections: [
      {
        heading: "1. Match the legal name to the bank account",
        paragraphs: [
          "Ask for the company registration document and the bank details on the same message thread. The account holder must be the company, not an individual and not a third party in another city. Payments to personal accounts are the most common pattern in supplier fraud.",
          "Cross-check the registration number in the national company registry. In China this is the National Enterprise Credit Information Publicity System. In Turkey it is the trade registry gazette. Two minutes of lookup removes most risk.",
        ],
        bullets: [
          "Company name on the invoice equals the bank account holder",
          "Registration number can be found in a public registry",
          "Bank is in the same country as the claimed factory",
        ],
      },
      {
        heading: "2. Prove the factory exists",
        paragraphs: [
          "A catalogue photo is not proof. Ask for a short live video call where the operator walks from the entrance to the production line and shows the machine making your product category. Ask them to write today's date on a sheet of paper and hold it in frame.",
          "If the supplier refuses a video call but offers a video file, treat it as a trading company. That is not automatically bad, but you are not talking to the maker and the price will carry a margin you cannot see.",
        ],
      },
      {
        heading: "3. Test certificates against the product, not the company",
        paragraphs: [
          "Suppliers send ISO certificates that say nothing about your item. What matters is the test report for the exact model: material composition, safety standard, and for electronics the CE or FCC documentation with the report number.",
          "Open the report and check three things: the model number matches your sample, the laboratory is accredited, and the date is inside the last two years.",
        ],
      },
      {
        heading: "4. Order a paid sample and measure it",
        paragraphs: [
          "Never accept a free sample. A free sample is prepared for you. A paid sample comes from the same production line as your future order. Weigh it, measure it, wash it, drop it, and compare the result with the listing photos.",
          "Write down the difference between the sample and the description. That note becomes the quality clause in your purchase contract.",
        ],
      },
      {
        heading: "5. Read the payment terms like a contract",
        paragraphs: [
          "A 30% deposit and 70% before shipping is normal. 100% upfront is a red flag. So is a request to pay through a friend's account, crypto or a gift card.",
          "Use a trade assurance or escrow option when the platform offers one. The fee is small compared with the cost of a lost deposit.",
        ],
      },
      {
        heading: "6. Red flags that end the conversation",
        paragraphs: [
          "Prices far below the market, a sudden change of bank account mid-order, pressure to pay before a holiday, and refusal to sign a simple purchase order are all reasons to stop.",
          "One red flag is a question. Two red flags mean walk away. There are always other suppliers.",
        ],
        bullets: [
          "New bank account details sent by email",
          "No factory address, only a warehouse",
          "No response to a video call request",
          "Deposit requested before any document",
        ],
      },
    ],
    takeaways: [
      "Verify the legal name against the bank account before you send money.",
      "A live video call from the production line is the fastest factory proof.",
      "Test reports must match your exact model and be recent.",
      "Pay a sample fee; free samples hide the real production quality.",
      "Two red flags are enough to change supplier.",
    ],
    faq: [
      {
        q: "How long does supplier verification take?",
        a: "About one working day if the supplier answers quickly. The video call and the document check take an hour; the sample delivery takes the rest.",
      },
      {
        q: "Is a trading company always a bad sign?",
        a: "No. A good trading company handles quality control and shipping for you. It is a problem only when it hides that it is not the factory.",
      },
    ],
  },
  {
    slug: "alibaba-moq-negotiation",
    title: "How to lower an Alibaba MOQ: scripts, numbers and timing",
    description:
      "Suppliers quote 1,000 units when you need 100. Here is how to negotiate a lower minimum order without losing the price, with ready message templates.",
    category: "Tedarik",
    date: "2026-12-08",
    readMinutes: 9,
    image: "/blog/alibaba-moq-pazarlik.jpg",
    imageAlt: "Two people negotiating a purchase order over printed price lists",
    keywords: ["alibaba moq", "lower minimum order quantity", "moq negotiation", "small batch sourcing"],
    intro: [
      "The first quote is almost never the real minimum. Suppliers set a high MOQ to filter out buyers who will not order again, and they lower it when they believe you are serious.",
      "The trick is to lower the quantity without asking for a discount at the same time. You cannot win both in one message.",
    ],
    sections: [
      {
        heading: "1. Ask for the cost curve, not a favour",
        paragraphs: [
          "Instead of writing 'can you do 100 pieces', ask for the price at 100, 300 and 1,000 pieces. You are now discussing their cost structure, not your budget, and most suppliers answer with a real table.",
          "From that table you can see the fixed setup cost. If the price at 100 is 30% higher than at 1,000, the gap is setup and material waste. That is negotiable. If it is 300% higher, the minimum is a machine batch and you should look at a different supplier.",
        ],
      },
      {
        heading: "2. Offer a test order with a written follow-up",
        paragraphs: [
          "Suppliers lower the MOQ for buyers who describe a repeat order with a date. Say what you will do after the test: which channel, which quantity, which month.",
          "Keep it honest. A promise you break costs you the relationship and the supplier will not prioritise your second order.",
        ],
        bullets: [
          "State the test quantity and the delivery date",
          "State the expected monthly volume after testing",
          "Offer to pay a small setup fee for the batch",
        ],
      },
      {
        heading: "3. Accept a higher unit price for a lower MOQ",
        paragraphs: [
          "A lower quantity means a higher unit cost. That is fair. Calculate the total cash you need, not the unit price: 100 units at 4.20 may be a better first order than 1,000 at 3.10, because your money stays free for ads.",
          "Set a ceiling before you write: the unit price at which the product still makes a 25% net margin. Do not cross it just to get a smaller batch.",
        ],
      },
      {
        heading: "4. Use colour and packaging as negotiation currency",
        paragraphs: [
          "Suppliers pay for the number of SKUs, not the number of units. Offer to start with one colour and one packaging design. That often removes the MOQ objection completely.",
          "You can add colours after the first sell-through. This also lowers your inventory risk, which is worth more than the discount.",
        ],
      },
      {
        heading: "5. Time the order around their calendar",
        paragraphs: [
          "The last two weeks before Chinese New Year are the worst time to negotiate and the best time to get a slot after the holiday. Ask when their line is empty.",
          "Suppliers value a buyer who plans around their production calendar. A short message that names the exact production window often does more than three rounds of price talk.",
        ],
      },
    ],
    takeaways: [
      "Ask for a price table at three quantities instead of arguing over one number.",
      "Trade a higher unit price for a smaller first batch.",
      "One colour and one packaging design removes most MOQ objections.",
      "Never promise a repeat order you cannot place.",
      "Calculate cash needed, not only unit cost.",
    ],
    faq: [
      {
        q: "What is a realistic MOQ for a first order?",
        a: "Often 100 to 300 units for simple goods once you agree to a single colour and a higher unit price. Complex electronics can stay at 500 or more.",
      },
      {
        q: "Should I pay a setup fee?",
        a: "Yes, if it is small and it unlocks a test batch. Ask for the fee in writing on the invoice so it is not repeated on the next order.",
      },
    ],
  },
  {
    slug: "amazon-listing-seo-guide",
    title: "Amazon listing SEO: title, bullets and backend keywords that rank",
    description:
      "A working structure for Amazon titles, bullet points and search terms, with character limits, keyword order rules and the mistakes that suppress indexing.",
    category: "Pazaryeri",
    date: "2026-12-07",
    readMinutes: 10,
    image: "/blog/amazon-listing-seo.jpg",
    imageAlt: "Amazon product listing draft on a screen with keyword notes",
    keywords: ["amazon listing seo", "amazon title optimization", "backend keywords", "a9 algorithm"],
    intro: [
      "Amazon does not rank the best copy. It ranks the listing that matches a search, converts the click and keeps the customer. Copy is the part you control directly.",
      "The structure below is the one we reuse for every new ASIN: one main keyword, a title that reads like a product, bullets that answer objections, and backend terms that are never repeated.",
    ],
    sections: [
      {
        heading: "1. Pick one main keyword per listing",
        paragraphs: [
          "A listing that targets five equal keywords ranks for none. Choose one phrase with real volume and a competition level you can beat, then build the title around it.",
          "Put the main keyword at the start of the title. Amazon weights early words more, and mobile search results cut the title after about 70 characters.",
        ],
        bullets: [
          "Main keyword in the first 70 characters",
          "Brand name second",
          "Size, quantity or key spec after that",
        ],
      },
      {
        heading: "2. Write bullets as answers, not features",
        paragraphs: [
          "Each bullet should answer one question a buyer asks before pressing buy: will it fit, will it break, how do I clean it, what is in the box. Start with a two to four word label in capitals, then one clear sentence.",
          "Keep bullets under 200 characters. Long bullets are cut on mobile and the strongest point disappears.",
        ],
      },
      {
        heading: "3. Use backend search terms without repetition",
        paragraphs: [
          "The backend field has a byte limit, not a word limit. Do not repeat words already in the title; Amazon indexes them anyway. Fill the field with synonyms, misspellings, Spanish or German terms if you sell there, and use-case phrases.",
          "No commas are needed. Spaces separate terms, and every duplicate wastes space.",
        ],
      },
      {
        heading: "4. Fix the reasons Amazon stops indexing",
        paragraphs: [
          "Listings silently lose indexing when the title contains promotional words, all caps, emojis, seller names or price claims. Category-specific rules also restrict what can appear in the title.",
          "Check indexing by searching your exact ASIN plus a keyword. If the product does not appear, the word is not indexed, no matter what the copy says.",
        ],
      },
      {
        heading: "5. Connect the copy to the images",
        paragraphs: [
          "The main image wins the click; images two to six win the sale. Each of the first five images should answer one bullet. If bullet three says it fits a 15-inch laptop, image three shows the laptop inside.",
          "Copy and images that tell the same story raise conversion, and conversion is the strongest ranking signal you can influence.",
        ],
      },
      {
        heading: "6. Measure and change one thing at a time",
        paragraphs: [
          "Change the title this week, the bullets next week. If you change everything at once you will never know which change worked.",
          "Track session percentage and unit session percentage in Business Reports. A rising session count with flat conversion means the copy attracts the wrong buyer, not that the copy is bad.",
        ],
      },
    ],
    takeaways: [
      "One main keyword per listing, placed at the start of the title.",
      "Write bullets as answers to buyer questions, under 200 characters.",
      "Backend terms: no repeats, no commas, use synonyms and misspellings.",
      "Promotional language and all caps can block indexing.",
      "Change one element per week and measure conversion.",
    ],
    faq: [
      {
        q: "How many keywords should a title contain?",
        a: "Two or three natural phrases. Stuffing more makes the title unreadable and does not add ranking.",
      },
      {
        q: "Do backend keywords still matter in 2026?",
        a: "Yes, for synonyms and misspellings that do not fit the visible copy. They are a supplement, not a replacement for a strong title.",
      },
    ],
  },
  {
    slug: "tiktok-shop-product-trends",
    title: "TikTok Shop product trends: how to read a trend before it peaks",
    description:
      "Which signals show a TikTok Shop product is still rising, how to separate a short spike from a durable trend, and when to stop buying inventory.",
    category: "Ürün Araştırması",
    date: "2026-12-06",
    readMinutes: 9,
    image: "/blog/tiktok-shop-urun-trendleri.jpg",
    imageAlt: "Phone showing short video product clips with rising chart",
    keywords: ["tiktok shop products", "tiktok product trends", "trending products 2026", "viral product research"],
    intro: [
      "TikTok creates demand faster than any other channel and destroys it just as fast. Buying inventory at the top of a spike is how sellers lose money on a product that looked like a winner.",
      "You need three signals before you order: rising video count, rising seller count with sold-out stock, and a price that still leaves margin after shipping.",
    ],
    sections: [
      {
        heading: "1. Count videos, not views",
        paragraphs: [
          "One video with two million views is an accident. Forty videos from different accounts with 20,000 to 200,000 views each is a trend. Count how many different creators posted the same product in the last seven days.",
          "If the number grows every week, demand is still expanding. If it is flat while views fall, the peak has passed.",
        ],
      },
      {
        heading: "2. Watch stock-outs as a demand signal",
        paragraphs: [
          "When several sellers run out of stock, demand is stronger than supply. That is your window: a small batch arrives while buyers are still searching.",
          "Track the same five listings daily for a week. Note the sold count and the stock level. A listing that sells 300 units a day and restocks every three days is a real market.",
        ],
        bullets: [
          "Sold count rising faster than new sellers",
          "Repeated stock-outs in the top five listings",
          "Comment section asking where to buy",
        ],
      },
      {
        heading: "3. Test the price ceiling early",
        paragraphs: [
          "Viral products are usually sold at a discount in the first weeks. Check the original price and whether buyers accept it. If the whole market sells at the discounted price, your margin will be thin from day one.",
          "Estimate shipping weight and volume before you order. A light product that ships cheaply survives a price war; a bulky one does not.",
        ],
      },
      {
        heading: "4. Decide the exit before the entry",
        paragraphs: [
          "Write down the date you will stop reordering. Trends usually run eight to fourteen weeks from first viral video to price collapse.",
          "Plan to sell the last batch at cost. Inventory left after the trend is a total loss, not a slow sale.",
        ],
      },
      {
        heading: "5. Build a second product from the same audience",
        paragraphs: [
          "The audience is worth more than the product. If 5,000 people bought a posture corrector from you, they will look at the next product you show them.",
          "Collect emails or build a follow list from day one. That is how a trend product becomes a store instead of a spike.",
        ],
      },
    ],
    takeaways: [
      "Count unique creators per week, not total views.",
      "Stock-outs across several sellers confirm real demand.",
      "Check whether the market accepts the full price.",
      "Set an exit date and stop reordering before the price collapses.",
      "Use trend buyers to launch the next product.",
    ],
    faq: [
      {
        q: "How long does a TikTok trend last?",
        a: "Usually eight to fourteen weeks from the first viral video. Some categories repeat seasonally.",
      },
      {
        q: "Is it too late if the product already has many videos?",
        a: "Not always. If sellers are out of stock and reviews are recent, there is still room for a fast, small batch.",
      },
    ],
  },
  {
    slug: "ugc-ad-hooks-that-convert",
    title: "UGC ad hooks: 15 openings that stop the scroll in 3 seconds",
    description:
      "Why most UGC ads die in the first three seconds, how to write hooks from customer language, and a test plan that finds the winner on a small budget.",
    category: "Pazarlama",
    date: "2026-12-05",
    readMinutes: 9,
    image: "/blog/ugc-reklam-hooklari.jpg",
    imageAlt: "Creator filming a product video with a phone on a tripod",
    keywords: ["ugc ads", "ad hooks", "tiktok creative testing", "facebook ad creative"],
    intro: [
      "A UGC ad is not a testimonial. It is a short story that looks like a friend talking to a friend, and the first three seconds decide if anyone hears the rest.",
      "Hooks are not clever lines. They are the exact sentence a customer used when they described the problem. Your job is to collect those sentences and put them on screen.",
    ],
    sections: [
      {
        heading: "1. Mine hooks from reviews and support messages",
        paragraphs: [
          "Read the one-star and three-star reviews of your competitors. The complaint is the hook: 'my back hurt by 3pm' beats 'ergonomic posture support'.",
          "Keep a sheet with the exact words. Twenty real sentences give you twenty hooks, and they cost nothing.",
        ],
        bullets: [
          "Problem in the customer's words",
          "The moment they gave up on the old solution",
          "The result they describe after buying",
        ],
      },
      {
        heading: "2. Show the problem before the product",
        paragraphs: [
          "The product should not appear in the first second. The viewer must first recognise themselves in the scene: the messy drawer, the tangled cable, the shirt that will not stay tucked.",
          "Recognition buys you the next five seconds. That is where the product enters.",
        ],
      },
      {
        heading: "3. Keep the ad under 20 seconds",
        paragraphs: [
          "Hook, proof, result, call to action. Four beats in under twenty seconds. Every extra second lowers the completion rate and raises the cost per click.",
          "Cut the introduction completely. Nobody needs to know who you are before they know why they should care.",
        ],
      },
      {
        heading: "4. Test hooks, not whole ads",
        paragraphs: [
          "Keep the same body and edit three different openings. Run them at an equal budget for three days. Compare the three-second view rate first, then click rate.",
          "A hook with a strong hold but weak clicks brings the wrong audience. A hook with weak hold has no future, no matter how good the product shot is.",
        ],
      },
      {
        heading: "5. Refresh before performance drops",
        paragraphs: [
          "Creative fatigue is predictable. When frequency passes three and click rate falls for three days in a row, the ad is tired. Prepare the next two hooks in advance.",
          "Reuse the winning hook with new footage. The opening is the expensive part to find; the footage is cheap to replace.",
        ],
      },
    ],
    takeaways: [
      "Write hooks from real customer sentences, not from marketing ideas.",
      "Do not show the product in the first second.",
      "Four beats under twenty seconds is enough.",
      "Test openings with the same body and equal budgets.",
      "Watch frequency and prepare replacements early.",
    ],
    faq: [
      {
        q: "Do I need a professional creator?",
        a: "No. A clear phone shot in daylight with a real person speaking converts better than a polished studio clip in most categories.",
      },
      {
        q: "How much budget does a creative test need?",
        a: "Enough for about 2,000 impressions per variant. Below that the result is noise.",
      },
    ],
  },
  {
    slug: "unit-economics-profit-math",
    title: "Unit economics: the profit math every store must do first",
    description:
      "Contribution margin, CAC, break-even ROAS and payback in one worked example. Stop judging a product by its selling price.",
    category: "Maliyet & Kâr",
    date: "2026-12-04",
    readMinutes: 10,
    image: "/blog/birim-ekonomi-kar-hesabi.jpg",
    imageAlt: "Calculator, invoice and profit spreadsheet on a desk",
    keywords: ["unit economics", "contribution margin", "break even roas", "ecommerce profit calculation"],
    intro: [
      "A product that sells for 40 dollars and costs 10 dollars can still lose money. The number that matters is what is left after every variable cost, per unit, per order.",
      "This is the calculation we run before any inventory decision. It takes ten minutes and it prevents most bad purchases.",
    ],
    sections: [
      {
        heading: "1. Start from the real landed cost",
        paragraphs: [
          "Landed cost is product price plus freight plus duty plus inspection plus the bank and payment fees on the supplier side. It is always higher than the quote.",
          "Add a 3% buffer for currency movement and a 2% buffer for damaged units. These two lines are small but they decide whether the product is profitable.",
        ],
      },
      {
        heading: "2. Subtract variable costs to get contribution margin",
        paragraphs: [
          "From the sale price, remove marketplace commission, payment fee, shipping to the customer, return allowance and packaging. What remains is contribution margin, the money that pays for ads and fixed costs.",
          "Target at least 35% of the sale price. Under 25%, one bad month of ad costs turns the product into a loss.",
        ],
        bullets: [
          "Sale price minus all variable costs = contribution margin",
          "Contribution margin covers ads first, then fixed costs",
          "Below 25% there is no room for a bad month",
        ],
      },
      {
        heading: "3. Calculate break-even ROAS before you launch",
        paragraphs: [
          "Break-even ROAS equals sale price divided by contribution margin. A 40 dollar product with 16 dollars of margin breaks even at 2.5 ROAS.",
          "Write this number on the wall. Every ad decision is compared with it, not with a feeling about the creative.",
        ],
      },
      {
        heading: "4. Add the repeat rate",
        paragraphs: [
          "A first order that breaks even can still be excellent if 30% of buyers come back. Model month one, month two and month three with the repeat rate included.",
          "If the product has no repeat purchase, the first order must be profitable on its own. Do not plan for a second sale that will not happen.",
        ],
      },
      {
        heading: "5. Stress-test the numbers",
        paragraphs: [
          "Run the model with a 10% higher cost, a 10% lower price and a 20% higher return rate. If the product survives all three, it is robust.",
          "Most products fail one of these tests. Better to learn it in a spreadsheet than in a warehouse.",
        ],
      },
    ],
    takeaways: [
      "Use landed cost, never the supplier quote, as your cost basis.",
      "Contribution margin should be at least 35% of the sale price.",
      "Break-even ROAS equals price divided by contribution margin.",
      "Model repeat purchases only when they exist.",
      "Stress-test cost, price and return rate.",
    ],
    faq: [
      {
        q: "What is a good contribution margin for e-commerce?",
        a: "35% or more for paid traffic. Subscription products can work lower because of guaranteed repeat revenue.",
      },
      {
        q: "Should ad cost be part of unit economics?",
        a: "Keep it separate. Contribution margin tells you what you can spend on ads; CAC tells you what you actually spend.",
      },
    ],
  },
  {
    slug: "reduce-return-rate",
    title: "How to cut your return rate: 9 fixes that work in apparel and home",
    description:
      "Returns eat the margin you calculated. Fix size data, photos, packaging and post-purchase messages to keep the return rate under control.",
    category: "Büyüme",
    date: "2026-12-03",
    readMinutes: 9,
    image: "/blog/iade-orani-dusurmek.jpg",
    imageAlt: "Packed parcel ready for return on a warehouse table",
    keywords: ["reduce return rate", "ecommerce returns", "size chart", "return cost calculation"],
    intro: [
      "A 25% return rate does not cost you 25% of revenue. It costs the shipping both ways, the repacking, the lost ad spend and the risk that the item cannot be resold at full price.",
      "In apparel the real cost per return is often 1.5 times the shipping fee. That is enough to turn a healthy product into a break-even one.",
    ],
    sections: [
      {
        heading: "1. Publish measurements, not sizes",
        paragraphs: [
          "A size chart with S, M, L is a guess. A chart with chest, waist and length in centimetres is a decision. Add the model's height, weight and the size worn in the photo.",
          "Products with a measured chart see fewer 'too small' returns. This is the cheapest fix available.",
        ],
      },
      {
        heading: "2. Show the product at real colour temperature",
        paragraphs: [
          "Studio light turns navy into blue. Buyers return items that do not match the photo. Add one photo in daylight and one short video where the colour is visible.",
          "State the material and its feel in words: 100% cotton, 220 gsm, pre-shrunk. Buyers who know what to expect keep the item.",
        ],
      },
      {
        heading: "3. Set expectations before the order ships",
        paragraphs: [
          "A confirmation email with the delivery date, the size ordered and a link to the size chart reduces 'changed my mind' cancellations.",
          "For pre-orders, say the exact ship date. Silence creates cancellations.",
        ],
      },
      {
        heading: "4. Make the return process a data source",
        paragraphs: [
          "Ask one question at return: size, quality, colour, damaged or changed mind. Tag every answer. After 50 returns you will see one cause that dominates.",
          "Fix that cause first. It is usually size data or a photo that misleads.",
        ],
      },
      {
        heading: "5. Price the return into the product",
        paragraphs: [
          "Add the expected return cost into the unit economics. A 15% return rate with 8 dollars of cost per return is 1.20 dollars per order. If the margin cannot carry it, the price is wrong.",
          "Do not hide the cost by refusing returns. In most markets the law gives the buyer the right anyway.",
        ],
      },
    ],
    takeaways: [
      "Use a measured size chart, not letter sizes alone.",
      "Show the real colour and the real material in words.",
      "Send the delivery date at order confirmation.",
      "Tag every return with one reason and fix the top cause.",
      "Include the expected return cost in unit economics.",
    ],
    faq: [
      {
        q: "What return rate is normal?",
        a: "Around 5 to 10% for home goods and 15 to 30% for apparel. Compare with your own category, not with the average of all retail.",
      },
      {
        q: "Does free returns increase sales enough to pay for itself?",
        a: "Only when the return rate stays low. Test it for one month with tagged orders before you make it permanent.",
      },
    ],
  },
  {
    slug: "shopify-store-audit-checklist",
    title: "Shopify store audit: 21 checks that lift conversion",
    description:
      "A practical audit of your product page, cart, checkout and mobile layout. Each check has a fix you can ship the same day.",
    category: "Büyüme",
    date: "2026-12-02",
    readMinutes: 10,
    image: "/blog/shopify-magaza-kontrol-listesi.jpg",
    imageAlt: "Store analytics dashboard on a laptop next to a notebook",
    keywords: ["shopify audit", "ecommerce conversion rate", "product page optimization", "cart abandonment"],
    intro: [
      "Most stores do not need more traffic. They need the traffic they already pay for to convert. A store-wide conversion rate of 1% with a 3% potential is a 200% revenue difference at the same ad spend.",
      "Run this audit on mobile first. That is where most of your visitors are, and it is where every layout problem appears.",
    ],
    sections: [
      {
        heading: "1. Product page: five checks",
        paragraphs: [
          "The first screen must show the product, the price, the shipping promise and one clear buy button. No carousel that needs a swipe to see the price.",
          "Below that, images that answer objections, a size or specification table, stock status and delivery estimate. Reviews with photos come last but visible.",
        ],
        bullets: [
          "Price and buy button above the fold on a phone",
          "At least five images, one with size reference",
          "Delivery date, not 'fast shipping'",
          "Stock level visible when low",
          "No autoplay video with sound",
        ],
      },
      {
        heading: "2. Cart and checkout: five checks",
        paragraphs: [
          "Hide forced account creation. Offer guest checkout. Keep the order summary visible on mobile.",
          "Show total cost including shipping before the payment step. Surprise costs at the last step cause more abandonment than anything else.",
        ],
      },
      {
        heading: "3. Trust: four checks",
        paragraphs: [
          "Contact information, a real address or company name, a return policy in plain language and a visible payment security mark. Buyers look for these before they enter card details.",
          "Do not use stock trust badges that do not belong to you. They lower trust when a buyer recognises the template.",
        ],
      },
      {
        heading: "4. Speed and technical: four checks",
        paragraphs: [
          "Test the product page on a throttled connection. If the largest image takes more than 2.5 seconds to appear, you lose buyers before the price.",
          "Compress images, remove unused apps, and check that the theme does not load three font weights you never use.",
        ],
      },
      {
        heading: "5. Measurement: three checks",
        paragraphs: [
          "Track add-to-cart rate, checkout start rate and purchase rate separately. A low add-to-cart is a product page problem; a low purchase rate is a checkout problem.",
          "Set up one funnel report and look at it weekly. Without a funnel, every fix is a guess.",
        ],
      },
    ],
    takeaways: [
      "Audit mobile before desktop.",
      "Price and buy button must be visible without scrolling.",
      "Remove forced account creation.",
      "Show total cost before payment.",
      "Split the funnel into add-to-cart, checkout start and purchase.",
    ],
    faq: [
      {
        q: "What conversion rate is normal for Shopify?",
        a: "Around 1.5 to 3% for paid traffic. Below 1% usually means a product page or traffic quality problem.",
      },
      {
        q: "How often should I audit the store?",
        a: "A full audit every quarter and a mobile check after every theme or app change.",
      },
    ],
  },
];
