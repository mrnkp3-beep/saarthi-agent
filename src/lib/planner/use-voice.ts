import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { usePlanner } from "@/components/planner/PlannerProvider";

export function useVoice() {
  const { sendAudio, interrupt } = usePlanner();
  const sendLatest = useRef(sendAudio);
  useEffect(() => {
    sendLatest.current = sendAudio;
  }, [sendAudio]);
  const [listening, setListening] = useState(false);
  const [starting, setStarting] = useState(false);
  const active = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const held = useRef(false);
  const session = useRef(0);
  useEffect(
    () => () => {
      session.current += 1;
      held.current = false;
      if (active.current?.state === "recording") active.current.stop();
      stream.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );
  const start = () => {
    if (held.current || active.current) return;
    interrupt();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast("Audio recording isn't available in this browser. Use the keyboard instead.");
      return;
    }
    held.current = true;
    session.current += 1;
    const currentSession = session.current;
    setStarting(true);
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((microphone) => {
        if (!held.current || currentSession !== session.current) {
          microphone.getTracks().forEach((track) => track.stop());
          return;
        }
        stream.current = microphone;
        const mimeType = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((type) =>
          MediaRecorder.isTypeSupported(type),
        );
        const recorder = new MediaRecorder(microphone, mimeType ? { mimeType } : {});
        active.current = recorder;
        const chunks: Blob[] = [];
        let failed = false;
        recorder.addEventListener("dataavailable", (event) => {
          if (event.data.size) chunks.push(event.data);
        });
        recorder.addEventListener("error", () => {
          failed = true;
          held.current = false;
          setListening(false);
          microphone.getTracks().forEach((track) => track.stop());
          active.current = null;
          toast("The recording failed. Please hold to speak again or type instead.");
        });
        recorder.addEventListener("stop", () => {
          microphone.getTracks().forEach((track) => track.stop());
          if (currentSession !== session.current) return;
          active.current = null;
          stream.current = null;
          held.current = false;
          setListening(false);
          if (failed) return;
          const recording = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
          if (!recording.size) toast("I didn't catch any audio. Hold the button while speaking.");
          else if (recording.size > 8 * 1024 * 1024)
            toast("That recording is too long. Please try a shorter message.");
          else sendLatest.current(recording);
        });
        recorder.start();
        setStarting(false);
        setListening(true);
      })
      .catch((error: unknown) => {
        if (currentSession !== session.current) return;
        held.current = false;
        setStarting(false);
        setListening(false);
        active.current = null;
        stream.current?.getTracks().forEach((track) => track.stop());
        stream.current = null;
        toast(
          error instanceof Error && error.name === "NotAllowedError"
            ? "Allow microphone access, then hold to speak again."
            : "The microphone couldn't start. Try again or use the keyboard.",
        );
      });
  };
  const stop = () => {
    held.current = false;
    setStarting(false);
    setListening(false);
    if (active.current?.state === "recording") active.current.stop();
    else if (!active.current) session.current += 1;
  };
  return { listening, starting, start, stop };
}
