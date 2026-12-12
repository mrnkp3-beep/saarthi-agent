import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ReactNode } from "react";

import { MAX_DAYS, planPlaceIds, type Plan } from "@/lib/plan";
import {
  SafarContext,
  type ChatMessage,
  type Conversation,
  type SafarValue,
  type Trip,
} from "@/lib/safar-context";
import { askSafar } from "@/lib/safar.functions";

const FAILURE_TEXT = {
  no_key:
    "I can't answer yet: no Sarvam key has been added to this app. Once the key is saved in the project's secrets, ask me again.",
  provider:
    "Sarvam didn't respond properly just now, so I have nothing to show. Please try again in a moment.",
  unreadable:
    "Sarvam replied, but not in a form I could check against my list of places, so I'm not showing it. Please ask again.",
};

function emptyConversation(id: string): Conversation {
  return { id, title: "", messages: [], trip: null, saved: [], notes: "", departure: "" };
}

function toTrip(plan: Plan): Trip {
  return {
    title: plan.title,
    region: plan.region,
    days: plan.days.map((day) => ({ title: day.area, placeIds: planPlaceIds(day) })),
  };
}

/** What the model is sent: the visible conversation, with its own replies as the JSON it wrote. */
function toTurns(messages: ChatMessage[]) {
  const turns: { role: "user" | "assistant"; content: string }[] = [];
  for (const message of messages) {
    if (message.role === "user") {
      turns.push({ role: "user", content: message.text });
    } else if (message.role === "assistant") {
      const plan = message.plan
        ? { title: message.plan.title, why: message.plan.why, days: message.plan.days }
        : null;
      turns.push({
        role: "assistant",
        content: JSON.stringify({ reply: message.text, placeIds: message.placeIds, plan }),
      });
    }
  }
  return turns.slice(-30);
}

export function SafarProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<Conversation>(() => emptyConversation("conversation-1"));
  const [past, setPast] = useState<Conversation[]>([]);
  const [keyboard, setKeyboard] = useState(false);
  const [draft, setDraft] = useState("");
  const ask = useMutation({ mutationFn: useServerFn(askSafar) });

  const append = (conversationId: string, message: ChatMessage, trip?: Trip) => {
    setCurrent((conversation) =>
      conversation.id === conversationId
        ? {
            ...conversation,
            messages: [...conversation.messages, message],
            trip: trip ?? conversation.trip,
          }
        : conversation,
    );
  };

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || ask.isPending) return;
    const conversationId = current.id;
    const messages: ChatMessage[] = [
      ...current.messages,
      { id: crypto.randomUUID(), role: "user", text },
    ];
    setCurrent({ ...current, title: current.title || text, messages });
    ask.mutate(
      { data: { messages: toTurns(messages) } },
      {
        onSuccess: (result) => {
          const id = crypto.randomUUID();
          if (!result.ok) {
            append(conversationId, { id, role: "notice", text: FAILURE_TEXT[result.reason] });
            return;
          }
          const { text: replyText, placeIds, plan } = result.reply;
          append(
            conversationId,
            {
              id,
              role: "assistant",
              text: replyText,
              placeIds,
              plan,
              generatedAt: new Date().toISOString(),
            },
            plan ? toTrip(plan) : undefined,
          );
        },
        onError: () => {
          append(conversationId, {
            id: crypto.randomUUID(),
            role: "notice",
            text: "I couldn't reach the server, so I have nothing to show. Please check your connection and try again.",
          });
        },
      },
    );
  };

  const updateTrip = (change: (trip: Trip) => Trip) => {
    setCurrent((conversation) =>
      conversation.trip ? { ...conversation, trip: change(conversation.trip) } : conversation,
    );
  };

  const value: SafarValue = {
    current,
    past,
    pending: ask.isPending,
    keyboard,
    draft,
    send,
    notify: (text) => {
      append(current.id, { id: crypto.randomUUID(), role: "notice", text });
    },
    toggleSaved: (placeId) => {
      setCurrent((conversation) => ({
        ...conversation,
        saved: conversation.saved.includes(placeId)
          ? conversation.saved.filter((id) => id !== placeId)
          : [...conversation.saved, placeId],
      }));
    },
    renameTrip: (title) => {
      const trimmed = title.trim();
      if (trimmed) updateTrip((trip) => ({ ...trip, title: trimmed }));
    },
    setNotes: (notes) => {
      setCurrent((conversation) => ({ ...conversation, notes }));
    },
    setDeparture: (departure) => {
      setCurrent((conversation) => ({ ...conversation, departure }));
    },
    addDay: () => {
      updateTrip((trip) =>
        trip.days.length >= MAX_DAYS
          ? trip
          : { ...trip, days: [...trip.days, { title: "", placeIds: [] }] },
      );
    },
    addToDay: (dayIndex, placeId) => {
      setCurrent((conversation) =>
        conversation.trip
          ? {
              ...conversation,
              saved: conversation.saved.filter((id) => id !== placeId),
              trip: {
                ...conversation.trip,
                days: conversation.trip.days.map((day, index) =>
                  index === dayIndex && !day.placeIds.includes(placeId)
                    ? { ...day, placeIds: [...day.placeIds, placeId] }
                    : day,
                ),
              },
            }
          : conversation,
      );
    },
    newChat: () => {
      if (current.messages.length > 0) setPast([current, ...past]);
      setCurrent(emptyConversation(crypto.randomUUID()));
      setDraft("");
    },
    openConversation: (id) => {
      const found = past.find((conversation) => conversation.id === id);
      if (!found) return;
      const rest = past.filter((conversation) => conversation.id !== id);
      setPast(current.messages.length > 0 ? [current, ...rest] : rest);
      setCurrent(found);
    },
    setKeyboard,
    setDraft,
  };

  return <SafarContext.Provider value={value}>{children}</SafarContext.Provider>;
}
