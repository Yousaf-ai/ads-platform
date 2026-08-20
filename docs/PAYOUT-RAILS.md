# Payout rails — covering countries Stripe Connect doesn't

Stripe Connect supports ~40+ countries. For publishers elsewhere, payouts route through Wise (TransferWise Business) or Payoneer, selected per country in `supported_countries.non_stripe_rail`.

## How a payout is dispatched
1. Admin approves a payout in the moderation queue.
2. The dispatcher (`lib/payouts/rails.ts`) reads the publisher's country support row.
3. If `stripe_supported` → Stripe Connect transfer (existing path).
4. Else `non_stripe_rail` → Wise or Payoneer adapter.

## Onboarding a new rail
### Wise (TransferWise Business)
- [ ] Create a Wise Business account; apply for payouts API access.
- [ ] Set `WISE_API_KEY` + `WISE_PROFILE_ID` env vars.
- [ ] Implement the quote → recipient → transfer flow in `createWiseRail()`.
- [ ] Publishers add a Wise recipient id (stored against their org).

### Payoneer
- [ ] Apply for a Payoneer Payouts program; get `PAYONEER_PROGRAM_ID`.
- [ ] Set `PAYONEER_API_KEY` + `PAYONEER_PROGRAM_ID`.
- [ ] Implement `createPayoneerRail()` send.
- [ ] Publishers link a Payoneer account (stored against their org).

## KYC
Stripe handles KYC for Stripe-rail publishers. For Wise/Payoneer, KYC is run by that rail when the recipient is onboarded; we additionally store a manual review flag for high-volume publishers.

## Enabling a country
```sql
update supported_countries
  set enabled = true, stripe_supported = false, non_stripe_rail = 'wise'
  where code = 'IN'; -- example: India
```
