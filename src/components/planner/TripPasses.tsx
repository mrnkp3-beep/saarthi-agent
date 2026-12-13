import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import {
  bundleTotal,
  demoPassPayload,
  offerTotal,
  selectedOffers,
  type Offer,
} from "@/lib/planner/bookings";
import { bookingCopy } from "@/lib/planner/languages";
import { Checkout, rupees, setOfferStatus } from "./BookingPanel";
import { DemoQr } from "./DemoQr";
import { usePlanner } from "./PlannerProvider";

/** What My Trips opens: passes for what is paid first, then what is still left to book. */
export function TripPasses() {
  const planner = usePlanner();
  const { itinerary, checkoutIds, setCheckoutIds } = planner;
  const copy = bookingCopy(planner.language);
  const offers = itinerary.bookings ?? [];
  const nights = Math.max(1, itinerary.days.length - 1);
  const price = (offer: Offer) => rupees(offerTotal(offer, itinerary.travellers, nights));
  const passes = offers.filter((offer) => offer.status === "demo_confirmed");
  const open = selectedOffers(offers);
  const skipped = offers.filter((offer) => offer.status === "skipped");
  const total = bundleTotal(offers, itinerary.travellers, nights);
  return (
    <section aria-label="Your trip passes" className="space-y-6">
      <div>
        <p className="mb-2 inline-flex rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
          {open.length ? `Partly booked · ${open.length} left to book` : "Fully booked"}
        </p>
        <h1 className="font-display text-3xl font-semibold">{itinerary.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {itinerary.days.length} days · {itinerary.travellers} travellers
          {itinerary.startDate ? ` · ${itinerary.startDate}` : ""}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{copy.disclaimer}</p>
      </div>
      <div>
        <h2 className="mb-3 font-display text-2xl font-semibold">{copy.passes}</h2>
        <ul className="space-y-3">
          {passes.map((offer) => (
            <li
              key={offer.id}
              data-testid={`pass-${offer.id}`}
              className="rounded-2xl border border-primary/40 bg-card shadow-soft"
            >
              <div className="p-4">
                <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-primary uppercase">
                  <Check className="size-4" />
                  {copy[offer.category]} · {copy.confirmed}
                </p>
                <h3 className="mt-2 text-base font-semibold">{offer.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{offer.detail}</p>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-t border-dashed border-primary/40 p-4">
                <dl className="min-w-0 space-y-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Booking reference</dt>
                    <dd className="font-mono font-semibold break-all">{offer.reference}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">{copy.name}</dt>
                    <dd className="font-semibold">{offer.travellerName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Sample amount</dt>
                    <dd className="font-semibold">{price(offer)}</dd>
                  </div>
                </dl>
                <div className="shrink-0 text-center">
                  <DemoQr
                    payload={demoPassPayload(offer)}
                    size={104}
                    alt="Demo pass QR code. It is not a real ticket."
                  />
                  <p className="mt-1 text-[11px] font-semibold tracking-wide text-primary uppercase">
                    Demo pass
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {open.length > 0 && (
        <div>
          <h2 className="mb-3 font-display text-2xl font-semibold">Still to book</h2>
          <ul className="space-y-3">
            {open.map((offer) => (
              <li
                key={offer.id}
                data-testid={`pending-${offer.id}`}
                className="rounded-2xl border border-border bg-card p-4 shadow-soft"
              >
                <h3 className="text-base font-semibold">{offer.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{offer.detail}</p>
                <div className="mt-3 grid gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutIds([offer.id])}
                    className="min-h-12 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
                  >
                    Book now · {price(offer)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOfferStatus(planner, offer, "skipped")}
                    className="min-h-11 rounded-full px-5 text-sm text-muted-foreground hover:bg-secondary"
                  >
                    {copy.skip}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {open.length > 1 && (
            <button
              type="button"
              onClick={() => setCheckoutIds(open.map((offer) => offer.id))}
              className="mt-3 min-h-12 w-full rounded-full border border-primary/30 bg-accent px-5 text-sm font-semibold text-primary"
            >
              Book all remaining · {rupees(total)}
            </button>
          )}
        </div>
      )}
      {skipped.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{copy.skip}</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {skipped.map((offer) => (
              <li
                key={offer.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2"
              >
                <span className="min-w-0 truncate text-sm">{offer.title}</span>
                <button
                  type="button"
                  onClick={() => setOfferStatus(planner, offer, "selected")}
                  className="min-h-11 shrink-0 px-2 text-sm font-semibold text-primary"
                >
                  {copy.add}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Link
        to="/trip"
        className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-primary/30 bg-card px-5 text-sm font-semibold text-primary"
      >
        View day-by-day plan
        <ArrowRight className="size-4" />
      </Link>
      <Checkout
        key={checkoutIds.join(",")}
        offers={offers.filter(
          (offer) => checkoutIds.includes(offer.id) && offer.status === "selected",
        )}
        nights={nights}
      />
    </section>
  );
}
