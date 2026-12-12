import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  applyPatch,
  emptyItinerary,
  type Chat,
  type Itinerary,
  type Operation,
  type TurnResult,
} from "@/lib/planner/itinerary";
import { saveTrip } from "@/lib/planner/trips.functions";
import { requestTurn } from "@/lib/planner/turn";

type SavedTrip = { id: string; itinerary: Itinerary; chat: Chat[] };
type PlannerValue = {
  itinerary: Itinerary;
  chat: Chat[];
  user: User | null;
  ready: boolean;
  pending: boolean;
  streaming: string;
  suggestions: TurnResult | null;
  summary: string;
  changed: string[];
  canUndo: boolean;
  saved: boolean;
  saving: boolean;
  send: (text: string, voice?: boolean) => void;
  change: (patch: Operation[], summary: string) => void;
  undo: () => void;
  newTrip: () => void;
  openTrip: (trip: SavedTrip) => void;
  save: () => void;
  stopSpeaking: () => void;
};
const PlannerContext = createContext<PlannerValue | null>(null);
export function usePlanner() {
  const value = useContext(PlannerContext);
  if (!value) throw new Error("PlannerProvider is missing");
  return value;
}
export function PlannerProvider({ children }: { children: ReactNode }) {
  const [itinerary, setItinerary] = useState<Itinerary>(emptyItinerary);
  const [tripId, setTripId] = useState("");
  const [chat, setChat] = useState<Chat[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [streaming, setStreaming] = useState("");
  const [suggestions, setSuggestions] = useState<TurnResult | null>(null);
  const [summary, setSummary] = useState("");
  const [changed, setChanged] = useState<string[]>([]);
  const [before, setBefore] = useState<Itinerary | null>(null);
  const [saved, setSaved] = useState(false);
  const generation = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const queryClient = useQueryClient();
  const saver = useMutation({
    mutationFn: useServerFn(saveTrip),
    onSuccess: async () => {
      setSaved(true);
      await queryClient.invalidateQueries({ queryKey: ["trips"] });
    },
    onError: (error) => toast(error.message),
  });
  useEffect(() => {
    supabase.auth
      .getUser()
      .then(({ data }) => {
        setUser(data.user);
        setReady(true);
      })
      .catch(() => setReady(true));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        setUser(session?.user ?? null);
        if (event === "SIGNED_OUT") {
          abort.current?.abort();
          setItinerary(emptyItinerary());
          setChat([]);
          setTripId("");
          setSaved(false);
          setBefore(null);
          setSuggestions(null);
          queryClient.clear();
        } else
          queryClient
            .invalidateQueries({ queryKey: ["trips"] })
            .catch(() => toast("Your trips couldn't be refreshed."));
      }
    });
    return () => {
      data.subscription.unsubscribe();
      abort.current?.abort();
      audio.current?.pause();
    };
  }, [queryClient]);
  const stopSpeaking = () => {
    audio.current?.pause();
    audio.current = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  };
  const speak = (text: string, encoded: string | null) => {
    const fallback = () => {
      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "en-IN";
        window.speechSynthesis.speak(utterance);
      }
    };
    if (!encoded) {
      fallback();
      return;
    }
    audio.current = new Audio(`data:audio/wav;base64,${encoded}`);
    audio.current.play().catch(fallback);
  };
  const persist = (next: Itinerary, messages: Chat[], id: string) => {
    if (user && next.days.length)
      saver.mutate({ data: { id, itinerary: next, chat: messages.slice(-100) } });
  };
  const change = (patch: Operation[], description: string) => {
    try {
      const next = applyPatch(itinerary, patch);
      setBefore(itinerary);
      setItinerary(next);
      setSummary(description);
      setSaved(false);
      setChanged(
        next.days
          .filter(
            (day) =>
              JSON.stringify(day) !==
              JSON.stringify(itinerary.days.find((old) => old.id === day.id)),
          )
          .map((day) => day.id),
      );
      const id = tripId || crypto.randomUUID();
      setTripId(id);
      persist(next, chat, id);
    } catch (error) {
      toast(error instanceof Error ? error.message : "That change couldn't be made.");
    }
  };
  const send = (raw: string, voice = false) => {
    const text = raw.trim();
    if (!text) return;
    stopSpeaking();
    abort.current?.abort();
    generation.current += 1;
    const turn = generation.current;
    const controller = new AbortController();
    abort.current = controller;
    const nextChat: Chat[] = [...chat, { id: crypto.randomUUID(), role: "user", text }];
    const id = tripId || crypto.randomUUID();
    setTripId(id);
    setChat(nextChat);
    setPending(true);
    setStreaming("");
    let spoken = "";
    requestTurn(
      itinerary,
      text,
      chat,
      voice,
      controller.signal,
      (reply) => {
        if (generation.current === turn) setStreaming(reply);
      },
      (result) => {
        if (generation.current !== turn) return;
        const next = applyPatch(itinerary, result.patch);
        const messages: Chat[] = [
          ...nextChat,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            text: `${result.reply}${result.questions.length ? `\n${result.questions[0]}` : ""}`,
          },
        ];
        spoken = `${result.reply} ${result.questions.join(" ")}`;
        setChat(messages);
        setStreaming("");
        if (result.patch.length) {
          setBefore(itinerary);
          setItinerary(next);
          setSummary(result.summary || "Your itinerary has been updated.");
          setSaved(false);
          setChanged(
            next.days
              .filter(
                (day) =>
                  JSON.stringify(day) !==
                  JSON.stringify(itinerary.days.find((old) => old.id === day.id)),
              )
              .map((day) => day.id),
          );
        }
        if (result.transport.length || result.stays.length || result.highlights.length)
          setSuggestions(result);
        persist(next, messages, id);
      },
      (encoded) => {
        if (generation.current === turn && voice) speak(spoken, encoded);
      },
    )
      .catch((error: unknown) => {
        if (generation.current !== turn || (error instanceof Error && error.name === "AbortError"))
          return;
        setStreaming("");
        setChat((messages) => [
          ...messages,
          {
            id: crypto.randomUUID(),
            role: "notice",
            text: error instanceof Error ? error.message : "I couldn't reply just now.",
          },
        ]);
      })
      .finally(() => {
        if (generation.current === turn) setPending(false);
      });
  };
  const reset = (trip?: SavedTrip) => {
    stopSpeaking();
    abort.current?.abort();
    generation.current += 1;
    setTripId(trip?.id ?? crypto.randomUUID());
    setItinerary(trip?.itinerary ?? emptyItinerary());
    setChat(trip?.chat ?? []);
    setSuggestions(null);
    setBefore(null);
    setSummary("");
    setChanged([]);
    setSaved(!!trip);
    setPending(false);
    setStreaming("");
  };
  const undo = () => {
    if (!before) return;
    setItinerary(before);
    setBefore(null);
    setSummary("Last change undone.");
    setChanged([]);
    setSaved(false);
    persist(before, chat, tripId);
  };
  return (
    <PlannerContext.Provider
      value={{
        itinerary,
        chat,
        user,
        ready,
        pending,
        streaming,
        suggestions,
        summary,
        changed,
        canUndo: !!before,
        saved,
        saving: saver.isPending,
        send,
        change,
        undo,
        newTrip: () => reset(),
        openTrip: reset,
        stopSpeaking,
        save: () => {
          if (!user) {
            toast("Sign in with your email to save this trip.");
            return;
          }
          const id = tripId || crypto.randomUUID();
          setTripId(id);
          persist(itinerary, chat, id);
        },
      }}
    >
      {children}
    </PlannerContext.Provider>
  );
}
