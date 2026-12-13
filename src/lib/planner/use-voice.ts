import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { usePlanner } from "@/components/planner/PlannerProvider";

/** Hold to record, slide away to cancel; on release the clip goes to the server, which transcribes it in whichever language was spoken. */
export function useVoice() {
  const { send, interrupt } = usePlanner();
  const latest = useRef(send);
  useEffect(() => {
    latest.current = send;
  }, [send]);
  const [listening, setListening] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const held = useRef(false);
  const starting = useRef(false);
  const discard = useRef(false);
  useEffect(
    () => () => {
      held.current = false;
      discard.current = true;
      if (recorder.current?.state === "recording") recorder.current.stop();
    },
    [],
  );
  const start = () => {
    if (held.current || starting.current) return;
    interrupt();
    if (!navigator.mediaDevices?.getUserMedia || !("MediaRecorder" in window)) {
      toast("Audio recording isn't available here. Use the keyboard instead.");
      return;
    }
    held.current = true;
    starting.current = true;
    discard.current = false;
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((media) => {
        starting.current = false;
        const release = () => media.getTracks().forEach((track) => track.stop());
        if (!held.current) {
          release();
          if (!discard.current) toast("Keep holding while you speak, then release to send.");
          return;
        }
        const mimeType = ["audio/webm;codecs=opus", "audio/mp4"].find((type) =>
          MediaRecorder.isTypeSupported(type),
        );
        const active = new MediaRecorder(media, mimeType ? { mimeType } : {});
        recorder.current = active;
        const chunks: Blob[] = [];
        active.addEventListener("dataavailable", (event) => {
          if (event.data.size) chunks.push(event.data);
        });
        active.addEventListener("error", () => {
          discard.current = true;
          toast("The recording failed. Please try again.");
        });
        active.addEventListener("stop", () => {
          release();
          recorder.current = null;
          setListening(false);
          if (discard.current) return;
          const clip = new Blob(chunks, { type: active.mimeType });
          if (clip.size && clip.size <= 8 * 1024 * 1024) latest.current(clip, true);
          else toast("I didn't catch that. Hold, speak for a moment, then release.");
        });
        active.start();
        setListening(true);
      })
      .catch(() => {
        starting.current = false;
        held.current = false;
        setListening(false);
        toast("Allow microphone access to speak to Saarthi.");
      });
  };
  const stop = () => {
    held.current = false;
    if (recorder.current?.state === "recording") recorder.current.stop();
  };
  /** Ends the recording without sending it, as when the finger slides away. */
  const cancel = () => {
    held.current = false;
    discard.current = true;
    if (recorder.current?.state === "recording") recorder.current.stop();
  };
  return { listening, start, stop, cancel };
}
