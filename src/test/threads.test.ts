import { describe, expect, it } from "vitest";
import { emptyItinerary } from "@/lib/planner/itinerary";
import { archiveThread, recentThreads, threadTitle, type Thread } from "@/lib/planner/threads";

const thread = (id: string, text: string): Thread => ({
  id,
  itinerary: emptyItinerary(),
  chat: text ? [{ id: `${id}-1`, role: "user", text }] : [],
});

describe("each trip keeps its own conversation", () => {
  it("keeps the conversation being left as its own thread, newest first", () => {
    const list = archiveThread([thread("goa", "Goa in March")], thread("shirdi", "Shirdi by bus"));
    expect(list.map((entry) => entry.id)).toEqual(["shirdi", "goa"]);
    expect(list[1]?.chat[0]?.text).toBe("Goa in March");
  });
  it("updates a conversation that was reopened instead of listing it twice", () => {
    const list = archiveThread([thread("goa", "Goa in March")], thread("goa", "Goa in April"));
    expect(list).toHaveLength(1);
    expect(list[0]?.chat[0]?.text).toBe("Goa in April");
  });
  it("does not keep a conversation nobody wrote in", () => {
    expect(archiveThread([], thread("empty", ""))).toEqual([]);
  });
  it("lists recent chats once each and leaves out the open one", () => {
    const list = recentThreads(
      [thread("goa", "Goa in April")],
      [thread("goa", "Goa in March"), thread("open", "Coorg"), thread("shirdi", "Shirdi by bus")],
      "open",
    );
    expect(list.map((entry) => entry.id)).toEqual(["goa", "shirdi"]);
    expect(list[0]?.chat[0]?.text).toBe("Goa in April");
  });
  it("never lists a chat the traveller said nothing in", () => {
    const silent: Thread = {
      id: "silent",
      itinerary: emptyItinerary(),
      chat: [{ id: "q", role: "assistant", text: "Where would you like to travel?" }],
    };
    expect(archiveThread([], silent)).toEqual([]);
    expect(recentThreads([silent], [silent, thread("goa", "Goa")], "").map((t) => t.id)).toEqual([
      "goa",
    ]);
  });
  it("names a chat with no plan yet after its first message", () => {
    expect(threadTitle(thread("goa", "Goa in March"))).toBe("Goa in March");
  });
});
