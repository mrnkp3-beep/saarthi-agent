import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  BedDouble,
  BusFront,
  Check,
  Lock,
  Sparkles,
  Ticket,
  Volume2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  bundleTotal,
  confirmDemo,
  demoQrPayload,
  offerQuantity,
  offerTotal,
  selectedOffers,
  type Offer,
} from "@/lib/planner/bookings";
import { bookingCopy } from "@/lib/planner/languages";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { DemoQr } from "./DemoQr";
import { EmailSignIn } from "./YouSheet";
import { usePlanner } from "./PlannerProvider";

export const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
const sections = [
  { category: "transport", icon: BusFront },
  { category: "stay", icon: BedDouble },
  { category: "activity", icon: Ticket },
] as const;

/** Puts one offer back in the trip total, or marks it as arranged by the traveller. */
export function setOfferStatus(
  planner: ReturnType<typeof usePlanner>,
  offer: Offer,
  status: "selected" | "skipped",
) {
  const copy = bookingCopy(planner.language);
  planner.change(
    [
      {
        op: "set_bookings",
        bookings: (planner.itinerary.bookings ?? []).map((entry) =>
          entry.id === offer.id ? { ...entry, status } : entry,
        ),
      },
    ],
    `${offer.title}: ${status === "skipped" ? copy.skip : copy.add}`,
  );
}

export function BookingPanel() {
  const planner = usePlanner();
  const { itinerary, setCheckoutIds } = planner;
  const copy = bookingCopy(planner.language);
  const offers = itinerary.bookings ?? [];
  const nights = Math.max(1, itinerary.days.length - 1);
  const open = selectedOffers(offers);
  const total = bundleTotal(offers, itinerary.travellers, nights);
  const setStatus = (offer: Offer, status: "selected" | "skipped") =>
    setOfferStatus(planner, offer, status);
  if (!itinerary.days.length) return null;
  return (
    <section aria-label={copy.heading} className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-semibold">{copy.heading}</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{copy.disclaimer}</p>
      </div>
      {!offers.length && (
        <button
          type="button"
          disabled={planner.pending}
          onClick={() =>
            planner.send(
              "Show demo booking options for this trip: transport, a stay and paid activities.",
            )
          }
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-primary/30 px-4 py-3 text-sm font-semibold text-primary hover:bg-accent disabled:opacity-50"
        >
          <Sparkles className="size-4" />
          {copy.heading}
        </button>
      )}
      {sections.map(({ category, icon: Icon }) => {
        const rows = offers.filter((offer) => offer.category === category);
        if (!rows.length) return null;
        return (
          <div key={category}>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <Icon className="size-4 text-primary" />
              {copy[category]}
            </h3>
            <div className="space-y-3">
              {rows.map((offer) => (
                <OfferCard
                  key={offer.id}
                  offer={offer}
                  price={offerTotal(offer, itinerary.travellers, nights)}
                  quantity={offerQuantity(offer, itinerary.travellers, nights)}
                  onBook={() => setCheckoutIds([offer.id])}
                  onStatus={(status) => setStatus(offer, status)}
                />
              ))}
            </div>
          </div>
        );
      })}
      {open.length > 0 && (
        <div className="rounded-2xl border border-primary/30 bg-accent p-4 shadow-soft">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <p className="text-sm">
              {copy.total} · {open.length}
            </p>
            <p className="font-display text-2xl font-semibold" data-testid="bundle-total">
              {rupees(total)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCheckoutIds(open.map((offer) => offer.id))}
            className="mt-3 w-full rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
          >
            {copy.bundle} · {rupees(total)}
          </button>
        </div>
      )}
    </section>
  );
}

function OfferCard({
  offer,
  price,
  quantity,
  onBook,
  onStatus,
}: {
  offer: Offer;
  price: number;
  quantity: number;
  onBook: () => void;
  onStatus: (status: "selected" | "skipped") => void;
}) {
  const planner = usePlanner();
  const copy = bookingCopy(planner.language);
  const confirmed = offer.status === "demo_confirmed";
  const skipped = offer.status === "skipped";
  return (
    <article
      data-testid={`offer-${offer.id}`}
      className={`rounded-2xl border bg-card p-4 shadow-soft ${confirmed ? "border-primary/50" : "border-border"} ${skipped ? "opacity-60" : ""}`}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold">{offer.title}</h4>
          <p className="mt-1 text-sm text-muted-foreground">{offer.detail}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-semibold">{rupees(price)}</p>
          <p className="text-[11px] text-muted-foreground">
            {rupees(offer.unitPrice)} × {quantity}
          </p>
        </div>
      </div>
      {confirmed ? (
        <div className="mt-3 rounded-xl border border-dashed border-primary/40 bg-accent px-3 py-2 text-sm">
          <p className="flex items-center gap-2 font-semibold text-primary">
            <Check className="size-4" />
            {copy.confirmed}
          </p>
          <p className="mt-1 text-xs break-all text-muted-foreground">
            {offer.reference} · {offer.travellerName}
          </p>
        </div>
      ) : skipped ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted-foreground">{copy.skip}</span>
          <button
            type="button"
            onClick={() => onStatus("selected")}
            className="font-semibold text-primary"
          >
            {copy.add}
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onBook}
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            {copy.book} · {rupees(price)}
          </button>
          <button
            type="button"
            onClick={() => onStatus("skipped")}
            className="rounded-full border border-border px-4 py-2 text-sm hover:bg-secondary"
          >
            {copy.skip}
          </button>
        </div>
      )}
    </article>
  );
}

/** The one payment sheet for the open trip; the trip page renders it once so it survives a view change. */
export function TripCheckout() {
  const { itinerary, checkoutIds } = usePlanner();
  return (
    <Checkout
      key={checkoutIds.join(",")}
      offers={(itinerary.bookings ?? []).filter(
        (offer) => checkoutIds.includes(offer.id) && offer.status === "selected",
      )}
      nights={Math.max(1, itinerary.days.length - 1)}
    />
  );
}

const upiApps = ["PhonePe", "GPay", "Paytm", "BHIM"];
const field = "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-base";

function Checkout({ offers, nights }: { offers: Offer[]; nights: number }) {
  const planner = usePlanner();
  const { itinerary } = planner;
  const copy = bookingCopy(planner.language);
  const [name, setName] = useState("");
  const [preferences, setPreferences] = useState("");
  const [done, setDone] = useState<{ total: number; reference: string; titles: string[] } | null>(
    null,
  );
  const ids = offers.map((offer) => offer.id);
  const total = offers.reduce(
    (sum, offer) => sum + offerTotal(offer, itinerary.travellers, nights),
    0,
  );
  const close = () => planner.setCheckoutIds([]);
  const confirm = () => {
    try {
      const reference = crypto.randomUUID().slice(0, 6).toUpperCase();
      const next = confirmDemo(itinerary.bookings ?? [], ids, reference, name, preferences);
      setDone({
        total,
        reference: `DEMO-${reference}`,
        titles: offers.map((offer) => offer.title),
      });
      planner.change(
        [{ op: "set_bookings", bookings: next }],
        `${copy.confirmed}: ${offers.map((offer) => offer.title).join(", ")}`,
      );
      if (planner.audioEnabled) planner.readAloud(copy.confirmed);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Please try again.");
    }
  };
  return (
    <Sheet
      open={ids.length > 0 || done !== null}
      onOpenChange={(value) => {
        if (!value) close();
      }}
    >
      <SheetContent
        side="bottom"
        className="mx-auto flex max-h-[92vh] max-w-2xl flex-col gap-0 rounded-t-3xl p-0"
      >
        {done ? (
          <div
            data-testid="payment-success"
            className="overflow-y-auto px-5 pt-10 pb-6 text-center"
          >
            <span className="tick-pop mx-auto flex size-20 items-center justify-center rounded-full bg-success text-success-foreground">
              <Check className="size-10" strokeWidth={3} />
            </span>
            <SheetTitle className="mt-4 text-xl">{copy.confirmed}</SheetTitle>
            <p className="mt-1 text-4xl font-bold tabular-nums">{rupees(done.total)}</p>
            <SheetDescription className="mt-2">{copy.disclaimer}</SheetDescription>
            <dl className="mt-5 space-y-3 rounded-2xl border border-border bg-card p-4 text-left text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Booking reference</dt>
                <dd className="font-mono font-semibold">{done.reference}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Paid for</dt>
                <dd className="font-semibold">{done.titles.join(", ")}</dd>
              </div>
            </dl>
            {planner.ready && !planner.user && (
              <div data-testid="pass-sign-in" className="mt-5 text-left">
                <EmailSignIn
                  title="Keep your passes safe"
                  text="Your passes are on this phone only. Enter your email for a sign-in link and they are saved to your account, ready on any device."
                  path="/my-trips"
                />
              </div>
            )}
            <Link
              to="/trip"
              search={{ tab: "bookings" }}
              onClick={close}
              className="mt-5 flex min-h-13 items-center justify-center rounded-full bg-primary px-5 text-base font-semibold text-primary-foreground"
            >
              {copy.passes}
            </Link>
            <button
              type="button"
              onClick={close}
              className="mt-2 min-h-12 w-full rounded-full px-5 text-sm font-semibold text-primary"
            >
              {copy.close}
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-y-auto px-5 pt-6 pb-4">
              <SheetHeader className="items-center space-y-1 text-center sm:text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary font-display text-xl font-semibold text-primary-foreground">
                  S
                </span>
                <SheetTitle className="flex items-center gap-1.5 text-base">
                  Paying Saarthi
                  <BadgeCheck className="size-4 text-success" />
                </SheetTitle>
                <SheetDescription>{copy.checkout} · UPI</SheetDescription>
              </SheetHeader>
              <p
                data-testid="checkout-total"
                className="mt-3 text-center text-5xl font-bold tabular-nums"
              >
                {rupees(total)}
              </p>
              <ul className="mt-4 space-y-2 rounded-2xl border border-border bg-card p-4 text-sm">
                {offers.map((offer) => (
                  <li key={offer.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                    <span>{offer.title}</span>
                    <span className="font-medium">
                      {rupees(offerTotal(offer, itinerary.travellers, nights))}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-col items-center rounded-2xl border border-border bg-card p-4">
                <p className="text-sm font-semibold">UPI QR</p>
                <div className="mt-3">
                  {ids.length > 0 && (
                    <DemoQr
                      payload={demoQrPayload(ids, total)}
                      size={168}
                      alt="Demo QR code. It cannot take a payment."
                    />
                  )}
                </div>
                <ul className="mt-3 flex flex-wrap justify-center gap-2">
                  {upiApps.map((app) => (
                    <li
                      key={app}
                      className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground"
                    >
                      {app}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-center text-xs font-semibold tracking-wide text-primary uppercase">
                  Demo · not payable
                </p>
              </div>
              <label htmlFor="traveller-name" className="mt-4 block text-sm font-medium">
                {copy.name}
              </label>
              <input
                id="traveller-name"
                value={name}
                maxLength={100}
                autoComplete="name"
                onChange={(event) => setName(event.target.value)}
                className={field}
              />
              <label htmlFor="traveller-preferences" className="mt-3 block text-sm font-medium">
                {copy.preferences}
              </label>
              <input
                id="traveller-preferences"
                value={preferences}
                maxLength={500}
                onChange={(event) => setPreferences(event.target.value)}
                className={field}
              />
            </div>
            <div className="safe-bottom border-t border-border bg-card px-5 pt-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={confirm}
                  disabled={!name.trim()}
                  className="min-h-14 flex-1 rounded-full bg-primary px-5 text-base font-bold tracking-wide text-primary-foreground uppercase disabled:opacity-40"
                >
                  {copy.pay} {rupees(total)}
                </button>
                <button
                  type="button"
                  aria-label={copy.listen}
                  onClick={() =>
                    planner.readAloud(
                      `${copy.checkout}. ${copy.total} ${total}. ${copy.disclaimer}`,
                    )
                  }
                  className="inline-flex size-14 shrink-0 items-center justify-center rounded-full border border-border hover:bg-secondary"
                >
                  <Volume2 className="size-5" />
                </button>
              </div>
              <p className="mt-2 flex items-start justify-center gap-1.5 text-center text-xs text-muted-foreground">
                <Lock className="mt-0.5 size-3.5 shrink-0" />
                {copy.disclaimer}
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
