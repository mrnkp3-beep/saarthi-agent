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
import { detectLanguage, type Language } from "@/lib/planner/languages";
import { preselect } from "@/lib/planner/bookings";
import { intakeQuestion } from "@/lib/planner/intake";
import { savePreference, usePreferredLanguage } from "@/lib/planner/preference";
import { requestTurn } from "@/lib/planner/turn";
import { archiveThread, type Thread } from "@/lib/planner/threads";
import { keepGuestTrip, readGuestTrips, worthKeeping, writeGuestTrips } from "@/lib/planner/guest";

type SavedTrip = Thread;
type PlannerValue = {
  itinerary: Itinerary;
  tripId: string;
  chat: Chat[];
  /** Conversations left during this visit, newest first. */
  threads: Thread[];
  /** Trips a guest planned or paid for, kept on this device until they sign in. */
  guestTrips: Thread[];
  /** The "save your plan" prompt, until the guest chooses to continue without signing in. */
  nudge: boolean;
  dismissNudge: () => void;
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
  send: (text: string | Blob, voice?: boolean) => void;
  language: Language;
  /** The language chosen in You or set on the phone; null when neither names a supported one. */
  preferred: Language | null;
  setLanguage: (language: Language) => void;
  audioEnabled: boolean;
  setAudioEnabled: (enabled: boolean) => void;
  speaking: boolean;
  readAloud: (text: string) => void;
  checkoutIds: string[];
  setCheckoutIds: (ids: string[]) => void;
  change: (patch: Operation[], summary: string) => void;
  undo: () => void;
  newTrip: () => void;
  openTrip: (trip: SavedTrip) => void;
  save: () => void;
  stopSpeaking: () => void;
  interrupt: () => void;
};
const PlannerContext = createContext<PlannerValue | null>(null);
export function usePlanner() {
  const value = useContext(PlannerContext);
  if (!value) throw new Error("PlannerProvider is missing");
  return value;
}
export function PlannerProvider({ children }: { children: ReactNode }) {
  const [itinerary, setItinerary] = useState<Itinerary>(emptyItinerary);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [checkoutIds, setCheckoutIds] = useState<string[]>([]);
  const preferred = usePreferredLanguage();
  const language = itinerary.language ?? preferred ?? "en-IN";
  const [tripId, setTripId] = useState("");
  const [chat, setChat] = useState<Chat[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [guestTrips, setGuestTrips] = useState<Thread[]>([]);
  const [nudge, setNudge] = useState(true);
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
  const speechAllowed = useRef(false);
  const saveQueue = useRef(Promise.resolve(true));
  const saveVersion = useRef(0);
  const account = useRef(0);
  const latest = useRef(new Map<string, number>());
  const openId = useRef("");
  const moving = useRef(false);
  const upload = useServerFn(saveTrip);
  const open = (id: string) => {
    openId.current = id;
    setTripId(id);
  };
  const queryClient = useQueryClient();
  const saver = useMutation({
    mutationFn: useServerFn(saveTrip),
    onSuccess: async () => {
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
          generation.current += 1;
          account.current += 1;
          speechAllowed.current = false;
          audio.current?.pause();
          window.speechSynthesis?.cancel();
          setPending(false);
          setStreaming("");
          setItinerary(emptyItinerary());
          setChat([]);
          setThreads([]);
          open("");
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
  useEffect(() => {
    setGuestTrips(readGuestTrips());
  }, []);
  const userId = user?.id;
  // Signing in moves everything kept on this device into the account, so nothing planned or paid as a guest is lost.
  useEffect(() => {
    const local = readGuestTrips();
    if (!userId || !local.length || moving.current) return;
    moving.current = true;
    Promise.allSettled(local.map((trip) => upload({ data: trip })))
      .then(async (results) => {
        const moved = new Set(
          local.filter((_, index) => results[index]?.status === "fulfilled").map((trip) => trip.id),
        );
        const left = readGuestTrips().filter((trip) => !moved.has(trip.id));
        writeGuestTrips(left);
        setGuestTrips(left);
        if (moved.has(openId.current)) setSaved(true);
        if (moved.size) toast("Your trips are now saved to your account.");
        if (left.length) toast("Some trips couldn't be saved yet. They are still on this phone.");
        await queryClient.invalidateQueries({ queryKey: ["trips"] });
      })
      .catch(() => toast("Your trips couldn't be refreshed."))
      .finally(() => {
        moving.current = false;
      });
  }, [userId, upload, queryClient]);
  const stopSpeaking = () => {
    speechAllowed.current = false;
    setSpeaking(false);
    audio.current?.pause();
    audio.current = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  };
  const speak = (text: string, encoded: string | null, spokenLanguage: Language = language) => {
    if (!speechAllowed.current) return;
    const fallback = () => {
      if (speechAllowed.current && "speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = spokenLanguage;
        utterance.addEventListener("start", () => setSpeaking(true));
        utterance.addEventListener("end", () => setSpeaking(false));
        utterance.addEventListener("error", () => setSpeaking(false));
        window.speechSynthesis.speak(utterance);
      }
    };
    if (!encoded) {
      fallback();
      return;
    }
    const player = new Audio(`data:audio/wav;base64,${encoded}`);
    player.addEventListener("play", () => setSpeaking(true));
    player.addEventListener("ended", () => setSpeaking(false));
    player.addEventListener("pause", () => setSpeaking(false));
    audio.current = player;
    player.play().catch(fallback);
  };
  const persist = (next: Itinerary, messages: Chat[], id: string) => {
    if (!worthKeeping(next)) return;
    if (!user) {
      const kept = keepGuestTrip(readGuestTrips(), { id, itinerary: next, chat: messages });
      writeGuestTrips(kept);
      setGuestTrips(kept);
      return;
    }
    saveVersion.current += 1;
    const version = saveVersion.current;
    const signedIn = account.current;
    latest.current.set(id, version);
    // Only a newer save of the same trip replaces this one; opening another trip must not drop it.
    const current = () => latest.current.get(id) === version && signedIn === account.current;
    saveQueue.current = saveQueue.current.then(async () => {
      if (!current()) return false;
      try {
        await saver.mutateAsync({ data: { id, itinerary: next, chat: messages.slice(-100) } });
        if (current() && openId.current === id) setSaved(true);
        return true;
      } catch {
        return false;
      }
    });
  };
  const interrupt = () => {
    stopSpeaking();
    abort.current?.abort();
    generation.current += 1;
    setPending(false);
    setStreaming("");
  };
  const change = (patch: Operation[], description: string) => {
    try {
      const next = applyPatch(itinerary, patch);
      interrupt();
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
      open(id);
      persist(next, chat, id);
    } catch (error) {
      toast(error instanceof Error ? error.message : "That change couldn't be made.");
    }
  };
  const send = (raw: string | Blob, voice = false) => {
    const text = typeof raw === "string" ? raw.trim() : raw;
    if (typeof text === "string" && !text) return;
    const wantsAudio = voice || audioEnabled;
    stopSpeaking();
    speechAllowed.current = wantsAudio;
    abort.current?.abort();
    generation.current += 1;
    const turn = generation.current;
    const controller = new AbortController();
    abort.current = controller;
    const messageId = crypto.randomUUID();
    // Saarthi opens every new trip, so its first question is part of the conversation.
    const base: Chat[] =
      chat.length || itinerary.days.length
        ? chat
        : [
            {
              id: crypto.randomUUID(),
              role: "assistant",
              text: intakeQuestion("destination", typeof text === "string" ? text : "", language),
            },
          ];
    // A voice note joins the conversation only once its words are known, so nothing unsaid is ever kept.
    let nextChat: Chat[] =
      typeof text === "string" ? [...base, { id: messageId, role: "user", text }] : base;
    const id = tripId || crypto.randomUUID();
    open(id);
    setChat(nextChat);
    setPending(true);
    setStreaming("");
    let spoken = "";
    let spokenLanguage = language;
    requestTurn(
      itinerary,
      text,
      base,
      wantsAudio,
      controller.signal,
      (reply) => {
        if (generation.current === turn) setStreaming(reply);
      },
      (result) => {
        if (generation.current !== turn) return;
        let next = applyPatch(itinerary, result.patch);
        spokenLanguage = result.language;
        next.language = result.language;
        if (result.bookingOptions.length && !next.bookings?.length)
          next.bookings = preselect(result.bookingOptions);
        if (result.bookingAction) {
          const ids = result.bookingAction.ids;
          const valid =
            ids.length > 0 &&
            ids.every((id) =>
              next.bookings?.some((offer) => offer.id === id && offer.status === "selected"),
            );
          if (valid && result.bookingAction.type === "checkout") setCheckoutIds(ids);
          else if (valid && result.bookingAction.type === "skip")
            next = {
              ...next,
              bookings:
                next.bookings?.map((offer) =>
                  ids.includes(offer.id) ? { ...offer, status: "skipped" } : offer,
                ) ?? [],
            };
          else toast("Choose the demo item you want to book below.");
        }
        setItinerary(next);
        const messages: Chat[] = [
          ...nextChat,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            text: `${result.reply}${result.questions.length ? `\n${result.questions[0]}` : ""}`.trim(),
          },
        ];
        spoken = `${result.reply} ${result.questions.join(" ")}`;
        setChat(messages);
        setStreaming("");
        setPending(false);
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
        if (generation.current === turn && wantsAudio) speak(spoken, encoded, spokenLanguage);
      },
      language,
      (transcript) => {
        if (generation.current !== turn || typeof text === "string" || !transcript.trim()) return;
        nextChat = [...base, { id: messageId, role: "user", text: transcript }];
        setChat(nextChat);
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
    setThreads((list) => archiveThread(list, { id: tripId, itinerary, chat }));
    open(trip?.id ?? crypto.randomUUID());
    setItinerary(trip?.itinerary ?? emptyItinerary());
    setChat(trip?.chat ?? []);
    setSuggestions(null);
    setCheckoutIds([]);
    setBefore(null);
    setSummary("");
    setChanged([]);
    setSaved(!!trip);
    setPending(false);
    setStreaming("");
  };
  const undo = () => {
    if (!before) return;
    interrupt();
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
        tripId,
        language,
        preferred,
        setLanguage: (value) => {
          savePreference(value);
          if (itinerary.language || chat.length || itinerary.days.length)
            change([{ op: "set_details", changes: { language: value } }], "Reply language updated.");
        },
        audioEnabled,
        setAudioEnabled,
        speaking,
        checkoutIds,
        setCheckoutIds,
        readAloud: (text) => {
          stopSpeaking();
          speechAllowed.current = true;
          const controller = new AbortController();
          abort.current = controller;
          const current = ++generation.current;
          requestTurn(
            itinerary,
            text.slice(0, 2500),
            [],
            true,
            controller.signal,
            () => {},
            () => {},
            (encoded) => {
              if (generation.current === current)
                speak(text, encoded, detectLanguage(text, language));
            },
            language,
            () => {},
            true,
          ).catch(() => {
            if (generation.current === current) speak(text, null);
          });
        },
        chat,
        threads,
        guestTrips,
        nudge,
        dismissNudge: () => setNudge(false),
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
        interrupt,
        save: () => {
          if (!user) {
            toast("Sign in with your email to save this trip.");
            return;
          }
          const id = tripId || crypto.randomUUID();
          open(id);
          persist(itinerary, chat, id);
        },
      }}
    >
      {children}
    </PlannerContext.Provider>
  );
}
