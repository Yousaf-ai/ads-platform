# EU expansion — GDPR / DSA readiness

This documents the work to enable EU countries (already seeded in `supported_countries` with `enabled=false` in migration `0004`). Flip `enabled=true` per country only after the items below are complete for that country.

## GDPR / TCF v2
- [ ] Register as a vendor with the IAB TCF and obtain a vendor id → set `TCF_VENDOR_ID` env var.
- [ ] Integrate a CMP (Quantcast / Sourcepoint / Usercentrics) on the marketing site + dashboards, OR require publishers to surface their own CMP and forward the TC string to the SDK.
- [ ] SDK forwards the TC string in the ad request body; the ad server parses it via `lib/compliance/tcf.ts` and gates personalized ads + measurement on consent.
- [ ] Data export endpoint (`/api/account/export`) and data deletion endpoint (`/api/account/delete`) implemented and linked from the privacy policy.
- [ ] Data Processing Agreement (DPA) with Supabase, Stripe, Upstash, Vercel published.

## EU data residency
- [ ] Provision a second Supabase project in an EU region (e.g. Frankfurt).
- [ ] Route EU users' PII to the EU project via edge middleware geo routing (`Geo-IP` header on Vercel).
- [ ] Keep the event warehouse (impressions/clicks) in the EU region for EU users; replicate aggregates to the analytics store.

## EU Digital Services Act (DSA)
- [ ] Publish a transparency report (content moderation actions, takedowns, etc.) at least annually.
- [ ] Maintain the `dsa_ad_repository` table (migration `0004`) as the public ad library — every ad shown to EU users is logged and queryable.
- [ ] Provide a single point of contact + legal representative in the EU.
- [ ] Implement notice-and-action for illegal content/ad reports.

## Ad tax
- [ ] Enable Stripe Tax for advertiser charges in EU countries that levy a digital ad tax (UK DST, and country-specific EU ad taxes).
- [ ] Accounting review for self-billing of publisher payouts per country.

## Flip the switch
For each EU country, after the above:
```sql
update supported_countries set enabled = true where code = 'DE';
```
The ad server and signup gate will then accept traffic/payouts for that country.
