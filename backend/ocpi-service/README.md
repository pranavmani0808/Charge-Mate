# ChargeMate OCPI 2.2.1 Integration Service

Java 21 + Spring Boot OCPI 2.2.1 **eMSP** integration service for ChargeMate, connecting to external Charging Point Operators (CPOs), normalizing station/EVSE/connector/tariff/session/CDR data into Supabase PostgreSQL, and serving ChargeMate's internal REST APIs.

---

## 1. Existing Architecture vs. Integrated Architecture

### Existing ChargeMate Stack (Observed in Repo)
- **Frontend**: TanStack Start + TanStack Router (`src/routes/`) + React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Leaflet (OpenStreetMap).
- **SSR / Edge Server**: `src/server.ts` (Nitro/h3 wrapper with CSP, rate limiting, security headers).
- **Existing DB & Client**: Supabase JS client (`src/lib/supabase.ts`), `supabase_stations_migration.sql`, `supabase_zeon_stations_migration.sql`.
- **Auth**: HMAC-signed session cookies (`src/routes/api/auth/index.ts`, `src/lib/session.ts`) for the admin tool (`Admin/`).

### Integrated Architecture
```
[ChargeMate Frontend (TanStack Start + React 19)]
        │   (never holds CPO tokens; calls internal REST APIs only)
        ▼
[Java 21 + Spring Boot OCPI Service (:8090)]
  ├── Internal APIs: /api/stations/** , /api/providers/**
  ├── OCPI eMSP Receiver (push): /ocpi/emsp/versions , /ocpi/emsp/2.2.1/locations/**
  ├── ProviderRegistry -> Ocpi221ProviderAdapter (extensible to CUSTOM_REST)
  ├── Security: OcpiAuthenticationFilter + AES-256-GCM CredentialCryptoService
  └── AvailabilitySyncService (Scheduled full + incremental last_updated sync)
        │                        │
        ▼                        ▼
[Supabase PostgreSQL]    [External OCPI 2.2.1 CPO APIs / Dev Mock CPO]
```

---

## 2. Features Implemented vs. Awaiting Operator Access

### Implemented & Verified
- **Supabase PostgreSQL Migration** (`supabase/migrations/20261201000001_ocpi_schema.sql`): `charging_providers`, `provider_credentials` (isolated via RLS, zero public access), `charging_stations` (with optional PostGIS `geography(Point, 4326)`), `charging_evse`, `charging_connectors`, `connector_status_history` (ML foundation), `station_tariffs`, `charging_sessions`, `charging_cdrs`, and `provider_sync_logs`.
- **OCPI Phase A**: `OcpiVersionService` (2.2.1 discovery & endpoint validation), `OcpiCredentialService` (TOKEN_A → TOKEN_B/TOKEN_C exchange with AES-256-GCM encryption), `OcpiLocationService` + `OcpiEvseService` + `OcpiConnectorService` (pagination via `Link` header + incremental `date_from` sync).
- **OCPI Phase B**: `OcpiTariffService`, `OcpiSessionService`, `OcpiCdrService`, and inbound CPO push receiver (`OcpiEmspPushController`).
- **Availability & Freshness Rules**: EVSE-slot counting (`AVAILABLE`, `CHARGING`, `RESERVED`, `BLOCKED`, `OUTOFORDER`, `INOPERATIVE`, `UNKNOWN`), preserving `ocpi_raw_status`, freshness (`FRESH`, `DELAYED`, `STALE`, `UNKNOWN`), and `"Availability unknown"` fallback when unverified.
- **Resilience & Security**: Exponential backoff retry, HTTP 429 `Retry-After` handling, admin API key guard (`X-Admin-Key`), OCPI `Token` filter, and structured `provider_sync_logs`.
- **Mock CPO Server** (`MockCpoController` under `dev`/`test`/`mock-cpo` profiles): all mock locations tagged `SIMULATED`.
- **Frontend UI Integration**: Updated `StationCard`, `StationFilters` (available, power, connector, network, price), `OpenStreetMap` popup, `stations.tsx`, and `station.$id.tsx` (EVSE bay breakdown, tariff display, and separated `NOT_DEPLOYED` ML prediction placeholder).

### Awaiting Real Operator Access (Not Fabricated)
- Live production connections to real Indian CPOs (Tata Power EZ, Zeon, Statiq, ChargeZone, Jio-bp, Relux) require signed bilateral OCPI 2.2.1 roaming/eMSP credentials (`base_url` + bootstrap `TOKEN_A`) issued by each operator.
- ML Predictive Availability inference service (Python + FastAPI): data pipeline tables (`connector_status_history`, `charging_sessions`, `charging_cdrs`) and frontend/backend `mlPrediction` contracts are prepared with `modelStatus: "NOT_DEPLOYED"`.

---

## 3. Running Locally (Dev Mode with Mock CPO Sandbox)

```bash
# 1. Start the Java 21 + Spring Boot OCPI service (with dev Mock CPO profile)
cd backend/ocpi-service
SPRING_PROFILES_ACTIVE=dev,mock-cpo mvn spring-boot:run

# 2. Run ChargeMate frontend pointing to local OCPI service
cd ../..
VITE_OCPI_API_URL=http://localhost:8090 npm run dev
```

To connect against Supabase PostgreSQL instead of in-memory H2, export the variables shown in `.env.example` (`SUPABASE_DB_URL`, `SUPABASE_DB_USER`, `SUPABASE_DB_PASSWORD`, `OCPI_CREDENTIAL_ENCRYPTION_KEY`, `CHARGEMATE_ADMIN_API_KEY`) and apply `supabase/migrations/20261201000001_ocpi_schema.sql`.

---

## 4. Registering a Real OCPI 2.2.1 Sandbox / Operator

```bash
# 1. Register operator metadata
curl -X POST http://localhost:8090/api/providers \
  -H "Content-Type: application/json" \
  -H "X-Admin-Key: $CHARGEMATE_ADMIN_API_KEY" \
  -d '{
    "providerName": "Operator Sandbox",
    "adapterType": "OCPI_2_2_1",
    "countryCode": "IN",
    "partyId": "OPR",
    "baseUrl": "https://sandbox-cpo.operator.example/ocpi",
    "syncIntervalSeconds": 300
  }'

# 2. Exchange TOKEN_A via OCPI /versions + /credentials (stored encrypted)
curl -X POST http://localhost:8090/api/providers/<PROVIDER_UUID>/credentials \
  -H "Content-Type: application/json" \
  -H "X-Admin-Key: $CHARGEMATE_ADMIN_API_KEY" \
  -d '{"tokenA": "<YOUR_ISSUED_TOKEN_A>"}'

# 3. Trigger full synchronization
curl -X POST "http://localhost:8090/api/providers/<PROVIDER_UUID>/sync?full=true" \
  -H "X-Admin-Key: $CHARGEMATE_ADMIN_API_KEY"
```

---

## 5. Running All Tests

```bash
# Java unit & Mock CPO integration tests
cd backend/ocpi-service && mvn test

# Frontend Vitest unit & component tests
npm test

# End-to-end Playwright tests
npx playwright test
```
