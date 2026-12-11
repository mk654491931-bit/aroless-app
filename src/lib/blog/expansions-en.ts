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
};
