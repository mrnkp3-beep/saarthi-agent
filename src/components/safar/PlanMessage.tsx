import { Sun, Sunset } from "lucide-react";
import type { ReactNode } from "react";

import { closedLabel, getPlace, hoursLabel, priceLabel } from "@/data/places";
import type { Plan, Stop } from "@/lib/plan";

function StopList({ stops, photoOnFirst }: { stops: Stop[]; photoOnFirst: boolean }) {
  return (
    <ul className="mt-2 space-y-4">
      {stops.map((stop, index) => {
        const place = getPlace(stop.placeId);
        if (!place) return null;
        const closed = closedLabel(place);
        return (
          <li key={stop.placeId}>
            <p className="leading-relaxed">
              <span className="font-semibold">{place.name}</span>
              <span className="text-muted-foreground"> · {place.town}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              {hoursLabel(place)} · {priceLabel(place)}
              {closed ? ` · ${closed}` : ""}
            </p>
            {stop.note ? <p className="mt-1 leading-relaxed">{stop.note}</p> : null}
            {photoOnFirst && index === 0 ? (
              <img
                src={place.image}
                alt={place.name}
                loading="lazy"
                className="mt-3 aspect-video w-full rounded-2xl object-cover shadow-soft"
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function Half({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="mt-5">
      <h5 className="flex items-center gap-2 text-sm font-semibold tracking-wide text-primary uppercase">
        {icon}
        {label}
      </h5>
      {children}
    </div>
  );
}

export function PlanMessage({ plan }: { plan: Plan }) {
  return (
    <article>
      <h3 className="font-display text-3xl leading-tight font-bold">{plan.title}</h3>
      {plan.why ? <p className="mt-3 text-[1.05rem] leading-relaxed">{plan.why}</p> : null}

      {plan.days.map((day, index) => {
        const photoInMorning = day.morning.length > 0;
        return (
          <section key={`${index}-${day.area}`} className="mt-8">
            <h4 className="font-display text-3xl font-medium italic">Day {index + 1}</h4>
            {day.area ? <p className="mt-2 text-lg font-bold">{day.area}</p> : null}
            {day.morning.length > 0 ? (
              <Half icon={<Sun className="size-4" />} label="Morning">
                <StopList stops={day.morning} photoOnFirst />
              </Half>
            ) : null}
            {day.afternoon.length > 0 ? (
              <Half icon={<Sunset className="size-4" />} label="Afternoon">
                <StopList stops={day.afternoon} photoOnFirst={!photoInMorning} />
              </Half>
            ) : null}
          </section>
        );
      })}
    </article>
  );
}
