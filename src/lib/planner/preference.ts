import { useSyncExternalStore } from "react";
import { languageSchema, type Language } from "./languages";

const key = "saarthi-language";
const listeners = new Set<() => void>();
const codes: Record<string, Language> = {
  hi: "hi-IN", gu: "gu-IN", mr: "mr-IN", bn: "bn-IN", ta: "ta-IN", te: "te-IN",
  kn: "kn-IN", ml: "ml-IN", pa: "pa-IN", or: "od-IN", od: "od-IN",
};

/** The phone's first language when it is a supported Indian language; English and others give null. */
export function fromLocales(locales: readonly string[]): Language | null {
  const first = locales[0]?.toLowerCase().split("-")[0] ?? "";
  return codes[first] ?? null;
}

function read(): Language | null {
  try {
    const saved = languageSchema.safeParse(localStorage.getItem(key));
    if (saved.success) return saved.data;
  } catch {
    // Storage can be blocked; the phone's language still applies.
  }
  return fromLocales(navigator.languages);
}

/** Remembers the language chosen in You on this device. */
export function savePreference(language: Language) {
  try {
    localStorage.setItem(key, language);
  } catch {
    // Without storage the choice lasts for this visit's open trip only.
  }
  for (const listener of listeners) listener();
}

/** The language Saarthi opens in: the one chosen in You, else the phone's, else null. */
export function usePreferredLanguage(): Language | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => null,
  );
}
