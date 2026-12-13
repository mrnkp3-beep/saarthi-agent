<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs Oxlint with the rules in `oxlint.config.ts`.
Run it after changing code and fix each finding in the code: do not disable a
rule, add an ignore or add a cast. Fix type errors first.

Common findings:

- Unhandled promise: `await` it, return it or give it a `.catch()`. Use `void`
  only when a failure needs no handling.
- `as` cast: check the value instead.
- `sort()` or `reverse()`: use `toSorted()` or `toReversed()`.
- Impure render: read the clock, random values and refs in an effect or a
  handler.
- Component defined inside a component: move it to module level.
- File over 600 lines: move a component, hook or helper into its own file.

## Saarthi architecture

- `src/lib/planner/itinerary.ts` defines the single itinerary object and validates/applyPatch operations atomically, preserving IDs and unscheduled spots. Why: small spoken changes must not replace the whole plan.
- The UI lives in `src/components/planner`; `PlannerProvider` owns the open trip, chat, Undo snapshot and affected-card IDs. Why: chat and itinerary must update together. `/` is Plan (the conversation), `/itineraries` and `/my-trips` list trips through `TripLibrary`, split by `tripStatus` in `bookings.ts` (anything paid means My Trips), `/companion` is help, `/trip` is the open trip with URL day filters and a legacy booking view, `/assistant` redirects to `/`. `BottomNav` and the header's `YouSheet` are the only navigation chrome; fixed bars sit above the nav.
- Trip persistence uses `src/lib/planner/trips.functions.ts`, with requireSupabaseAuth and owner-scoped RLS, one JSON itinerary and chat per trips row. Why: each owner sees only their trips.
- `/api/turn` delegates to `src/lib/planner/turn.server.ts`; secret reads occur only in the handler. It streams prose but applies no operations until the complete response passes the schema and applyPatch. Why: partial model output must never corrupt a trip.
- The owner chose Sarvam for chat, speech-to-text and TTS. The browser records a clip and `/api/turn` transcribes it with automatic language detection; `speech.server.ts` synthesises replies; browser speech synthesis is only the fallback. Why: browser recognition was locked to one language.
- `src/lib/planner/languages.ts` is the single list of supported language codes, script detection and fixed UI strings; the reply language is stored on the itinerary. Why: prompt, TTS and intake must agree on one language per turn.
- `src/lib/planner/bookings.ts` owns demo offers, totals and confirmation; offers live in `itinerary.bookings` and change only through the `set_bookings` operation from the UI, never from model patches. The model may only propose offers or name IDs to open at checkout. Why: checkout is a simulation and a model reply must never mark anything paid.
- The places catalogue is optional photo enrichment, not a restriction on model output. Search sources and unavailable search state must be visible. Why: the owner now permits any place in India but unverified details must stay honest.
- `src/lib/planner/concierge.ts` derives the concierge card for a stage from the itinerary, its dates and kept bookings, with its own fixed strings per language; no model call and nothing stored. Help buttons send an ordinary chat turn. Why: advice must appear instantly and stay in step with the plan.
- Trip intake (`intake.ts`) runs before model planning, asking one missing detail a turn in `intakeSteps` order from one all-language table; any reply to a question counts as its answer; tap answers are in `intake-chips.ts`. Why: no guessed plans, and per-language answer patterns looped.
- A new trip's chat starts with the destination question; `advise` in `turn.server.ts` only prefixes an estimate to a fixed question. Why: intake must work without the model.
- `preference.ts` gives the opening language (You, else phone); the open trip's language wins. `cities.ts` finds the nearest big city offline. Why: nothing external runs before the first message.

- Plan renders chat and one trip summary only; travel suggestions belong in the itinerary overview, and the trip has one day-navigation row with a booking action, not nested section tabs. Why: planning must stay conversational without hiding existing demo checkout.
- `src/lib/planner/threads.ts` archives the conversation being left; `newTrip` and `openTrip` both go through `reset`, and Plan's `RecentChats` merges those session threads with saved trips. Why: a new trip must never build on another trip's chat.
- `/trip` takes its back link, bottom-tab highlight and `tab=bookings` view from `tripStatus`: anything paid shows `TripPasses` and returns to My Trips. Why: a booked trip must not read as an itinerary sub-page.
- Copy that rotates on a timer uses `useRotation` with a visible pause button and the `ticker-fade` utility. Language and spoken-reply settings live only in `YouSheet`. Why: duplicate controls cluttered Plan.
- `/trip` renders the one payment sheet (`TripCheckout`); other screens only set `checkoutIds`. Why: the success screen must survive the itinerary-to-passes switch.
- `placeOffers` in `bookings.ts` alone decides where an offer shows in the day plan. Why: offers carry no item ID.
- `src/lib/planner/guest.ts` keeps a guest's trips in device storage once `worthKeeping` (a day plan or anything paid); `PlannerProvider.persist` writes there without a user and uploads them all on sign-in. Queued cloud saves are superseded per trip ID only. Why: a paid trip vanished after New trip, a reload, or opening another trip mid-save.
- `EmailSignIn` in `YouSheet.tsx` is the only sign-in form; prompts pass their own title, text and landing path. Why: one magic-link flow, no second auth UI.
