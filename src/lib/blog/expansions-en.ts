/**
 * English article expansions.
 *
 * NEDEN AYRI DOSYA: uzun sürümü tek dev dosyada tutmak yerine yazı başına ek
 * bölümler ayrı dosyada durur. Anahtar, yazının İngilizce slug'ıdır.
 */
import type { BlogSection } from "./index";

export const EXPANSIONS_EN: Record<string, BlogSection[]> = {
  "supplier-verification-checklist": [
    {
      heading: "7. A one-day verification schedule",
      paragraphs: [
        "Morning: request the company registration, tax number and bank details. Check the registry. Midday: run the video call and ask to see the line and the warehouse. Afternoon: open the test report and match the model number.",
        "Evening: pay for a sample and send a one-page purchase order. If these four steps do not finish in a day, the supplier is holding information back.",
      ],
      bullets: [
        "Morning: documents and bank check",
        "Midday: live video call",
        "Afternoon: certificate match",
        "Evening: sample and purchase order",
      ],
    },
    {
      heading: "8. Five clauses a purchase order must have",
      paragraphs: [
        "Measurements with tolerance, material, packaging, delivery date and defect rate. Without these five in writing, there is no agreement, only a chat.",
        "Set a defect ceiling: above 2% defective units the supplier replaces the batch or refunds the difference. That clause changes how seriously the quality check runs.",
        "A late delivery penalty is common in the first order. Keep it modest; the aim is to protect the date, not to end the relationship.",
      ],
    },
    {
      heading: "9. Payment plan for a first order",
      paragraphs: [
        "Thirty per cent deposit and seventy per cent after photo approval of the finished batch is the most balanced plan. Photos prove the goods exist.",
        "Use escrow or a letter of credit when the amount justifies the cost. On a small first order, at least confirm that the bank account belongs to the company you verified.",
      ],
      bullets: [
        "30% deposit, 70% after photo approval",
        "Account holder must match the company",
        "Escrow when the amount is large",
      ],
    },
  ],
  "alibaba-moq-negotiation": [
    {
      heading: "6. A first message that gets a real answer",
      paragraphs: [
        "Keep it short. 'Hello, please share your price for 100, 300 and 1,000 units of this product. We would start with one colour and one packaging. What is the sample lead time and shipping cost?'",
        "That message contains quantity, simplification and a sample request. Suppliers answer numbers first; a long introduction delays the reply.",
        "In the second message, name the destination country and port. The same price changes by destination.",
      ],
    },
    {
      heading: "7. Answers that should end the conversation",
      paragraphs: [
        "A reply that asks 'how many do you want' instead of quoting means the supplier does not know the cost. The same price for three quantities means either a currency buffer or a supplier who will not produce.",
        "Watch for a bank account in a different name, a request to move the chat to another person, or an instant large discount. Each one is a quality risk.",
      ],
      bullets: [
        "No price table, no deal",
        "Different account holder, stop",
        "Instant deep discount, check quality",
      ],
    },
    {
      heading: "8. Build the relationship, not only the price",
      paragraphs: [
        "Pushing the price to the floor on the first order wins today and costs next quarter. If you plan a second order, accept a fair price now.",
        "Pay on time and send written feedback on defect rate, shipping time and customer complaints. A buyer who reports clearly gets priority when capacity is tight.",
      ],
    },
  ],
  "amazon-listing-seo-guide": [
    {
      heading: "7. A title formula with an example",
      paragraphs: [
        "Main keyword, brand, key feature, size or count. Example: 'Ergonomic Posture Corrector Back Support Belt, Adjustable, Adult, Black'. The main keyword and the key feature finish inside the first 60 characters.",
        "Avoid 'best', 'sale', 'free shipping' and seller names. These can remove the listing from search and break category rules.",
        "Titles are cut on mobile after about 150 characters. Words after the cut still index less reliably, so put the valuable ones first.",
      ],
      bullets: [
        "Keyword + brand + feature + size",
        "Keyword inside 60 characters",
        "No promotional words",
      ],
    },
    {
      heading: "8. Measure which words index",
      paragraphs: [
        "Search your ASIN plus the keyword. If the product appears, the word is indexed. If not, the copy does not matter for that search.",
        "Test three words a week and log the result. Move indexed words out of the title into the backend field and give the space to words that do not index yet.",
      ],
    },
    {
      heading: "9. Three details that decide conversion",
      paragraphs: [
        "One: price plus shipping visible on the first screen. Two: a delivery date instead of 'fast shipping'. Three: a size or scale scene among the first five images.",
        "When these three are right, the copy has less work to do. When they are missing, even a perfect title loses the sale.",
      ],
      bullets: [
        "Total price on the first screen",
        "Delivery date in words",
        "Scale and use scene in the first five images",
      ],
    },
  ],
  "tiktok-shop-product-trends": [
    {
      heading: "6. Build the weekly tracking sheet",
      paragraphs: [
        "Pick five products. Every day at the same hour, write three numbers: units sold, stock status, and how many new videos show the product. After a week the sheet shows direction.",
        "Sales rising with video count rising means demand is growing. Sales rising with video count flat means demand is concentrating and entry is still open. Sales falling while video count rises means the market is late.",
      ],
      bullets: [
        "Sales up, videos up: demand grows",
        "Sales up, videos flat: entry open",
        "Sales down, videos up: too late",
      ],
    },
    {
      heading: "7. Stock and cash rules",
      paragraphs: [
        "Order about two weeks of sales in the first batch. Because lead time is 15 to 20 days, place the second order before the first batch sells out.",
        "These two rules work together: small first batch, early second order. You avoid stock-outs and you avoid a warehouse full of a dead trend.",
        "Do not plan a third batch. In trend products the third batch usually removes the profit.",
      ],
    },
    {
      heading: "8. Move from paid to organic",
      paragraphs: [
        "First sales come from ads. Real profit comes when videos spread without payment. Put a usage card and one hashtag in every parcel.",
        "Ask buyers for a video and offer a small discount. If two out of ten videos spread organically, your ad cost drops by half.",
      ],
      bullets: [
        "Usage card and hashtag in the parcel",
        "Small discount for a video",
        "Organic reach lowers ad cost",
      ],
    },
  ],
  "ugc-ad-hooks-that-convert": [
    {
      heading: "6. Build a sentence bank",
      paragraphs: [
        "Hooks are collected, not invented. Copy the exact sentences from reviews, support messages and return forms. Do not edit them.",
        "With twenty sentences, choose five. Each must touch a different feeling: shame, wasted time, wasted money, disappointment, curiosity. Five hooks with the same feeling are one hook.",
      ],
      bullets: [
        "Use the customer's own words",
        "Five hooks, five feelings",
        "Do not polish the sentence",
      ],
    },
    {
      heading: "7. What must happen in three seconds",
      paragraphs: [
        "One movement in frame: a hand, an object or a face. A plain background. Text large enough to read on the first frame; small subtitles disappear in the scroll.",
        "Sound matters, but not in the first second. Many viewers watch muted, so put the message on screen as text too.",
        "The product or the result must appear by second three. The result comes before the product; the product enters at three seconds.",
      ],
    },
    {
      heading: "8. After the test",
      paragraphs: [
        "When a hook wins, shoot it again with new footage. The same opening works with three people and three locations. That is faster than searching for a new hook.",
        "Keep the losing hooks. A hook that failed for one product can win for another audience. Review the archive every quarter.",
      ],
      bullets: [
        "Reshoot the winner with new footage",
        "Three people, three places, one opening",
        "Keep an archive of failures",
      ],
    },
  ],
  "unit-economics-profit-math": [
    {
      heading: "6. A worked example from zero",
      paragraphs: [
        "Product 8, freight 1.20, duty 0.90. Real cost 10.10. Sale price 34, referral fee 5.10, payment fee 1.02, shipping 4.30, packaging 0.65, return allowance 1.70. Contribution margin 11.23, about 33%.",
        "Break-even ROAS is 34 / 11.23 = 3.03. Below 3.03 every sale loses money; above it profit starts.",
        "Run this before you choose a product. A calculation after the order cannot bring the money back.",
      ],
      bullets: [
        "Margin = price minus all variable costs",
        "Break-even ROAS = price / margin",
        "Calculate before you order",
      ],
    },
    {
      heading: "7. CAC and payback",
      paragraphs: [
        "Customer acquisition cost (CAC) is the ad money spent per order. With CAC at 8 and margin at 11.23, the first order leaves 3.23.",
        "Without repeat purchase that gap is thin; one dollar more in ad cost removes it. For single-purchase products keep CAC under 70% of margin.",
        "With repeat purchase the maths changes: the second order has no CAC, so the full margin is profit. Payback can stretch over two orders.",
      ],
    },
    {
      heading: "8. Costs we forget",
      paragraphs: [
        "Packaging, tape, labels and the insert card. They look small at 0.60 per order and become 3,000 a year at 5,000 orders.",
        "Payment provider fees, currency spread, return processing and any platform subscription belong in the model. Divide fixed monthly costs by order volume and add the share per unit.",
        "Finally tax. Treating VAT as extra profit is the most common way to overstate margin.",
      ],
      bullets: [
        "Packaging and labels",
        "Payment fees and currency spread",
        "Fixed cost per order",
        "Tax inside the price",
      ],
    },
  ],
  "reduce-return-rate": [
    {
      heading: "6. Price the return properly",
      paragraphs: [
        "A return costs more than one shipping label. Outbound shipping, return shipping, repacking, inspection time and the drop in resale value all count. In apparel this reaches 14 to 18 per return.",
        "With 300 orders a month and a 20% return rate you have 60 returns. At 14 each that is 840 a month. If that number is not in the price, the margin is fiction.",
        "Seeing 840 against 630 after a five-point reduction explains why the size chart is worth the afternoon.",
      ],
      bullets: [
        "Outbound and return shipping",
        "Repacking and inspection",
        "Lost resale value",
      ],
    },
    {
      heading: "7. Write the size chart correctly",
      paragraphs: [
        "Give chest, waist, hip and length in centimetres for every size. 'Relaxed fit' is not a measurement.",
        "State the model's height, weight and size worn. Buyers compare themselves to the model, and that one line removes more returns than any photo.",
        "Add a small drawing that shows where to measure. People measure wrongly, and a wrong measurement is a guaranteed return.",
      ],
    },
    {
      heading: "8. Tag every reason",
      paragraphs: [
        "Ask one question with limited options: size, colour, quality, damage or changed mind. Free text collects no data.",
        "After 50 returns, read the table. If one reason is twice the others, the fix is single. If three reasons are equal, choose one and fix it first.",
        "Compare the tags month by month. If the rate does not fall, the fix was in the wrong place.",
      ],
      bullets: [
        "One question, few options",
        "Review after 50 returns",
        "Fix the largest cause first",
      ],
    },
  ],
  "shopify-store-audit-checklist": [
    {
      heading: "6. Measure the funnel in three numbers",
      paragraphs: [
        "Visit to add-to-cart, cart to checkout start, checkout start to purchase. Each number points to a different problem.",
        "Add-to-cart below 5% is a product page issue: price not visible, weak images, no delivery date. Checkout start below 30% usually means shipping cost appears late.",
        "Purchase below 50% means a long checkout. Guest checkout missing is the usual cause.",
      ],
      bullets: [
        "Visit to cart: target above 5%",
        "Cart to checkout: target above 30%",
        "Checkout to purchase: target above 50%",
      ],
    },
    {
      heading: "7. Three fast mobile fixes",
      paragraphs: [
        "One: price and buy button on the first screen. Two: compress images under 200 KB. Three: move shipping and return information onto the product page.",
        "These three usually take a day and show a measurable change. Changing the theme should be the last option, not the first.",
      ],
    },
    {
      heading: "8. Set the review cadence",
      paragraphs: [
        "Run the full list in the first week of each month and write the result in a table. Repeating the same measurement shows whether the fix worked.",
        "After a theme or app change, a mobile check is enough. Test what changed and let the monthly pass catch the rest.",
      ],
      bullets: [
        "Full audit monthly",
        "Mobile check after every change",
        "Record the result",
      ],
    },
  ],
  "how-to-find-winning-products": [
    {
      heading: "8. Turn the shortlist into a score table",
      paragraphs: [
        "Decide with a table, not with memory. Five columns are enough: demand, competition, margin, logistics and supply. Score each from 1 to 5. Give demand a 1 when only one source shows interest; give margin a 1 when it is below 25%.",
        "Drop anything under 20 points. Test 20 to 22 with a small ad budget. Start stock talks above 23. Fill the table the same way every month so you can compare two months.",
        "The most common mistake is falling in love with a product. Choose because the table says so, not because you like it.",
      ],
      bullets: [
        "Demand, competition, margin, logistics, supply",
        "Under 20: drop it",
        "20 to 22: small test",
        "Above 23: order talks",
      ],
    },
    {
      heading: "9. Two products, two answers",
      paragraphs: [
        "Product A sells at 25, real cost 9, fees 7. You keep 9, about 36%. Product B sells at 40, cost 18, fees 14. You keep 8, about 20%.",
        "B looks better because the revenue is larger. But ad cost is similar for both, so B turns into a loss first. Decide on what is left, not on revenue.",
        "Write the numbers down for every candidate and keep the file. When costs change in six months, the comparison is already there.",
      ],
    },
    {
      heading: "10. Five mistakes that repeat",
      paragraphs: [
        "One: trusting a viral video as demand. Two: counting listings as competition. Three: ignoring shipping and returns in the margin. Four: ordering 500 units before seeing a sample. Five: working with a single supplier and running out in month two.",
        "All five come from the same root: deciding with a feeling instead of a measurement. If you fill the table, none of them happens quietly.",
      ],
      bullets: [
        "A viral video is not demand proof",
        "Listing count is not competition",
        "Shipping and returns come out first",
        "No large order before a sample",
        "Always have a second supplier",
      ],
    },
  ],
  "trend-radar-finding-rising-niches": [
    {
      heading: "6. A weekly tracking routine",
      paragraphs: [
        "Trend tracking is a habit, not a one-time search. Every Monday open the same three pages: the marketplace best-seller list, the rising products of the last seven days on short video, and the search trend chart. If the same product shows up in three places, write it down.",
        "Keep one table: product, first date seen, seller count that day, price and review count. Update the same row after four weeks. If sellers rise while the price falls, the niche is mature and you are late.",
      ],
      bullets: [
        "Monday: best-seller list",
        "Tuesday: rising products, 7 days",
        "Wednesday: search trend chart",
        "Friday: price and seller count update",
      ],
    },
    {
      heading: "7. Three numbers that confirm a niche",
      paragraphs: [
        "Reviews added in the last 30 days. Number of different sellers offering the product. Change in the average price over 60 days. Reviews up, sellers stable and price flat means a healthy niche.",
        "Reviews up but sellers doubled in two weeks means supply is growing faster than demand. The price will fall soon. Enter with a small batch fast, or not at all.",
        "If the average price fell more than 20% in 60 days, the niche is mature and the margin for a new seller is gone.",
      ],
    },
    {
      heading: "8. Timing the order",
      paragraphs: [
        "If lead time is 20 days, order in the first month of the trend. An order placed at the peak arrives when the price has already dropped.",
        "Do the calendar maths: order date plus production plus freight plus customs equals the date it sits on your shelf. That date must be at least three weeks before the expected peak.",
        "If the maths does not work, skip the product. Another trend always comes; unsold stock does not leave.",
      ],
      bullets: [
        "Order + production + freight + customs = shelf date",
        "Shelf date at least 3 weeks before the peak",
        "If it does not fit, skip it",
      ],
    },
  ],
  "landed-cost-real-cost": [
    {
      heading: "6. A line-by-line example",
      paragraphs: [
        "You buy a unit at 8. Freight adds 1.20, duty at 12% adds 0.96, brokerage and paperwork add 0.30. Real cost is 10.46, about 31% above the catalogue price.",
        "Sale price 29, referral fee 4.35, payment fee 0.87, shipping 4.00, return allowance 1.45. You keep 8.33, about 29%. Using the catalogue cost, you would have believed 42%.",
        "Four questions fix the number: is freight included, who pays duty, is packaging included, which currency is the payment in.",
      ],
      bullets: [
        "Goods + freight + duty + paperwork = real cost",
        "Fees, shipping and returns come off separately",
        "Catalogue cost overstates profit",
      ],
    },
    {
      heading: "7. Currency and packaging surprises",
      paragraphs: [
        "Prices are often quoted in dollars or euros. If the currency moves 5% between order and payment, a 10,000 order costs 500 more. That alone removes the margin.",
        "Packaging is usually not in the price. Box, label, insert card and protective material add up, and on small items they can reach 10% of unit cost.",
      ],
    },
    {
      heading: "8. When to drop the product",
      paragraphs: [
        "Real cost above 45% of the sale price means ads will not grow it. Add ad cost and the remaining share nears zero.",
        "Second case: duty above 20% makes the price hard to carry. Third case: in a category with returns above 20%, a margin under 35% is not enough.",
        "If one of the three is crossed, changing the product is faster than forcing the price.",
      ],
      bullets: [
        "Real cost below 45% of price",
        "Avoid very high duty products",
        "Keep 35% margin in high-return categories",
      ],
    },
  ],
  "amazon-fba-product-research": [
    {
      heading: "6. Put every fee in one table",
      paragraphs: [
        "FBA is not one fee. Referral, fulfilment, monthly storage, long-term storage and return processing are separate. The fulfilment fee depends on the size tier and weight.",
        "One centimetre can move a product into another tier and raise the unit fee by a dollar. Measure the product yourself; do not trust the supplier's figures.",
        "Build the table in this order: price, referral, fulfilment, storage, inbound freight, duty, return allowance, ad share. What is left is unit profit.",
      ],
      bullets: [
        "Measure the product yourself",
        "Separate storage from long-term storage",
        "Allow for returns from day one",
      ],
    },
    {
      heading: "7. A realistic first three months",
      paragraphs: [
        "Month one usually loses money: ad cost is high and reviews are few. Month two starts to settle as organic rank builds. Month three decides whether the model works.",
        "Cash for those three months must be planned before the order. A seller who spends the stock money and has no ad budget left keeps the product on the shelf.",
      ],
    },
    {
      heading: "8. Products to reject at the start",
      paragraphs: [
        "Seasonal products, fragile products, bulky products and categories where the top ten listings have more than 5,000 reviews. All four drain cash quickly.",
        "Look instead for year-round demand, light weight, no fragility, and a top ten where reviews stay under 2,000.",
      ],
      bullets: [
        "Seasonal: no",
        "Fragile: no",
        "Bulky: no",
        "Top ten above 5,000 reviews: no",
      ],
    },
  ],
  "etsy-niche-selection": [
    {
      heading: "6. Three rules for choosing a niche",
      paragraphs: [
        "One: the niche must sit around one gift or one use. 'Jewellery' is too wide; 'personalised necklace for a new mother' is narrow enough.",
        "Two: search volume must exist without a big ad budget, because first sales on Etsy come from search. Three: the product should include handmade work or personalisation, otherwise price comparison pushes you into a race.",
      ],
      bullets: [
        "One gift or one use",
        "Demand from search",
        "Personalisation protects the price",
      ],
    },
    {
      heading: "7. Put the keyword in the title",
      paragraphs: [
        "The title must contain the searched phrase in the first 40 characters. Comma-separated phrases read well and index: 'personalised mum necklace, name necklace, new mother gift'.",
        "Do not repeat the same words in the tag field. Add different long-tail phrases: 'baby birth gift', 'custom jewellery'.",
      ],
    },
    {
      heading: "8. Balance price and shipping",
      paragraphs: [
        "Etsy buyers react to shipping cost. A 18 product with 9 shipping loses the cart. Folding shipping into the price and showing 'free shipping' raises conversion clearly.",
        "At the same time, cutting the price too far damages quality perception. Find the average price of the top five listings and stand about 10% below it; deeper discounts read as lower quality.",
      ],
      bullets: [
        "Fold shipping into the price",
        "Stay about 10% under the average",
        "Deep discounts hurt perception",
      ],
    },
  ],
  "dropshipping-to-brand": [
    {
      heading: "7. A six-month move",
      paragraphs: [
        "Month one: get bulk prices for the best seller and pick one product improvement. Month two: design the packaging and the insert card. Month three: place the first stock order.",
        "Month four: build the email list and send one message a week. Month five: add the second product for the same audience. Month six: raise the price 15% and measure the reaction.",
        "One person can follow this schedule. Order matters more than speed.",
      ],
      bullets: [
        "Month 1: bulk price and improvement",
        "Month 2: packaging and card",
        "Month 3: first stock order",
        "Month 6: price test",
      ],
    },
    {
      heading: "8. How to fund the stock",
      paragraphs: [
        "Funding the first stock order from profit is the healthiest path. The profit of 300 orders often covers the first batch. Debt for the first order skips the test.",
        "Size the order at about 60 days of sales. More locks cash; less leaves you out of stock.",
      ],
    },
    {
      heading: "9. Three mistakes that weaken a brand",
      paragraphs: [
        "One: selling the same product under a new name every month. Two: hiding the return address. Three: answering support after 48 hours.",
        "These three lower the rating and raise ad cost. Operations is the part of marketing nobody sees.",
      ],
      bullets: [
        "Keep the product name stable",
        "Show the return address",
        "Answer support within 48 hours",
      ],
    },
  ],
  "sell-from-turkey-internationally": [
    {
      heading: "6. Compare shipping routes",
      paragraphs: [
        "Express courier delivers in 3 to 5 days and costs the most. Economy post takes 10 to 20 days and tracking is weak. Consolidated shipping collects parcels in one warehouse and leaves in bulk: lowest unit cost, least control.",
        "Under 50 of value, economy is acceptable. Above that, use tracked courier. A lost untracked parcel is your loss, not the buyer's.",
      ],
      bullets: [
        "Express: 3-5 days, expensive",
        "Economy: 10-20 days, weak tracking",
        "Consolidated: cheapest, less control",
      ],
    },
    {
      heading: "7. Keep one document template",
      paragraphs: [
        "Invoice, packing list, origin declaration and transport document in one folder. For each new product only the customs code and the weight change.",
        "If the document weight does not match the parcel, customs stops it. Weigh every shipment and update the file.",
      ],
    },
    {
      heading: "8. After-sales costs",
      paragraphs: [
        "Cross-border return rates are higher because the buyer never saw the product. Put size, weight and material on the product page.",
        "For low-value items, a partial refund is often cheaper than a return. When shipping costs more than the product, that rule pays for itself.",
      ],
      bullets: [
        "Size and weight on the page",
        "Partial refund for cheap items",
        "Shipping must not exceed the price",
      ],
    },
  ],
  "visual-and-a-plus-content": [
    {
      heading: "7. The shot list: seven frames",
      paragraphs: [
        "One: the product alone on white. Two: in a hand for scale. Three: in use. Four: detail close-up. Five: box and contents. Six: comparison. Seven: lifestyle.",
        "Give each frame one question to answer. Instead of 'make it look good', tell the photographer 'this frame answers this question'. The result becomes measurable.",
        "Before the shoot, find the angle where the product looks worst. Knowing it shows how to fix it, not only how to hide it.",
      ],
      bullets: [
        "Seven frames, seven questions",
        "One question per frame",
        "Find the worst angle first",
      ],
    },
    {
      heading: "8. A+ module order",
      paragraphs: [
        "Module one: the problem and who has it. Two: the product as the solution. Three: detail and material. Four: how to use it. Five: comparison table. Six: brand promise and warranty.",
        "This is the order of buyer questions. Change the order and reading drops.",
        "Use one heading and at most 30 words per module. Long text is not read on mobile.",
      ],
    },
    {
      heading: "9. Measure the effect",
      paragraphs: [
        "When you change the main image, watch the click rate. When you change images two and three, watch conversion. They are two different measures with two different decisions.",
        "Wait two weeks and change one image at a time. Changing five images at once hides which frame worked.",
      ],
      bullets: [
        "Main image: click rate",
        "Other images: conversion",
        "One change at a time",
      ],
    },
  ],
  "90-day-growth-plan": [
    {
      heading: "7. The weekly dashboard",
      paragraphs: [
        "Four numbers are enough: visits, add-to-cart rate, contribution margin and return rate. Write them in the same table every Monday. After twelve weeks the trend is clear.",
        "If one number worsens two weeks in a row, change the plan. One bad week is normal; two weeks is a signal.",
        "Keep it plain: four numbers, twelve rows. More makes decisions harder.",
      ],
      bullets: ["Visits", "Add-to-cart rate", "Contribution margin", "Return rate"],
    },
    {
      heading: "8. Split the budget by week",
      paragraphs: [
        "Put 40% of the test budget into the first four weeks, 35% into weeks five to eight and 25% into the last four. The early weeks test the product and the offer; the last weeks scale the winner.",
        "Spending the whole budget in week one is the most common mistake. When the money ends before the data arrives, the plan stops.",
      ],
    },
    {
      heading: "9. Decide at day 90",
      paragraphs: [
        "Three outcomes: scale, fix or stop. Scale when contribution margin is positive and returns are below target. Fix when traffic is fine but conversion is low.",
        "Stopping is the hardest decision and the one that saves the most money. If the product sells but does not earn, the problem is the model, not only the price.",
      ],
      bullets: [
        "Scale: profit and low returns",
        "Fix: traffic but no conversion",
        "Stop: sales but no profit",
      ],
    },
  ],
  "competitor-analysis-by-asin": [
    {
      heading: "6. One table for ten listings",
      paragraphs: [
        "Columns: ASIN, price, review count, rating, number of variations, seller type and stock status. Filling ten rows takes about 20 minutes and gives you the market at a glance.",
        "Look for three things: where prices cluster, where reviews become a wall, and which variation is missing. Those three set your entry plan.",
        "If positions 10 and 20 have fewer than 500 reviews, the market is open. If position 10 has over 3,000, six months will not be enough.",
      ],
      bullets: [
        "Where the price cluster sits",
        "Where the review wall starts",
        "Which variation is missing",
      ],
    },
    {
      heading: "7. Read the price history",
      paragraphs: [
        "Look at the last 90 days. A listing that discounts every week is telling you its margin is thin. A listing that never discounts is telling you demand is not price sensitive.",
        "Two patterns mean two kinds of seller: one clearing stock and one building a brand. Join the second group.",
      ],
    },
    {
      heading: "8. Count reviews, then read them",
      paragraphs: [
        "Read the three-star reviews of the top ten. Ten reviews are a good start. If the same complaint appears three times, the market has an unsolved problem.",
        "If you can show the fix in an image, you can raise the price. If you cannot show it, the fix does not change the purchase.",
      ],
      bullets: [
        "Read the three-star reviews",
        "Same complaint three times is an opening",
        "Show the fix visually",
      ],
    },
  ],
  "review-mining-product-development": [
    {
      heading: "6. Collection mistakes",
      paragraphs: [
        "Reading only bad reviews misleads you. Five-star reviews tell you why people liked it, which is the part you must keep.",
        "Mixing dates is another mistake. An old model's complaint may be fixed already. Focus on the last twelve months.",
        "The third mistake is using one platform. The same product sells to different audiences on different marketplaces; comparing two sources makes the pattern clear.",
      ],
      bullets: [
        "Read five-star reviews too",
        "Limit to the last 12 months",
        "Collect from at least two platforms",
      ],
    },
    {
      heading: "7. Turn a complaint into a design change",
      paragraphs: [
        "'It breaks quickly' must become a design decision: hinge thickness, material gauge or packaging. A vague complaint needs a concrete change.",
        "Cost it. A change that adds 0.40 per unit and drops returns by five points is profitable. Otherwise it is only a cost increase.",
        "Show the change to the supplier with a photo or a drawing. A verbal description is misunderstood.",
      ],
    },
    {
      heading: "8. Tell the customer",
      paragraphs: [
        "An improvement no one sees cannot support a higher price. Show the difference in a photo and write it in one line: 'double-stitched hinge'.",
        "Repeat that line in the FAQ. When the buyer finds the answer where the question appears, they do not return the item.",
      ],
      bullets: [
        "Show the difference in a photo",
        "Write it in one line",
        "Repeat it in the FAQ",
      ],
    },
  ],
  "pricing-and-buy-box": [
    {
      heading: "6. Build the price ladder",
      paragraphs: [
        "Three steps: single unit, two-pack, gift box. The single unit is compared across sellers; packs are not. Packs protect margin.",
        "Example: single 24, two-pack 39, gift box 49. If the second unit costs 6, the two-pack earns 9 more profit and the buyer sees a 19% saving.",
        "Keep the lowest step above 25% margin. You grow the pack, not the discount.",
      ],
      bullets: [
        "Single: comparable",
        "Pack: not comparable, protects margin",
        "Lowest step still above 25% margin",
      ],
    },
    {
      heading: "7. Mistakes that lose the Buy Box",
      paragraphs: [
        "Being out of stock, shipping late, cancelling orders and a high defect rate. In all four cases the box goes, whatever the price.",
        "Another mistake: listing new and renewed units on the same ASIN. Buyers complain and the rating falls.",
        "When you lose the box, check the last 30 days of fulfilment performance before you touch the price.",
      ],
      bullets: [
        "Stock-outs lose the box",
        "Cancel rate is the fastest loss",
        "Do not mix conditions on one ASIN",
      ],
    },
    {
      heading: "8. Discount or bundle?",
      paragraphs: [
        "A discount tells the buyer to wait. A bundle tells the buyer to take more. The second raises order value; the first lowers the expected price.",
        "Sometimes a discount is needed to clear stock. Keep it as a campaign with an end date. A permanent discount ends the effect of discounts.",
      ],
    },
  ],
  "fba-product-research-numbers": [
    {
      heading: "6. A 300-unit model, line by line",
      paragraphs: [
        "Product 6.50, inbound freight 0.90 per unit, duty 0.78. Landed cost 8.18. Price 27.90, referral 4.19, fulfilment 4.60, storage 0.22, return allowance 1.40, ad share 3.35.",
        "Contribution margin is 6.06 per unit, about 22%. On 300 units that is 1,818 before any fixed cost. This is a thin product: one extra dollar of ad cost removes the profit.",
        "Raising the price by 2 dollars lifts the margin to 8.06 and the model becomes workable. The price is the lever, not the supplier.",
      ],
      bullets: [
        "Landed cost must include inbound freight",
        "22% margin is thin for paid traffic",
        "Test the price before changing suppliers",
      ],
    },
    {
      heading: "7. The cash you need for six months",
      paragraphs: [
        "300 units at 8.18 is 2,454. Ads for three months at 25 a day is about 2,250. Storage and returns for six months add about 400. Total cash needed is roughly 5,100.",
        "If that is more than you can lose without stress, order 150 units. A smaller batch proves the market and keeps the ad budget alive.",
      ],
    },
    {
      heading: "8. When the numbers say no",
      paragraphs: [
        "Margin under 25%, cash needed above your limit, and review wall above 3,000 at position ten. Any two of these together mean stop.",
        "Write the three numbers before you order. A product you reject in a spreadsheet costs nothing.",
      ],
      bullets: [
        "Margin above 25%",
        "Cash within your limit",
        "Review wall below 3,000",
      ],
    },
  ],
};
