import { createContext, useContext } from "react";

import type { RegionId } from "@/data/places";
import type { Plan } from "@/lib/plan";

export type ChatMessage =
  | { id: string; role: "user"; text: string }
  | {
      id: string;
      role: "assistant";
      text: string;
      placeIds: string[];
      plan: Plan | null;
      generatedAt: string;
    }
  | { id: string; role: "notice"; text: string };

export type TripDay = { title: string; placeIds: string[] };
export type Trip = { title: string; region: RegionId; days: TripDay[] };

export type Conversation = {
  id: string;
  title: string;
  messages: ChatMessage[];
  trip: Trip | null;
  /** Places saved with the plus button, shown under "To be planned". */
  saved: string[];
  notes: string;
  /** Departure date as YYYY-MM-DD, or an empty string when not set. */
  departure: string;
};

export type SafarValue = {
  current: Conversation;
  past: Conversation[];
  pending: boolean;
  keyboard: boolean;
  draft: string;
  send: (text: string) => void;
  notify: (text: string) => void;
  toggleSaved: (placeId: string) => void;
  renameTrip: (title: string) => void;
  setNotes: (notes: string) => void;
  setDeparture: (departure: string) => void;
  addDay: () => void;
  addToDay: (dayIndex: number, placeId: string) => void;
  newChat: () => void;
  openConversation: (id: string) => void;
  setKeyboard: (keyboard: boolean) => void;
  setDraft: (draft: string) => void;
};

export const SafarContext = createContext<SafarValue | null>(null);

export function useSafar(): SafarValue {
  const value = useContext(SafarContext);
  if (!value) throw new Error("useSafar must be used inside SafarProvider");
  return value;
}
