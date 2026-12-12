import { Check, Flame, MapPin, Plus } from "lucide-react";

import { getPlace, REGIONS } from "@/data/places";
import { useSafar } from "@/lib/safar-context";

export function PlaceCarousel({ placeIds }: { placeIds: string[] }) {
  const { current, toggleSaved } = useSafar();

  return (
    <ul
      aria-label="Suggested places"
      className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2"
    >
      {placeIds.map((id) => {
        const place = getPlace(id);
        if (!place) return null;
        const saved = current.saved.includes(id);
        return (
          <li
            key={id}
            className="relative isolate aspect-[4/5] w-[80%] shrink-0 snap-start overflow-hidden rounded-3xl bg-muted shadow-soft sm:aspect-[4/3] sm:w-[62%]"
          >
            <img
              src={place.image}
              alt={place.name}
              loading="lazy"
              className="absolute inset-0 -z-10 size-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 -z-10 h-3/5 bg-linear-to-t from-scrim/90 via-scrim/45 to-transparent" />
            <button
              type="button"
              aria-pressed={saved}
              aria-label={
                saved ? `Remove ${place.name} from the trip` : `Save ${place.name} to the trip`
              }
              onClick={() => toggleSaved(id)}
              className="absolute top-3 right-3 inline-flex size-11 items-center justify-center rounded-full bg-card text-primary shadow-lift transition-transform active:scale-95"
            >
              {saved ? <Check className="size-5" /> : <Plus className="size-5" />}
            </button>
            <div className="absolute inset-x-0 bottom-0 p-4 text-on-image">
              <h3 className="font-display text-2xl leading-tight font-bold">{place.name}</h3>
              <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-1.5">
                  <MapPin className="size-4 shrink-0" />
                  <span className="truncate">
                    {place.town}, {REGIONS[place.region].name}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 font-semibold">
                  <Flame className="size-4 fill-primary text-primary" />
                  {place.rating.toFixed(1)}
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
