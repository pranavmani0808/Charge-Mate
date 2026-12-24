# Tamil Tide Charge Trails

Create a polished visual-only first preview for a real product called ChargeMate, a multi-brand EV charging discovery and route-planning website focused on Tamil Nadu, India. This phase is strictly for design and interactive frontend preview; do not set up a database, authentication, payments, real APIs, or claim live station availability.

Design direction: bespoke, credible mobility-tech product made by a thoughtful human product designer—not generic AI-generated SaaS. Use a warm off-white / pale stone canvas, deep graphite typography, restrained electric-lime accent, carefully chosen muted greens, fine borders, purposeful whitespace, strong typography, crisp alignment, subtle hover states, no excessive rounded cards, no gratuitous gradients, no glassmorphism, no giant empty hero, no excessive shadows, no emoji UI. Responsive desktop and mobile. The interface should feel like a practical premium navigation product.

Build a complete clickable prototype with these views/flows:
1) Landing/search page with ChargeMate wordmark, compact navigation (Explore, Route Planner, Share a Charger), concise headline focused on finding the right charger along your journey, and a prominent origin/destination search form prefilled Chennai and Madurai. Include swap locations and a clear “Find chargers along route” CTA. Provide an optional “Use my location” control but don't force location permission.
2) Route results view reached by submitting the form: a realistic, attractive map-like route visualization for Chennai → Madurai (can use a stylized illustrated map if no map API; clearly label it as a demo map), route line and several station markers, with an adjacent station results panel. Use believable demo entries along the corridor such as Chengalpattu, Villupuram, Tiruchirappalli, and Madurai, but label all stations and availability as sample/demo data, not verified real-world availability. Include distance/ETA summary as illustrative demo values, never represent as live verified facts.
3) Filters for connector type, charger power (60 kW, 120 kW, 180 kW+), brand, open now (demo), and availability (demo). Include station list items with brand, connector/power, indicative price placeholder, route detour placeholder, and freshness indicator saying “Demo data”.
4) A detail drawer/modal for a selected station with connector information, amenities, and a “View route” action.
5) A “Share a home charger” preview page/card explaining that owners may list a home charger only with consent, time slots, connector/power details, pricing, and booking later; make it visibly “Coming later” and not imply it is already functional.
6) A useful empty/error state and clear buttons/navigation between landing and results; make the key interactions work using local demo data.

Implementation constraints for this preview: frontend only, local sample data, no API keys or backend. Make the map visual polished and legible even without a map provider. Avoid fake live status: use “Sample availability” / “Demo data” labels. Ensure search, filters, sorting, station selection, swap origin/destination, and back-to-search interactions work. Name the project ChargeMate. Focus on design quality and realistic information hierarchy before production implementation.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f5198454-a0da-4c42-ac5a-18d1b2e3e56e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Trip planner road data

`public/roads/` holds India's main highways and a list of towns, so trips are routed in the browser
without a routing service. It comes from OpenStreetMap through Overture Maps (ODbL 1.0, keep the
credit under the map). Rebuild it with `python3 scripts/build-road-network.py`.

## Rider check-ins

Check-ins and problem reports are saved on the rider's device. To share them between riders, apply
`supabase/migrations/20261224100000_rider_checkins.sql` to the Supabase project the app uses.
