import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { usePlanner } from "@/components/planner/PlannerProvider";

type RecognitionEvent = {
  results: {
    length: number;
    [index: number]:
      { isFinal: boolean; [index: number]: { transcript: string } | undefined } | undefined;
  };
};
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  addEventListener: (name: "error", listener: (event: { error: string }) => void) => void;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
declare global {
  interface Window {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  }
}
export function useVoice() {
  const { send, interrupt } = usePlanner();
  const sendLatest = useRef(send);
  useEffect(() => {
    sendLatest.current = send;
  }, [send]);
  const [listening, setListening] = useState(false);
  const [words, setWords] = useState("");
  const active = useRef<Recognition | null>(null);
  const held = useRef(false);
  const transcript = useRef("");
  const failed = useRef(false);
  useEffect(
    () => () => {
      if (active.current) {
        active.current.onend = null;
        active.current.abort();
      }
    },
    [],
  );
  const start = () => {
    if (held.current) return;
    interrupt();
    const Constructor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Constructor) {
      toast(
        "Voice recognition isn't available in this browser. Try Chrome or Safari, or use the keyboard.",
      );
      return;
    }
    const recognition = new Constructor();
    active.current = recognition;
    held.current = true;
    transcript.current = "";
    failed.current = false;
    setWords("");
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let text = "";
      for (let index = 0; index < event.results.length; index += 1)
        text += `${event.results[index]?.[0]?.transcript ?? ""} `;
      transcript.current = text.trim();
      setWords(text.trim());
    };
    recognition.addEventListener("error", (event) => {
      failed.current = true;
      held.current = false;
      setListening(false);
      toast(
        event.error === "not-allowed"
          ? "Allow microphone access to speak to Safar."
          : "I couldn't hear that. Hold to speak again or type instead.",
      );
    });
    recognition.onend = () => {
      held.current = false;
      setListening(false);
      active.current = null;
      if (!failed.current && transcript.current.trim())
        sendLatest.current(transcript.current, true);
      else if (!failed.current) toast("I didn't catch any words. Hold the button while speaking.");
      setWords("");
    };
    try {
      recognition.start();
      setListening(true);
    } catch {
      held.current = false;
      failed.current = true;
      setListening(false);
      toast("The microphone couldn't start. Try again or use the keyboard.");
    }
  };
  const stop = () => {
    held.current = false;
    active.current?.stop();
  };
  return { listening, words, start, stop };
}
