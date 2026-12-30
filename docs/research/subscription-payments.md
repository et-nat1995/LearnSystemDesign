# How can a one-person app take subscription payments?

Research for [issue #64](https://github.com/et-nat1995/LearnSystemDesign/issues/64). Checked 2026-12-30 against the providers' own pages. Prices and rules change, so check them again before building.

## Short answer

- **Use a merchant of record (MoR).** It is the legal seller, so it registers for, files and pays sales tax and VAT. With plain Stripe, you do.
- **Do not pick Lemon Squeezy.** New sign-ups closed on 2026-11-16 and it stops processing, renewals included, on 2027-03-31 ([announcement](https://www.lemonsqueezy.com/blog/saying-goodbye-to-lemon-squeezy)).
- **The candidates are Stripe Managed Payments, Paddle and Polar.** The seller's country and legal form decide which are open. This document assumes neither.
- **All of them need a small backend** to know who has paid. Checkout and cancellation can be hosted pages.

## Comparison

| | Stripe (plain) | Stripe Managed Payments | Paddle | Polar |
|---|---|---|---|---|
| Seller of record | You | Stripe | Paddle | Polar |
| Sales tax and VAT | You (Stripe Tax helps) | Stripe, in 80+ countries; you elsewhere | Paddle | Polar |
| Fee | 2.9% + 30¢, +0.7% Billing | the same, +3.5% | 5% + 50¢ | 5% + 50¢, or monthly plan |
| Hosted checkout | Yes | Yes | Yes (also overlay) | Yes |
| Hosted cancellation | Customer portal | Link website, or portal | Customer portal | Customer portal |
| Test mode | Sandboxes | Sandboxes | Separate sandbox account | Separate sandbox |
| Where the seller can be | 44 countries | A shorter list, after review | All but a blocklist | Payouts in 100+ countries |

## Fees on two example prices

Computed from the list prices above, in USD. Stripe figures are for a **US** account; other countries have other rates.

| Fee per charge | $10 monthly | $100 yearly |
|---|---|---|
| Stripe plain, before tax tooling | $0.66 | $3.90 |
| Stripe plain + Tax Basic (0.5%, where registered) | $0.71 | $4.40 |
| Stripe Managed Payments | $1.01 | $7.40 |
| Paddle | $1.00 | $5.50 |
| Polar Starter (free plan) | $1.00 | $5.50 |
| Polar Pro ($20/month, not included here) | $0.78 | $4.20 |

A card from outside the seller's country costs 1.5% more on Stripe ([rates](https://stripe.com/pricing/local-payment-methods), plus 1% if currency is converted) and on Polar (card issued outside the US). Paddle's pricing page lists no such surcharge. Polar Pro beats Starter above about 91 monthly $10 sales.

## Stripe without a merchant of record

- **Fees:** 2.9% + 30¢ per domestic card, Billing 0.7% of subscription volume ([pricing](https://stripe.com/pricing)). Refunds do not return the processing fee.
- **Tax:** Stripe Tax calculates and collects, at 0.5% per transaction (Basic) or from $90/month (Complete). You register in each place and are responsible for filing and paying; Stripe and partners offer filing services ([how Tax works](https://docs.stripe.com/tax/how-tax-works)).
- **What that means abroad:** registration duties follow the buyer.
  - A seller established in only one EU state gets a EUR 10,000 threshold for cross-border digital sales ([Commission](https://vat-one-stop-shop.ec.europa.eu/one-stop-shop_en)).
  - A seller outside the EU can register once through the non-Union One Stop Shop; its page states no threshold ([Commission](https://vat-one-stop-shop.ec.europa.eu/one-stop-shop/register-oss_en)).
  - A seller outside the UK must register for UK VAT when its digital sales are liable to it; the page states no threshold ([GOV.UK](https://www.gov.uk/guidance/the-vat-rules-if-you-supply-digital-services-to-private-consumers)).
- **Checkout:** hosted page, or a no-code [Payment Link](https://docs.stripe.com/payment-links).
- **Cancellation:** a no-code [portal login link](https://docs.stripe.com/customer-management/activate-no-code-customer-portal); the customer gets a sign-in link by email.
- **Countries:** accounts in 44 countries, plus previews in India and Indonesia ([list](https://stripe.com/global)).

## Stripe Managed Payments

Stripe's own MoR, switched on for Checkout or Payment Links.

- **Fee:** 3.5% of the full amount including tax, **on top of** processing, Billing and any international fee ([fee breakdown](https://support.stripe.com/questions/managed-payments-pricing)).
- **Covers:** tax in 80+ countries, fraud, disputes and transaction support ([overview](https://docs.stripe.com/payments/managed-payments)). Outside those countries, tax stays with you.
- **Seller countries** ([eligibility](https://docs.stripe.com/payments/managed-payments/eligibility)): US, Canada, the EU, Switzerland, UK, Liechtenstein, Norway, Australia, Hong Kong, Japan, Singapore. Access follows an eligibility review.
- **Product:** online courses, games and software are eligible digital products. It must be fully automated (no live coaching).
- **Legal form:** Stripe's [terms](https://stripe.com/legal/managed-payments) generally require a business, which includes a sole proprietor.
- **Trade-offs** ([how it works](https://docs.stripe.com/payments/managed-payments/how-it-works)):
  - Buyers see "Link" as the seller, and `LINK.COM*` on their statement.
  - No custom checkout domain.
  - Stripe may refund within 60 days, and may refund if you do not answer its question within 48 hours.
  - Subscriptions can only start through Checkout or Payment Links.
- **Cancellation:** buyers use the Link website; you can also offer the Stripe portal.

## Paddle

- **Fee:** 5% + 50¢, no monthly fee. Products under $10 need a custom quote ([pricing](https://www.paddle.com/pricing)).
- **Other costs** ([seller terms](https://www.paddle.com/legal/terms)): a margin of 2% to 3% when a sale is converted into your payout currency (USD, EUR, GBP, CAD or AUD); chargeback fee up to 20 USD/EUR/GBP on top of the amount; $15 per international bank transfer where no local route exists.
- **Payouts:** monthly, by the 15th, once the balance passes 100 USD/EUR/GBP. Six months without sales can bring a dormancy charge.
- **Checkout:** [Paddle.js overlay](https://developer.paddle.com/build/checkout/build-overlay-checkout) runs from a static site with a publishable token.
- **Cancellation:** hosted [customer portal](https://developer.paddle.com/concepts/customer-portal), sign-in by emailed link.
- **Test mode:** separate [sandbox](https://developer.paddle.com/sdks/sandbox) account with test cards; no domain approval needed there.
- **Before going live:** the site needs pricing, terms, refund and privacy pages ([domain approval](https://www.paddle.com/help/start/account-verification/what-is-domain-verification)).
- **Restrictions:** sellers in a [blocklist of countries](https://www.paddle.com/help/start/intro-to-paddle/which-countries-are-supported-by-paddle) are refused. Courses must be ones you made or may resell; games are fine, gambling is not ([prohibited list](https://www.paddle.com/help/start/intro-to-paddle/what-am-i-not-allowed-to-sell-on-paddle)). Individuals and sole traders skip [business verification](https://www.paddle.com/help/start/account-verification/what-is-business-verification).

## Polar

- **Fee** ([fees](https://polar.sh/docs/merchant-of-record/fees)): Starter 5% + 50¢; Pro $20/month and 3.8% + 40¢. Also +1.5% for non-US cards, $15 per dispute, payout fees passed on. Fees are charged on the total including tax and are not returned on refunds.
- **Tax:** Polar registers, files and pays sales tax and VAT; income tax stays yours ([MoR](https://polar.sh/docs/merchant-of-record/introduction)).
- **Checkout:** no-backend [checkout links](https://polar.sh/docs/features/checkout/links) that accept a `reference_id` and copy it to the subscription.
- **Cancellation:** hosted [portal](https://polar.sh/docs/features/customer-portal), sign-in by email.
- **Test mode:** separate [sandbox](https://polar.sh/docs/integrate/sandbox).
- **Restrictions** ([acceptable use](https://polar.sh/docs/merchant-of-record/acceptable-use)): subscription courses and games are allowed; eBooks and **pre-orders or paid waitlists** get closer review and may be declined. This matters for a paid demand test.
- **Countries:** [payouts in 100+](https://polar.sh/docs/merchant-of-record/supported-countries); buyers in US-sanctioned countries are blocked.

## Lemon Squeezy

Closing (see above). Its [migration guide](https://docs.lemonsqueezy.com/migration) points sellers to Stripe Managed Payments.

## What the backend must do

The app is static with no accounts, so whichever provider is chosen:

1. **Sign-in**, so a payment belongs to a Learner.
2. **A webhook endpoint** (one serverless function is enough) that verifies the signature and records subscription status. Events: [Stripe](https://docs.stripe.com/billing/subscriptions/webhooks) `invoice.paid`, `customer.subscription.updated` and `.deleted`; [Paddle](https://developer.paddle.com/webhooks/overview) `subscription.created` and `.updated`; [Polar](https://polar.sh/docs/integrate/webhooks/events) `customer.state_changed`.
3. **A small store** of Learner to status, which the app reads.

Cancelling need not end access at once: Polar, for example, sends `subscription.canceled` first and `subscription.revoked` when the paid period ends.

A paywall only in the browser can be bypassed, and the repository is public, so any lesson shipped in the app bundle is readable for free. Which content to protect on a server is a separate decision.

## Not verified

- Stripe's dispute fee amount, and international rates outside the US.
- Whether Paddle returns its fee on an ordinary refund, and who bears its currency margin (the terms do not say).
- Whether Polar accepts an unregistered individual (its pages require the owner's identity check but do not say).
- Which buyer countries Paddle blocks (no list published on the page read).
- Whether Stripe would accept this particular app: Managed Payments access is decided per account.
