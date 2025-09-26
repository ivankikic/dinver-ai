# Stripe Webhook Setup

## Environment Variables Required

Dodajte ove varijable u vaš `.env.local` file:

```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_... # Vaš Stripe secret key
STRIPE_WEBHOOK_SECRET=whsec_... # Webhook secret iz Stripe dashboarda

# Existing Payment Links
NEXT_PUBLIC_STRIPE_LINK_100=https://buy.stripe.com/dRm3cofEng3h2xDdA5d7q00
NEXT_PUBLIC_STRIPE_LINK_350=https://buy.stripe.com/28EdR2fEncR5egldA5d7q01
NEXT_PUBLIC_STRIPE_LINK_1000=https://buy.stripe.com/8x28wIeAj3gvb491Rnd7q02
```

## Stripe Dashboard Setup

### 1. Kreirajte Webhook Endpoint

1. Idite na [Stripe Dashboard](https://dashboard.stripe.com/webhooks)
2. Kliknite "Add endpoint"
3. Endpoint URL: `https://your-domain.com/api/stripe/webhook`
4. Odaberite event: `checkout.session.completed`
5. Kliknite "Add endpoint"

### 2. Konfigurirajte Payment Links

Za svaki payment link, dodajte metadata:

1. Idite na [Products](https://dashboard.stripe.com/products)
2. Odaberite svaki product (100, 350, 1000 credits)
3. U "Additional options" dodajte metadata:
   - Key: `credits`
   - Value: `100` (ili `350`, `1000`)

### 3. Postavite Success/Cancel URLs

Za svaki payment link:

- Success URL: `https://your-domain.com/success`
- Cancel URL: `https://your-domain.com/cancel`

## Testiranje

1. **Test Mode**: Koristite `FREE100` promo kod za 0€ testiranje
2. **Webhook Testing**: Koristite Stripe CLI za local testing:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```

## Kako funkcionira

1. Korisnik klikne "Nastavi" u modalu
2. Otvara se Stripe checkout s payment linkom
3. Korisnik završi kupnju (s FREE100 kodom = 0€)
4. Stripe šalje webhook na `/api/stripe/webhook`
5. Webhook čita product metadata (credits)
6. Pronalazi korisnika po email adresi
7. Dodaje kredite u Supabase bazu
8. Korisnik vidi nove kredite u aplikaciji

## Troubleshooting

- Provjerite da su svi environment varijable postavljene
- Provjerite da je webhook endpoint dostupan
- Provjerite da su product metadata postavljena
- Provjerite Stripe webhook logs za greške
