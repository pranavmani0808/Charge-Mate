# Connecting a charging network

How to take a real operator from a signed agreement to live availability and prices on Chargemate.
No operator is connected yet. Everything here has been tested only against stand-in operators in the test suite.

## What the operator has to give you

- A signed roaming or data agreement that lets Chargemate show their stations, availability and prices
- Their OCPI 2.2.1 **versions URL** (https)
- Their two-letter country code and three-letter party ID
- A one-time registration token, if you start the connection (OCPI calls it `TOKEN_A`)

They need the Locations module. The Tariffs module is needed for prices. Without it, stations show "Tariff unavailable".

## What you need first

1. A server for this service with a public https address.
2. A PostgreSQL database with these migrations applied, in this order:
   `20261201000001_ocpi_schema.sql`, then `20261224000002_ocpi_live_partners.sql`.
3. The settings in `.env.example`, with `SPRING_PROFILES_ACTIVE=prod`. The service refuses to start if the
   encryption key, admin key, public https address or database is missing. Keep the encryption key safe: stored
   partner tokens cannot be read without it.
4. A party ID for Chargemate. `CHM` is a placeholder. Confirm the real one with your partners before you connect.
5. The website built with `VITE_OCPI_API_URL` set to this service, and the site's address in
   `CHARGEMATE_ALLOWED_ORIGINS`.

## Steps

Every call needs the admin key. Set these once:

```bash
API=https://api.your-domain.example
KEY="X-Admin-Key: $CHARGEMATE_ADMIN_API_KEY"
JSON="Content-Type: application/json"
```

### 1. Add the operator

```bash
curl -X POST $API/api/providers -H "$KEY" -H "$JSON" -d '{
  "providerName": "Operator name as drivers know it",
  "adapterType": "OCPI_2_2_1",
  "countryCode": "IN",
  "partyId": "XXX",
  "versionsUrl": "https://operator.example/ocpi/versions"
}'
```

Keep the `id` from the answer. The operator is hidden from drivers until step 5. Use the brand name drivers see on
the charger: the site uses it, with the location, to swap an open-map listing for the operator's live one.

### 2. Connect

If the operator gave you a token:

```bash
curl -X POST $API/api/providers/$ID/credentials -H "$KEY" -H "$JSON" -d '{"tokenA": "..."}'
```

If the operator wants to start from their side, create a token and send it to them with your versions URL. The answer
contains both. The token is shown once and works only for registration.

```bash
curl -X POST $API/api/providers/$ID/registration-token -H "$KEY"
```

### 3. Load their stations

```bash
curl -X POST "$API/api/providers/$ID/sync?full=true" -H "$KEY"
```

### 4. Check the data

```bash
curl $API/api/providers/$ID/readiness -H "$KEY"
```

This lists what blocks going live and what is worth asking the operator about. For each sync attempt and its errors,
call `GET /api/providers/$ID/sync-status`. Compare a few stations and prices with the operator's own app.

### 5. Go live

```bash
curl -X POST $API/api/providers/$ID/activate -H "$KEY"
```

## After it is live

- Changes are pulled every four minutes by default (`syncIntervalSeconds` when you add the operator) and accepted at
  once if the operator pushes them. All stations are re-read daily, which is how removed ones are noticed.
- Availability that the operator has not confirmed for 30 minutes stops being shown as live.
- Prices are shown with tax when the operator states the tax rate, and as "From" when they vary.
- To take an operator off the site and cancel both sides' tokens:
  `curl -X POST $API/api/providers/$ID/disable -H "$KEY"`

## Not included

Starting a charge, driver tokens, sessions, billing and payments. This connection only reads stations, availability
and prices.
