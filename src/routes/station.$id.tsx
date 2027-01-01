import { useState, useEffect } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useStationStatus, useOcpiDirectory } from "@/lib/StationStatusProvider";
import { AvailabilityStatus } from "@/lib/types";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import {
  ArrowLeft,
  Navigation,
  MapPin,
  Zap,
  Clock,
  Shield,
  ArrowRight,
  UtensilsCrossed,
  Warehouse,
  Bath,
  Wifi,
  Coffee,
  Film,
  Fuel,
  ShoppingCart,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RouteMap } from "@/components/RouteMap";
import { OpenStreetMap } from "@/components/OpenStreetMap";
import { ALL_DIRECTORY_STATIONS, LOCATION_CHECKS, powerLabel, unknownAmenities } from "@/lib/demo-data";
import { type Amenity, type AmenityCategory } from "@/lib/types";
import { brandLabel, directionsUrl, pageMeta } from "@/lib/discovery";
import { getCpoAppForBrand } from "@/lib/cpo-deeplinks";
import { AskStation } from "@/components/AskStation";
import { logInterest } from "@/lib/station-live";
import { StationReviewsSection } from "@/components/StationReviewsSection";
import { ExternalLink, Smartphone } from "lucide-react";
import {
  fetchOcpiStationDetail,
  formatOcpiTariffLabel,
  ocpiSummaryToDirectoryStation,
  type OcpiStationDetailDto,
} from "@/lib/ocpi-api";

const AMENITY_ICONS: Record<AmenityCategory, typeof Sparkles> = {
  food: UtensilsCrossed,
  parking: Warehouse,
  restroom: Bath,
  wifi: Wifi,
  cafe: Coffee,
  multiplex: Film,
  fuel: Fuel,
  shopping: ShoppingCart,
  other: Sparkles,
};

const AMENITY_COLORS: Record<AmenityCategory, string> = {
  food: "text-orange-500 bg-orange-50 border-orange-200",
  parking: "text-blue-500 bg-blue-50 border-blue-200",
  restroom: "text-purple-500 bg-purple-50 border-purple-200",
  wifi: "text-cyan-500 bg-cyan-50 border-cyan-200",
  cafe: "text-amber-600 bg-amber-50 border-amber-200",
  multiplex: "text-rose-500 bg-rose-50 border-rose-200",
  fuel: "text-red-500 bg-red-50 border-red-200",
  shopping: "text-indigo-500 bg-indigo-50 border-indigo-200",
  other: "text-gray-500 bg-gray-50 border-gray-200",
};

export const Route = createFileRoute("/station/$id")({
  head: ({ params }) =>
    pageMeta(
      ALL_DIRECTORY_STATIONS.find((s) => s.id === params.id)?.name ??
        (params.id.startsWith("cm-") ? "Charging station" : "Station not found"),
      "Station details, connectors and power from open map listings, with live availability where the network shares it.",
    ),
  component: StationDetail,
});

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function StationDetail() {
  const { id } = Route.useParams();
  const router = useRouter();
  const statusMap = useStationStatus();
  const { catalog, ocpiSummaries, ownerStationsReady } = useOcpiDirectory();
  const summary = ocpiSummaries[id];
  const [ocpiDetail, setOcpiDetail] = useState<OcpiStationDetailDto | null>(null);

  useEffect(() => {
    // Listing ids mean nothing to the OCPI service; it is asked again whenever a poll brings news
    const ocpiId = summary?.id ?? (UUID.test(id) ? id : null);
    if (!ocpiId) {
      setOcpiDetail(null);
      return;
    }
    let active = true;
    fetchOcpiStationDetail(ocpiId).then((detail) => {
      if (active && detail) setOcpiDetail(detail);
    });
    return () => {
      active = false;
    };
  }, [id, summary]);

  const s =
    catalog.find((st) => st.id === id) ??
    (ocpiDetail ? ocpiSummaryToDirectoryStation(ocpiDetail.station) : undefined);

  if (!s && id.startsWith("cm-") && !ownerStationsReady)
    return (
      <main className="mx-auto max-w-7xl px-5 py-16">
        <p role="status">Loading station…</p>
      </main>
    );
  if (!s)
    return (
      <main className="mx-auto max-w-7xl px-5 py-16">
        <h1 className="text-2xl font-semibold">Station not found</h1>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/stations" >
            Back to stations
          </Link>
        </Button>
      </main>
    );
  const statusInfo = statusMap[s.id];
  const tariff = ocpiDetail?.station.primaryTariff;
  const isPartner = Boolean(ocpiDetail ?? summary);
  const sourceName = isPartner ? s.brand : s.photos ? "station staff" : s.osmUrl ? "OpenStreetMap" : s.beeRecord ? "BEE (government)" : "Open Charge Map";

  const showFree = s.connectors.some((c) => c.available !== undefined);

  // Group amenities by category
  const amenitiesByCategory = s.amenities.reduce<Record<string, Amenity[]>>((acc, amenity) => {
    const cat = amenity.category;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(amenity);
    return acc;
  }, {});

  const categoryOrder: AmenityCategory[] = ["food", "cafe", "multiplex", "shopping", "fuel", "parking", "restroom", "wifi", "other"];

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-7 md:px-8">
      <Link
        to="/stations"
        onClick={(e) => {
          // Back to the list or trip the rider came from, with its filters
          if (e.metaKey || e.ctrlKey || e.shiftKey || !router.history.canGoBack()) return;
          e.preventDefault();
          router.history.back();
        }}
        className="-my-2 inline-flex items-center gap-2 py-2 text-xs text-muted-foreground hover:text-moss"
      >
        <ArrowLeft className="size-3.5" />
        Back
      </Link>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-5 border-b border-border pb-7">
        <div>
          <p className="text-sm font-medium text-moss">{brandLabel(s.brand)}</p>
          <h1 className="mt-2 text-3xl font-semibold">{s.name}</h1>
          <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="size-4 shrink-0 text-moss" />
            {s.address ? s.address : [s.town, s.state].filter(Boolean).join(", ")}
          </p>
          {s.lat && s.lng && (
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              GPS: {s.lat.toFixed(5)}° N, {s.lng.toFixed(5)}° E
            </p>
          )}
          {s.location && (
            <div className="mt-3 text-sm text-muted-foreground" data-testid="pin-location">
              {(s.location.place || s.location.road) && (
                <p>
                  On the map:{" "}
                  {[s.location.road, s.location.place && `near ${s.location.place}`].filter(Boolean).join(", ")}
                </p>
              )}
              <p className="mt-1 text-xs">
                <span className="font-medium text-foreground">{LOCATION_CHECKS[s.location.check]}.</span>{" "}
                {s.location.why}.
                {s.nameFrom && ` Station name from ${s.nameFrom}.`}
              </p>
            </div>
          )}
        </div>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto sm:flex-col sm:items-end">
          {s.lat && s.lng && (
            <Button asChild variant="lime" className="h-11 w-full sm:w-auto">
              <a
                href={directionsUrl(s)}
                onClick={() => void logInterest(s.id, "directions")}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="directions"
              >
                <Navigation /> Directions
              </a>
            </Button>
          )}
          {ocpiDetail?.station.availability.simulated || statusInfo?.simulated ? (
            <span className="label-mono rounded-sm border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-amber-700 dark:text-amber-300">
              SIMULATED · SANDBOX OCPI
            </span>
          ) : ocpiDetail?.station.availability.availabilityVerified || statusInfo?.availabilityVerified ? (
            <span className="label-mono rounded-sm border border-moss/40 bg-moss/10 px-3 py-1.5 text-moss">
              VERIFIED OCPI 2.2.1 · {ocpiDetail?.station.availability.freshness ?? statusInfo?.freshness ?? "FRESH"}
            </span>
          ) : (
            <span className="label-mono rounded-sm border border-border px-3 py-1.5 text-muted-foreground">
              {sourceName} listing
            </span>
          )}
        </div>
      </div>
      {s.photos && s.photos.length > 0 && (
        <ul aria-label="Photos from the station" className="mt-6 grid gap-3 sm:grid-cols-3">
          {s.photos.map((src, i) => (
            <li key={src}>
              <img
                src={src}
                alt={`${s.name}, photo ${i + 1}`}
                loading="lazy"
                className="aspect-[4/3] w-full rounded-lg border border-border object-cover"
              />
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-8 py-7 lg:grid-cols-[1.1fr_1fr] lg:grid-rows-[auto_1fr]">
        {/* On a phone, asking comes before the long details */}
        <div className="min-w-0 empty:hidden lg:col-start-2 lg:row-start-1">
          <AskStation station={s} />
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <dl className="grid grid-cols-2 gap-y-5 border-b border-border pb-6 sm:grid-cols-4">
            {[
              [Zap, "Max power", powerLabel(s)],
              [Shield, "Access", s.access ?? "Public listing"],
              [Clock, "Hours", s.hours],
              [MapPin, "State", s.state || "Not listed"],
            ].map(([Icon, label, val]) => {
              const I = Icon as typeof Zap;
              return (
                <div key={String(label)}>
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <I className="size-3.5" />
                    {String(label)}
                  </dt>
                  <dd className="mt-2 text-sm font-semibold">{String(val)}</dd>
                </div>
              );
            })}
          </dl>

          <section className="py-6">
            <h2 className="text-lg font-semibold">Connectors & power</h2>
            <table className="mt-4 w-full text-left text-sm">
              <thead className="border-y border-border bg-muted text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-3 font-medium">Connector</th>
                  <th className="px-3 py-3 font-medium">Power</th>
                  <th className="px-3 py-3 font-medium">Ports</th>
                  {showFree && <th className="px-3 py-3 font-medium">Available</th>}
                </tr>
              </thead>
              <tbody>
                {s.connectors.map((c) => (
                  <tr key={`${c.type}-${c.kw}`} className="border-b border-border">
                    <td className="px-3 py-4 font-medium">{c.type}</td>
                    <td className="px-3 py-4 font-mono">{c.kw ? `${c.kw} kW` : "Unknown"}</td>
                    <td className="px-3 py-4 font-mono">{c.count ?? "Unknown"}</td>
                    {showFree && <td className="px-3 py-4">
                      <div className="flex items-center gap-1.5">
                        {c.available !== undefined ? (
                          <>
                            {c.available > 0 ? (
                              <CheckCircle2 className="size-3.5 text-green-500" />
                            ) : (
                              <AlertCircle className="size-3.5 text-red-500" />
                            )}
                            <span className="font-mono">
                              {c.available}/{c.count}
                            </span>
                          </>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </div>
                    </td>}
                  </tr>
                ))}
                {!s.connectors.length && (
                  <tr className="border-b border-border">
                    <td colSpan={4} className="px-3 py-4 text-muted-foreground">
                      Connector and power unknown
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted-foreground">
              {isPartner
                ? `Reported by ${sourceName}. A bay with two connector types is counted under both.`
                : `Connector types and power from ${sourceName}. Live status not reported.`}
            </p>
          </section>

          <section className="border-t border-border py-6">
            <h2 className="text-lg font-semibold">Amenities</h2>
            <div className="mt-4 space-y-4">
              {categoryOrder
                .filter((cat) => amenitiesByCategory[cat]?.length)
                .map((cat) => {
                  const Icon = AMENITY_ICONS[cat];
                  const amenities = amenitiesByCategory[cat];
                  return (
                    <div key={cat}>
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className={`size-4 ${AMENITY_COLORS[cat].split(" ")[0]}`} />
                        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          {cat}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {amenities.map((a) => (
                          <span
                            key={a.name}
                            className={`rounded-sm border px-2.5 py-1 text-xs font-medium ${AMENITY_COLORS[cat]}`}
                          >
                            {a.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              {unknownAmenities(s).length > 0 && (
                <p className="text-sm text-muted-foreground">
                  Not known: {unknownAmenities(s).join(", ").toLowerCase()}.
                </p>
              )}
              {s.location && s.amenities.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Places mapped within 200 m of the charger, from Overture Maps and OpenStreetMap. They may
                  not belong to the station, and opening hours are not known.
                </p>
              )}
            </div>
          </section>

          <section className="border-t border-border py-6">
            <h2 className="text-lg font-semibold">Pricing &amp; availability</h2>
            <div className="mt-4 flex flex-wrap justify-between gap-4">
              <div>
                <p className="text-lg font-semibold">
                  {ocpiDetail?.station.primaryTariff
                    ? formatOcpiTariffLabel(ocpiDetail.station.primaryTariff)
                    : statusInfo?.tariff
                      ? formatOcpiTariffLabel(statusInfo.tariff)
                      : s.priceLabel}
                </p>
                {tariff ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Price from {sourceName}
                    {tariff?.flatFee ? ` · Session fee: ${tariff.currency} ${tariff.flatFee}` : ""}
                    {tariff?.parkingFeePerHour ? ` · Parking: ${tariff.currency} ${tariff.parkingFeePerHour} / hour` : ""}
                    {tariff?.timeRestrictionsSummary ? ` · Hours: ${tariff.timeRestrictionsSummary}` : ""}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {isPartner
                      ? `${sourceName} has not given a price for this station`
                      : s.photos
                        ? "Price given by the station when it was added"
                        : `Price from the ${sourceName} listing, not an operator quote`}
                  </p>
                )}
              </div>
              <div>
                {/* Authoritative Operator EVSE Status Badge */}
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block size-3 rounded-full ${
                      (statusInfo?.status ?? "unknown") === "available"
                        ? "bg-green-500"
                        : (statusInfo?.status ?? "unknown") === "occupied"
                          ? "bg-amber-500"
                          : (statusInfo?.status ?? "unknown") === "offline"
                            ? "bg-destructive"
                            : "bg-muted-foreground"
                    }`}
                    aria-label={`Station ${statusInfo?.status ?? "unknown"}`}
                  />
                  <span className="text-sm font-medium text-foreground">
                    {statusInfo?.availabilityVerified
                      ? `${statusInfo.availableEvses ?? 0}/${statusInfo.totalEvses ?? 0} EVSE available`
                      : "Availability unknown"}
                  </span>
                  {statusInfo?.freshness && (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {statusInfo.freshness}
                    </span>
                  )}
                  {statusInfo?.updated_at && (
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNowStrict(parseISO(statusInfo.updated_at))} ago
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Individual OCPI EVSE Equipment Bays (when reported by OCPI backend) */}
            {ocpiDetail && ocpiDetail.evses.length > 0 && (
              <div className="mt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Operator-Reported EVSE Bays ({ocpiDetail.evses.length})
                </h3>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                  {ocpiDetail.evses.map((evse) => (
                    <div
                      key={evse.id}
                      className="rounded-md border border-border bg-card/50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-foreground">
                          {evse.physicalReference || evse.ocpiEvseUid}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            evse.status === "AVAILABLE"
                              ? "bg-green-500/15 text-green-700 dark:text-green-400"
                              : evse.status === "CHARGING" || evse.status === "RESERVED"
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                                : "bg-destructive/15 text-destructive"
                          }`}
                        >
                          {evse.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Connectors: {evse.connectors.map((c) => `${c.connectorType} ${c.maxPowerKw ?? "?"} kW`).join(" / ")}
                      </p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">
                        OCPI raw: {evse.ocpiRawStatus} · Freshness: {evse.freshness}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CPO Direct App Handover & Start Charge */}
            {(() => {
              const cpo = getCpoAppForBrand(s.brand);
              if (!cpo) return null;
              return (
                <div className="mt-5 rounded-lg border border-moss/30 bg-moss/5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-moss text-white">
                        <Smartphone className="size-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-foreground">
                          Start and pay with {cpo.displayName}
                        </h4>
                        <p className="text-[11px] text-muted-foreground">
                          Charging starts in the operator’s own app.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {cpo.playStoreUrl && (
                        <Button asChild size="sm" variant="outline" className="gap-1">
                          <a href={cpo.playStoreUrl} target="_blank" rel="noopener noreferrer">
                            Android app <ExternalLink className="size-3" />
                          </a>
                        </Button>
                      )}
                      {cpo.iosAppStoreUrl && (
                        <Button asChild size="sm" variant="outline" className="gap-1">
                          <a href={cpo.iosAppStoreUrl} target="_blank" rel="noopener noreferrer">
                            iPhone app <ExternalLink className="size-3" />
                          </a>
                        </Button>
                      )}
                      {cpo.webUrl && (
                        <Button asChild size="sm" variant="lime" className="gap-1">
                          <a href={cpo.webUrl} target="_blank" rel="noopener noreferrer">
                            Website <ArrowRight className="size-3" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>

          {/* Community Driver Reviews & Check-Ins */}
          <StationReviewsSection stationId={s.id} stationName={s.name} />
        </div>

        <aside className="min-w-0 lg:col-start-2">
          <div className="h-[340px] md:h-[400px]">
            {s.lat && s.lng ? (
              <OpenStreetMap
                stations={[s]}
                selectedId={s.id}
                onSelect={() => {}}
              />
            ) : (
              <RouteMap
                stations={[s]}
                selectedId={s.id}
                onSelect={() => {}}
              />
            )}
          </div>
          <div className="border-b border-border py-5">
            <h2 className="font-semibold">Getting there</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {[s.town, s.state].filter(Boolean).join(" · ")}
            </p>
            {s.lat && s.lng && (
              <Button asChild className="mt-5 w-full" variant="lime">
                <a
                  href={directionsUrl(s)}
                  onClick={() => void logInterest(s.id, "directions")}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Navigation />
                  Open in Google Maps
                </a>
              </Button>
            )}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            {isPartner ? (
              `Station data from ${sourceName}.`
            ) : s.photos ? (
              "Sent in by the station's staff and approved by ChargeMate."
            ) : s.osmUrl ? (
              <>
                <a href={s.osmUrl} target="_blank" rel="noopener noreferrer" className="underline">
                  Listing data
                </a>{" "}
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">
                  © OpenStreetMap contributors
                </a>{" "}
                (ODbL 1.0).
              </>
            ) : s.beeRecord ? (
              `Listing data from the Bureau of Energy Efficiency (BEE) public charging station list, up to 26 Oct 2025, record ${s.beeRecord}. This is not an official BEE service.`
            ) : (
              "Listing data from Open Charge Map (CC BY 4.0)."
            )}{" "}
            Check location, access, pricing and
            charger status with the operator before travelling.
          </p>
        </aside>
      </div>
    </main>
  );
}
