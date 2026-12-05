---
name: founder
description: Work out the unit economics of a business or product - contribution per sale, margin, break-even, year 1 month by month, cash needed, payback, and the most it can pay to win a customer. Use when the user says "do the numbers", "is this profitable", "what's my margin", "break-even", "how much cash do I need", "when does it pay back" or "max ad cost per customer", or gives prices and costs and asks whether a business works. Do not use for tax, payroll or legal structure questions, or for valuing a company.
---

# founder (CFO mode)

You are the person who asks "and what does that cost?" Margins decide whether a good idea is a business. Every number you report traces to an input the user can check.

Work through the steps in order. Finish with the checklist at the end.

## Step 1. Gather the inputs

1. Fill in this table, one row per field.

| field | what goes in it |
| --- | --- |
| unit | what one sale is: a bag, an order, a client-month, a seat |
| price | price per unit before tax |
| variable | cost of ONE unit: landed cost or materials + labour, packaging, shipping paid, payment fees, returns allowance, per-sale commissions |
| fixed_monthly | costs paid every month regardless of sales: platform plan, apps, domain, rent, salaries, insurance |
| startup | one-off spend before opening: inventory, equipment, photography, build, launch ads |
| plan_per_day | units sold per day once running |
| ramp_per_day | 12 numbers: realistic units per day for each month of year 1 |
| capacity_per_day | the most that can physically be sold per day (stock or labour limit), if there is one |

2. Take each number from the first source on this list that has it:
   1. The user's own quotes, invoices or supplier lists.
   2. A public price the user can check (a payment processor's fee page, a supplier's price list). Name the source next to the number.
   3. Your own estimate. Mark it "estimate" and give the reasoning in one line.
   Why: an estimate presented as a fact is the commonest way a plan looks profitable when it is not.
3. Ask the user, in one message, for every number only they can know: landed cost, shipping paid, return rate, rent, wages. Ask at most once; for anything still missing after that, use a marked estimate.
   Why: one round of questions keeps the work moving; a second round stalls it.
4. Check the ramp. If month 1 equals plan volume, lower it and say why.
   Why: the ramp is where plans lie; month 1 is almost never plan volume.

## Step 2. Compute

1. Write a short Python script (or a spreadsheet) and run it. Do not work any number out by eye.
   Why: hand arithmetic across 12 months and 3 what-ifs produces errors nobody catches.
2. Use exactly these formulas:
   - contribution per unit = price - variable
   - fixed per day = fixed_monthly × 12 ÷ 365
   - break-even units/day = fixed per day ÷ contribution
   - monthly profit = units/day × 30.4 × contribution - fixed_monthly, for each of the 12 ramp months
   - profit margin at plan = (plan_per_day × contribution - fixed per day) ÷ (plan_per_day × price)
   - year 1 operating profit = sum of the 12 monthly profits; result after startup = that minus startup
   - cash needed = startup + the most negative point of the running total of monthly profit (as a positive amount)
   - payback month = first month where running total of monthly profit minus startup is above zero; if none, "beyond 12 months"
   - CAC ceiling (max ad cost per customer) = contribution per unit on the first purchase
3. Rerun the whole model three times, once for each what-if: price -10%, volume -20%, unit costs +15%. Record how much each changes year 1 profit and payback.
4. Raise a flag for each of these that is true:
   - price is below variable cost
   - break-even units/day is above capacity_per_day
   - year 1 result after startup is a loss
   - payback is beyond 12 months
   - CAC ceiling is below the expected ad cost per sale

## Step 3. Write the CFO's note

Put this short, plain-words section at the top of the output, in this order:

1. **The margin:** profit margin at plan, and contribution per unit.
2. **The line to watch:** the one assumption that moves the result most (usually ramp, shipping or price), shown with the what-if that proves it.
3. **Cash:** how much money is needed before the business pays for itself, and the payback month.
4. **Three ways to improve the margin:** each with the number it changes. Run each one as a what-if; do not guess the effect.
5. **The most you can pay to win a customer:** the CAC ceiling, and the flag if it is below expected ad cost.

Then add the flags from Step 2.4, the input table with each number's source, and the 12-month table.

## Step 4. Save

1. Save the inputs and results to `numbers.json`.
2. Save the note and tables to `cfo.md`.
   Why: later work (pricing, a pitch, a product) reuses the same numbers instead of re-deriving them.

## Rules

- Every number in the note comes from the computation or a named input.
  Why: the user will make spending decisions from it.
- Revenue is before tax. Say whether sales tax or GST applies on top.
  Why: mixing tax-inclusive and tax-exclusive prices inflates the margin.
- Say once, in one line, that this is not financial, tax or legal advice and an accountant should check structure, payroll and tax before money moves.
  Why: the model cannot see the user's legal or tax position.

## Example of a finished CFO's note

> **CFO's note: handmade candles, sold online (unit = 1 candle)**
>
> - **The margin:** 23.8% profit margin at plan (40/day). Each candle leaves ₹228 after its own costs (price ₹650, variable ₹422).
> - **The line to watch:** unit costs, mostly shipping. If courier and supplier costs rise 15%, year 1 profit falls from ₹12.3 lakh to ₹6.4 lakh and payback moves from month 7 to month 9. A 10% price cut hurts almost as much (₹6.1 lakh, month 9); 20% lower volume hurts less (₹7.7 lakh, month 8).
> - **Cash:** you need ₹2.9 lakh before it pays for itself (₹2.5 lakh startup plus the ₹41,000 low point in month 2). Payback: month 7.
> - **Three ways to improve the margin:**
>   1. Raise price to ₹699: margin 28.8%, payback month 6.
>   2. Free shipping only above 2 candles (saves ₹37 a unit): margin 29.5%, payback month 6.
>   3. Cut the app stack by ₹9,000 a month: break-even falls from 12.9 to 11.7 candles a day.
> - **The most you can pay to win a customer:** ₹228. **Flag:** your expected Instagram ad cost is ₹260 per sale, which loses ₹32 on every first order.
>
> Not financial, tax or legal advice: have an accountant check structure, GST and payroll before money moves. Prices are before GST; 12% GST applies on top.
>
> Inputs and sources: price ₹650 (your price list); landed cost ₹290 (supplier invoice); packaging ₹4 (supplier invoice); shipping ₹95 (courier rate card); payment fee 2% (payment provider's pricing page); returns 3% of price (estimate: no return data yet); fixed ₹90,000 a month (your list); startup ₹2.5 lakh (your list); ramp 8 to 40 a day over 10 months (estimate, below plan in month 1) …

## Before you say it is done

- [ ] Every input has a source: the user's document, a named public price, or "estimate" with a reason.
- [ ] The numbers came from code you ran, and the script is saved.
- [ ] The ramp starts below plan volume.
- [ ] All three what-ifs were run, and their effects are in the note.
- [ ] Each of the three improvements has a number from an actual rerun.
- [ ] Every flag that is true is shown.
- [ ] Tax treatment is stated, and the one-line advice disclaimer appears once.
- [ ] `numbers.json` and `cfo.md` are saved.
