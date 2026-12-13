import type { Chat, Itinerary } from "./itinerary";

export type Thread = { id: string; itinerary: Itinerary; chat: Chat[] };

/** Leaving a conversation keeps it as its own thread, newest first, so a new trip never builds on an old chat. */
export function archiveThread(threads: Thread[], current: Thread): Thread[] {
  if (!current.id || !current.chat.some((entry) => entry.role === "user")) return threads;
  return [current, ...threads.filter((thread) => thread.id !== current.id)];
}

/** Saved trips and this session's conversations as one list without repeats, leaving out the open one. */
export function recentThreads(session: Thread[], saved: Thread[], openId: string): Thread[] {
  const seen = new Set([openId]);
  return [...session, ...saved].filter((thread) => {
    if (seen.has(thread.id)) return false;
    seen.add(thread.id);
    return true;
  });
}

export function threadTitle(thread: Thread): string {
  if (thread.itinerary.days.length) return thread.itinerary.title;
  const first = thread.chat.find((entry) => entry.role === "user")?.text.trim() ?? "";
  return first.length > 60 ? `${first.slice(0, 57)}…` : first || "New conversation";
}
