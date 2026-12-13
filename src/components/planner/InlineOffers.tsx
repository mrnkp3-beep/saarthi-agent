import { Link } from "@tanstack/react-router";
import { BedDouble, BusFront, Check, Ticket } from "lucide-react";
import { bundleTotal, offerTotal, selectedOffers, type Offer } from "@/lib/planner/bookings";
import { bookingCopy } from "@/lib/planner/languages";
import { rupees } from "./BookingPanel";
import { usePlanner } from "./PlannerProvider";

const icons = { transport: BusFront, stay: BedDouble, activity: Ticket };

/** Pay buttons shown inside the day plan and the travel suggestions; each opens the payment sheet for that one item. */
export function InlineOffers({ offers }: { offers: Offer[] }) {
  const planner = usePlanner();
  const { itinerary } = planner;
  const copy = bookingCopy(planner.language);
  const nights = Math.max(1, itinerary.days.length - 1);
  if (!offers.length) return null;
  return (
    <ul className="space-y-2">
      {offers.map((offer) => {
        const Icon = icons[offer.category];
        const price = rupees(offerTotal(offer, itinerary.travellers, nights));
        return (
          <li
            key={offer.id}
            data-testid={`inline-${offer.id}`}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-background px-3 py-2"
          >
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
              <Icon className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="line-clamp-2 text-sm font-semibold">{offer.title}</span>
              <span className="block text-xs text-muted-foreground">
                {copy[offer.category]} · {price}
              </span>
            </span>
            {offer.status === "demo_confirmed" ? (
              <Link
                to="/trip"
                search={{ tab: "bookings" }}
                className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-success"
              >
                <Check className="size-4" />
                {copy.confirmed}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => planner.setCheckoutIds([offer.id])}
                className="min-h-11 shrink-0 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
              >
                {copy.pay} {price}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** On the trip overview: how much is booked, and one payment for everything still chosen. */
export function BundleBar() {
  const planner = usePlanner();
  const { itinerary } = planner;
  const copy = bookingCopy(planner.language);
  const offers = itinerary.bookings ?? [];
  const open = selectedOffers(offers);
  const paid = offers.filter((offer) => offer.status === "demo_confirmed").length;
  if (!open.length && !paid) return null;
  const total = bundleTotal(offers, itinerary.travellers, Math.max(1, itinerary.days.length - 1));
  const button =
    "mt-3 flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground";
  return (
    <div data-testid="bundle-bar" className="rounded-2xl border border-primary/30 bg-accent p-4">
      <p className="text-sm font-semibold">
        {paid} booked · {open.length} left to book
      </p>
      {open.length > 0 ? (
        <button
          type="button"
          onClick={() => planner.setCheckoutIds(open.map((offer) => offer.id))}
          className={button}
        >
          {copy.bundle} · {rupees(total)}
        </button>
      ) : (
        <Link to="/trip" search={{ tab: "bookings" }} className={button}>
          {copy.passes}
        </Link>
      )}
    </div>
  );
}
