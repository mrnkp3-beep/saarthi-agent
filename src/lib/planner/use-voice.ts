import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { usePlanner } from "@/components/planner/PlannerProvider";
export function useVoice() {
  const { send, interrupt } = usePlanner();
  const latest = useRef(send);
  useEffect(() => { latest.current = send; }, [send]);
  const [listening, setListening] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const held = useRef(false);
  const starting = useRef(false);
  useEffect(() => () => {
    held.current = false;
    if (recorder.current?.state === "recording") { recorder.current.onstop = null; recorder.current.stop(); }
    stream.current?.getTracks().forEach((track) => track.stop());
  }, []);
  const start = () => {
    if (held.current || starting.current) return;
    interrupt(); held.current = true; starting.current = true;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      held.current = false; starting.current = false;
      toast("Audio recording isn't available here. Use the keyboard instead."); return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then((media) => {
      starting.current = false;
      if (!held.current) { media.getTracks().forEach((track) => track.stop()); return; }
      stream.current = media;
      const mimeType = ["audio/webm;codecs=opus", "audio/mp4"].find((type) => MediaRecorder.isTypeSupported(type));
      const active = new MediaRecorder(media, mimeType ? { mimeType } : {});
      recorder.current = active;
      const chunks: Blob[] = [];
      active.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      active.onerror = () => { toast("The recording failed. Please try again."); held.current = false; setListening(false); media.getTracks().forEach((track) => track.stop()); };
      active.onstop = () => {
        media.getTracks().forEach((track) => track.stop()); stream.current = null; setListening(false);
        const clip = new Blob(chunks, { type: active.mimeType });
        if (clip.size && clip.size <= 8 * 1024 * 1024) latest.current(clip, true);
        else toast("Try a shorter recording, or type your message.");
      };
      active.start(); setListening(true);
    }).catch(() => { starting.current = false; held.current = false; setListening(false); toast("Allow microphone access to speak to Safar."); });
  };
  const stop = () => { held.current = false; if (recorder.current?.state === "recording") recorder.current.stop(); };
  return { listening, words: "", start, stop };
}
