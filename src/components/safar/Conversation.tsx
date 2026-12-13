import { useEffect, useRef } from "react";

import { useSafar, type ChatMessage } from "@/lib/safar-context";

import { FollowUps, SummaryCard } from "./AfterPlan";
import { PlaceCarousel } from "./PlaceCarousel";
import { PlanMessage } from "./PlanMessage";
import { TransportBlock } from "./TransportBlock";

function Message({ message, isLast }: { message: ChatMessage; isLast: boolean }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-bubble px-4 py-3 text-[1.05rem] leading-snug text-bubble-foreground">
          {message.text}
        </p>
      </div>
    );
  }

  if (message.role === "notice") {
    return (
      <p
        role="status"
        className="rounded-2xl border border-border bg-secondary px-4 py-3 leading-relaxed"
      >
        {message.text}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-[1.05rem] leading-relaxed">{message.text}</p>
      {message.placeIds.length > 0 ? <PlaceCarousel placeIds={message.placeIds} /> : null}
      {message.plan ? (
        <>
          <PlanMessage plan={message.plan} />
          <TransportBlock region={message.plan.region} />
          <SummaryCard plan={message.plan} generatedAt={message.generatedAt} />
          {isLast ? <FollowUps days={message.plan.days.length} /> : null}
        </>
      ) : null}
    </div>
  );
}

export function Conversation() {
  const { current, pending } = useSafar();
  const lastUserRef = useRef<HTMLLIElement>(null);
  const messages = current.messages;
  const lastUserIndex = messages.findLastIndex((message) => message.role === "user");

  // Bring the newest question to the top so its answer reads downwards from there.
  useEffect(() => {
    lastUserRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [messages.length]);

  return (
    <ol className="space-y-6 pt-2">
      {messages.map((message, index) => (
        <li
          key={message.id}
          ref={index === lastUserIndex ? lastUserRef : null}
          className="scroll-mt-20"
        >
          <Message message={message} isLast={index === messages.length - 1} />
        </li>
      ))}
      {pending ? (
        <li role="status" className="flex items-center gap-2 text-muted-foreground">
          <span className="size-2 animate-pulse rounded-full bg-primary" />
          Saarthi is thinking…
        </li>
      ) : null}
    </ol>
  );
}
