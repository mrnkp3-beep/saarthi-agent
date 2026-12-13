import { BedDouble, BusFront, Check, Sparkles, Ticket, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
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
import { usePlanner } from "./PlannerProvider";

const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
const sections = [
  { category: "transport", icon: BusFront },
  { category: "stay", icon: BedDouble },
  { category: "activity", icon: Ticket },
] as const;

export function BookingPanel() {
  const planner = usePlanner();
  const { itinerary, change, checkoutIds, setCheckoutIds } = planner;
  const copy = bookingCopy(planner.language);
  const offers = itinerary.bookings ?? [];
  const nights = Math.max(1, itinerary.days.length - 1);
  const open = selectedOffers(offers);
  const total = bundleTotal(offers, itinerary.travellers, nights);
  const setStatus = (offer: Offer, status: "selected" | "skipped") =>
    change(
      [
        {
          op: "set_bookings",
          bookings: offers.map((entry) => (entry.id === offer.id ? { ...entry, status } : entry)),
        },
      ],
      `${offer.title}: ${status === "skipped" ? copy.skip : copy.add}`,
    );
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

function Checkout({ offers, nights }: { offers: Offer[]; nights: number }) {
  const planner = usePlanner();
  const { itinerary } = planner;
  const copy = bookingCopy(planner.language);
  const [name, setName] = useState("");
  const [preferences, setPreferences] = useState("");
  const [qr, setQr] = useState("");
  const ids = offers.map((offer) => offer.id);
  const total = offers.reduce(
    (sum, offer) => sum + offerTotal(offer, itinerary.travellers, nights),
    0,
  );
  const payload = demoQrPayload(ids, total);
  useEffect(() => {
    if (!ids.length) return;
    let live = true;
    // Loaded on demand: the QR library is browser-only.
    import("qrcode")
      .then((library) => library.toDataURL(payload, { margin: 1, width: 360 }))
      .then((image) => {
        if (live) setQr(image);
      })
      .catch(() => setQr(""));
    return () => {
      live = false;
    };
  }, [payload, ids.length]);
  const confirm = () => {
    try {
      const next = confirmDemo(
        itinerary.bookings ?? [],
        ids,
        crypto.randomUUID().slice(0, 6).toUpperCase(),
        name,
        preferences,
      );
      planner.change(
        [{ op: "set_bookings", bookings: next }],
        `${copy.confirmed}: ${offers.map((offer) => offer.title).join(", ")}`,
      );
      planner.setCheckoutIds([]);
      if (planner.audioEnabled) planner.readAloud(copy.confirmed);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Please try again.");
    }
  };
  return (
    <Sheet
      open={ids.length > 0}
      onOpenChange={(value) => {
        if (!value) planner.setCheckoutIds([]);
      }}
    >
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[92vh] max-w-2xl overflow-y-auto rounded-t-3xl"
      >
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">{copy.checkout} · UPI</SheetTitle>
          <SheetDescription>{copy.disclaimer}</SheetDescription>
        </SheetHeader>
        <ul className="mt-4 space-y-2 text-sm">
          {offers.map((offer) => (
            <li key={offer.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <span>{offer.title}</span>
              <span className="font-medium">
                {rupees(offerTotal(offer, itinerary.travellers, nights))}
              </span>
            </li>
          ))}
          <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-t border-border pt-2 font-semibold">
            <span>{copy.total}</span>
            <span data-testid="checkout-total">{rupees(total)}</span>
          </li>
        </ul>
        <div className="mt-4 flex flex-col items-center rounded-2xl border border-border bg-card p-4">
          {qr ? (
            <img src={qr} alt="Demo QR code. It cannot take a payment." width={180} height={180} />
          ) : (
            <div className="size-[180px] rounded-xl bg-secondary" aria-hidden="true" />
          )}
          <p className="mt-2 text-center text-xs font-semibold tracking-wide text-primary uppercase">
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
          onChange={(event) => setName(event.target.value)}
          className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-base"
        />
        <label htmlFor="traveller-preferences" className="mt-3 block text-sm font-medium">
          {copy.preferences}
        </label>
        <input
          id="traveller-preferences"
          value={preferences}
          maxLength={500}
          onChange={(event) => setPreferences(event.target.value)}
          className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-base"
        />
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={confirm}
            disabled={!name.trim()}
            className="flex-1 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-40"
          >
            {copy.confirm}
          </button>
          <button
            type="button"
            aria-label={copy.listen}
            onClick={() =>
              planner.readAloud(`${copy.checkout}. ${copy.total} ${total}. ${copy.disclaimer}`)
            }
            className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-border hover:bg-secondary"
          >
            <Volume2 className="size-4" />
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
