# Saarthi Architecture

This document describes the implementation in this repository, not a promise of production readiness. Model identifiers and integration behavior below were checked against the source; deployed credentials, live database policies and email delivery were not revalidated for this documentation change.

## 1. What the app does — three sentences

Saarthi is a voice-first travel-planning web app for destinations in India, with guided intake and support for English plus ten Indian languages. Travellers create and edit day-by-day itineraries, keep guest trips on their device or save them to an account, and try simulated bookings and UPI checkout. Companion provides itinerary-derived advice and links to a human helpline through phone and WhatsApp, but the app does not sell real tickets or collect money.

## 2. User flow

1. **Arrive at Plan (`/`).** The welcome screen has a greeting, rotating multilingual introduction, recent conversations and a primary hold-to-speak control. Keyboard input is one tap away.
2. **Choose an opening language.** The app uses the language saved in You, then a supported device language, otherwise its default opening. The open trip's language takes precedence during a conversation. Transcript script and explicit language requests help choose subsequent replies; this is heuristic, not a universally reliable language classifier.
3. **Answer intake one detail at a time.** The order is destination, departure city, travellers, trip reason, duration, dates and budget. Tap chips and spoken/text answers are supported. Departure can use a saved Home city or browser geolocation mapped to the nearest city in a small offline list; this is not address-level reverse geocoding.
4. **Receive a plan.** Intake questions are deterministic local rules on the server; optional duration/budget advice uses Sarvam. After intake, Sarvam receives the current itinerary, bounded conversation history and any available search snippets, then returns prose and structured patch operations.
5. **Inspect and edit the itinerary (`/trip`).** The UI shows day plans, unscheduled ideas and sample travel offers. Further requests patch the existing itinerary rather than blindly replacing it. Validated changes provide a summary and an Undo snapshot.
6. **Keep or save the trip.** Guests' day plans and trips with demo-confirmed bookings are saved in browser storage. A non-blocking post-plan email sign-in card offers account storage; users can continue as guests. Conversations with user input but no plan remain session-only, and conversations without user input are excluded from recent chats.
7. **Try checkout.** Travellers select transport, accommodation or activities individually or together. The checkout displays a non-payable demo QR and UPI-app choices; an explicit simulation action confirms the selected offers. There is no payment provider callback or real reservation.
8. **View passes (`/my-trips`).** Any demo-confirmed offer makes a trip appear in My Trips, including partly booked trips; unbooked plans appear in Itineraries (`/itineraries`). A post-booking sign-in prompt offers to keep passes in the account. It sends a sign-in link, not tickets as email attachments.
9. **Sign in, optionally.** The shared email form requests a passwordless link. After authentication, the provider attempts to upload guest trips, removes successfully uploaded entries from device storage and retains failed entries. This handoff still requires an end-to-end check with a real email/account.
10. **Use Companion (`/companion`).** It selects the open trip or a stored trip, supports choosing among up to six eligible trips, shows stage-based advice and sends help questions into that trip's planning conversation. Without a trip, general help and contact links remain available.
11. **Return home.** Back and the Plan navigation tab reset the active conversation to the welcome view, archiving eligible conversation input first. This also interrupts the current reply; New trip is available at the bottom of a started conversation.

```text
Browser: voice clip / text + current itinerary
                 |
                 v
           POST /api/turn
                 |
        validate input; read server key
                 |
        Sarvam STT (voice only)
                 |
         deterministic intake
                 |
   optional Serper snippets -> Sarvam chat
                 |
       streamed prose + complete JSON
                 |
    schema validation + dry-run applyPatch
                 |
      result event -> client applies patch
                 |
      +----------+----------+
      |                     |
 guest browser storage   authenticated server functions
                            |
                     Lovable Cloud trips table

Sarvam TTS -> complete base64 audio -> browser playback
                                    -> browser speech fallback
```

## 3. Frontend and runtime stack

- **React 19.2 and TypeScript**, with strict compiler settings.
- **TanStack Start** for full-stack rendering, server functions and server routes; **TanStack Router** for file-based, typed navigation.
- **Vite 8** with `@lovable.dev/vite-tanstack-config`. The configuration includes React, routing, Tailwind and build integration; Nitro's default deployment target is Cloudflare. Published server code targets Workers/workerd rather than a long-lived Node server. No standalone deployment procedure is documented or verified here.
- **TanStack Query** for saved-trip fetching, mutations and cache invalidation; **React Context** for active planning state.
- **Tailwind CSS 4**, Radix-based UI primitives, Lucide icons and Sonner notifications. Figtree and Fraunces are loaded from Google Fonts.
- **Zod 4** for input, itinerary, chat, offer and model-response validation.
- Browser **MediaRecorder**, geolocation, audio playback and speech synthesis; `qrcode` generates demo QR images locally.
- **Vitest**, Testing Library and **Oxlint** for automated checks. A dependency being installed does not mean every feature it supports is used.

### Relevant file structure

```text
ARCHITECTURE.md
package.json / bun.lock / vite.config.ts / tsconfig.json
drizzle/migrations/0000_create_trips.sql   # trips schema and owner policies
src/
  router.tsx / start.ts / server.ts      # router, request setup, SSR wrapper
  styles.css                            # shared visual tokens and styling
  routes/
    __root.tsx                          # root layout, providers and metadata
    index.tsx                           # Plan welcome and conversation
    trip.tsx                            # active day plan and passes view
    itineraries.tsx / my-trips.tsx       # trip libraries
    companion.tsx                       # Companion page
    assistant.tsx                       # legacy redirect to /
    api/turn.ts                         # streaming POST endpoint
  components/planner/
    PlannerProvider.tsx                 # itinerary/chat, Undo, saves and audio
    Assistant.tsx / Composer.tsx        # conversation and voice-first input
    IntakeChips.tsx / IntakeReply.tsx    # guided answers
    ItineraryView.tsx / TravelSuggestions.tsx / InlineOffers.tsx
    BookingPanel.tsx / TripPasses.tsx / DemoQr.tsx
    TripLibrary.tsx / RecentChats.tsx
    Companion.tsx / ConciergeCard.tsx
    YouSheet.tsx / BottomNav.tsx
  lib/planner/
    itinerary.ts                        # canonical schemas and atomic patches
    turn.ts / turn.server.ts            # event client and orchestration
    speech.server.ts                    # Sarvam TTS
    intake.ts / intake-chips.ts          # deterministic questions/translations
    trips.functions.ts                  # authenticated list/upsert operations
    guest.ts / threads.ts               # device trips and session threads
    bookings.ts / concierge.ts          # demo booking and advice rules
    languages.ts / preference.ts / cities.ts / support.ts
    use-voice.ts / use-rotation.ts
  integrations/supabase/                # generated Lovable Cloud clients/auth
  data/places.ts                        # static photo/place catalogue
  components/safar/                     # retained earlier implementation
  lib/safar.functions.ts / safar.server.ts / plan.ts
  test/                                # domain and routing tests
```

The earlier `safar` implementation remains in the repository and restricts its own prompt to a catalogue. The active planner uses `turn.server.ts`, allows any Indian destination and reuses the earlier transcription helper; the legacy code should not be mistaken for the active planner's architecture.

## 4. External services and exact models

| Service / model in source | Exactly what it does | Limits / failure behavior |
| --- | --- | --- |
| Sarvam chat, `sarvam-105b`, `https://api.sarvam.ai/v1/chat/completions` | Generates itinerary edits, conversational prose and sample offers; also supplies optional duration/budget estimates during intake. | No reservation authority or guaranteed factual accuracy. Failed or invalid final responses leave the itinerary unchanged. Main generation has a 150-second request timeout; advice has a 25-second timeout. These are limits, not measured latency guarantees. |
| Sarvam STT, `saaras:v4`, `https://api.sarvam.ai/speech-to-text` | Transcribes uploaded recordings with `language_code=unknown` and `mode=transcribe`. | The helper reads the transcript, not a returned language code. Reply language is inferred from text and preference. Clips are limited to 8 MB; failure asks the user to retry or type. This is recorded-clip input, not live duplex voice. |
| Sarvam TTS, `bulbul:v3`, speaker `shubh`, `https://api.sarvam.ai/text-to-speech` | Synthesizes reply/read-aloud text at 22,050 Hz, returning base64 audio for playback. | Text is truncated to 2,500 characters and the request has a 20-second timeout. Audio is delivered after synthesis, not streamed speech chunks. A null/failed result can fall back to browser speech synthesis, whose voices vary by device. |
| Lovable Cloud database | Stores one JSON itinerary and chat array per `trips` row for authenticated owners. | Server functions list at most 100 trips, newest first, and accept at most 100 chat entries per save. Source migration defines owner-scoped row-level security; deployed policy state was not queried for this document. |
| Lovable Cloud email authentication | Requests passwordless email sign-in links through the generated auth client. | Delivery, redirect allowlists and guest-to-account handoff need a real-account verification. No Google, Apple or Lovable social sign-in is offered by the current email form. |
| Optional Serper, `https://google.serper.dev/search` | Fetches up to five India-oriented organic search results and passes snippets plus source links into planning. | Requires `SERPER_API_KEY`; the roadmap records this connection as pending. Missing/failed search produces an unavailable search state. A `verified` status means sources were returned, not that every generated claim was independently verified. |
| WhatsApp, `https://wa.me/918122357909` | Opens a user-initiated chat with the helpline and prefilled trip title, demo booking status and first confirmed reference when present. | It is a deep link, not a WhatsApp API, gateway, bot, webhook or delivery guarantee. No trip-stage or issue field is automatically included in this link. |
| Telephone, `tel:+918122357909` | Opens the device dialler for the helpline. | No telephony service integration, call routing or staffing guarantee. |
| Google Fonts | Serves Figtree and Fraunces styles/font files. | Requires network access; not an AI or planning service. |
| Wikimedia-hosted images | Supplies externally hosted photos referenced by the static places catalogue. | These are photo enrichment, not live place availability or an unrestricted image search. Remote availability can change. |

No Lovable AI Gateway call is used in the active planning pipeline; Sarvam is called directly. No external reverse-geocoding, maps, live transport, hotel inventory or payment service is wired into that pipeline. Browser geolocation may rely on the device/browser's own location implementation, but the app does not configure a separate location provider.

## 5. Secrets, trust boundaries and data ownership

`SARVAM_API_KEY` is read from the server runtime environment inside request/server-function handlers and passed to server-only helpers. `SERPER_API_KEY` is read inside `handleTurn` when search is attempted. In the hosted project, private keys belong in Project Settings → Secrets; they must never be committed or exposed as `VITE_*` variables. This document intentionally contains no credential values and does not assert which secrets are currently configured.

Keeping provider keys off the browser prevents visitors from extracting reusable credentials from JavaScript or provider requests and spending the owner's quota. The browser calls the app's endpoint, and the server calls Sarvam/Serper with the secret. Public Cloud connection configuration and the publishable key are different: they identify the project and rely on authenticated access plus database policies, not secrecy, to protect private rows.

Trip server functions use `requireSupabaseAuth` (the generated implementation name), validate token claims and construct a user-scoped Cloud client. `saveTrip` assigns the authenticated user ID rather than trusting a user ID in the submitted body. The migration defines SELECT/INSERT/UPDATE/DELETE policies tied to `auth.uid()`; this is source-level evidence, not a fresh live security audit.

The guest planning endpoint deliberately does not require account sign-in. It rejects requests explicitly marked cross-site and validates payloads, but that header check is not strong authentication for arbitrary non-browser callers. Provider keys being hidden does not by itself prevent endpoint quota abuse; a production launch needs appropriate platform-level abuse protection and a security review. The endpoint uses the submitted itinerary and does not fetch another user's stored trip.

Model output is untrusted. Only prose is streamed early; final JSON must pass the turn schema and a dry-run `applyPatch` before a result event is emitted. The client applies the accepted patch; partial operations are not applied. Model `set_bookings` operations are rejected, and returned offers are forced to unconfirmed sample status. Schema validation protects structure and patch consistency, not real-world truth.

Recordings are sent to Sarvam, and planning requests send itinerary/history content to Sarvam. Search queries can include the user request and trip title. WhatsApp receives prefilled trip details only when the user follows its link. This repository does not establish provider retention/deletion guarantees or a comprehensive privacy/compliance program.

### Persistence is not offline sync

- `saarthi-guest-trips` stores validated guest trips in `localStorage`, with a 30-trip limit and preference for keeping paid demo trips when capacity is reached. Even paid entries cannot all survive if more than 30 are retained.
- `saarthi-language` and `saarthi-home-city` store device preferences, not account-wide settings.
- Browser storage is not encrypted account storage or a backup; clearing site data, private browsing or blocked/full storage can lose it. Storage write failures are swallowed, so a visible trip can remain session-only.
- Authenticated saves are queued per trip and superseded by newer saves of the same trip. Failed signed-in saves do **not** automatically fall back to guest storage; there is no durable offline write queue, merge protocol or multi-device conflict resolution.
- Successful guest uploads remove local copies; unsuccessful uploads remain local. Automatic background retry and concurrent-edit conflict handling are not demonstrated.

## 6. Real versus mocked

**Real integrations and implemented behavior:** browser recording, Sarvam transcription/chat/TTS calls, deterministic intake, schema-checked itinerary edits, local guest persistence, Cloud save/auth code, browser geolocation, stage-derived concierge advice, and phone/WhatsApp deep links. Generated itineraries are genuine model outputs, but not authoritative travel facts. Static catalogue prices, hours and ratings are repository data, not continuously refreshed information.

**Mocked:** booking offers from domain code or model suggestions, prices/availability, UPI-app selection, QR payment representation, payment success, reservation references and travel passes. `demo_confirmed` is application state changed by an explicit UI action; it is not proof of funds transferred or inventory reserved. QR payloads are deliberately non-payable. No airline, railway, hotel or activity provider recognizes these passes.

Companion's stage and tips are derived from dates, itinerary and retained demo bookings. They are not live flight-delay, weather, traffic or disruption alerts, and the application does not monitor the traveller continuously.

## 7. Incomplete work and questions a hiring panel should ask

- **Live search:** optional code exists, but the roadmap leaves Serper connection pending. Search snippets are not a full retrieval/citation verification system.
- **Travel commerce:** no live inventory, real payment authorization, webhook verification, refunds, cancellations or supplier fulfillment.
- **Account validation:** real email-link completion, signed-in save/reload, guest migration and Companion account-trip recovery remain verification tasks in the roadmap. Existing code is not equivalent to an end-to-end production guarantee.
- **Voice validation:** a physical-phone microphone/audible playback check remains open. There is no continuous voice session or slide-up-to-lock recording. Device speech fallback quality varies.
- **Language coverage:** eleven language codes are supported (including English), but some date/budget fields, headings and success copy are English-only. Native-speaker review and exhaustive multilingual quality evaluation are not established.
- **Memory:** incomplete chats survive only the session; Companion excludes stored trips without day plans, even though guest storage can retain a paid-only trip. It is not a general long-term agent memory service.
- **Offline use:** trip data can survive reloads on one device; the app is not an offline-capable PWA and model/search requests still need connectivity.
- **Images/maps/alerts:** photo recognition is not integrated; no interactive map, SMS, push notification or live disruption feed exists.
- **Reliability/security:** no documented load test, model-quality benchmark, service-level objective, comprehensive security audit or provider-retention review. Timeouts differ by integration; the reused STT helper has no explicit request timeout.
- **Legacy code:** the earlier catalogue-constrained planner remains alongside the active patch planner and should be reviewed before expanding scope.

Domain tests cover itinerary patches, intake, bookings, guest storage, conversation filtering, concierge, support links and routing. These are useful correctness checks, not evidence of live supplier integrations or flawless AI output. See `roadmap.md` for outstanding verification work.

## 8. Running locally

Use Bun with the committed lockfile; the project also documents npm-based development. A recent Node release compatible with Vite 8 is needed when running through Node; this repository does not pin a Node version.

```bash
git clone <your-repository-url>
cd <your-repository-directory>
bun install
```

Configure local environment variables using authorized values from the connected project, without committing secrets:

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Public browser connection URL for Lovable Cloud. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public browser publishable key. |
| `SUPABASE_URL` | Server connection URL used by authenticated trip functions. |
| `SUPABASE_PUBLISHABLE_KEY` | Server publishable key; user tokens provide owner identity. |
| `SARVAM_API_KEY` | Private server-only Sarvam credential required for `/api/turn`. |
| `SERPER_API_KEY` | Optional private server-only search credential. |

These environment identifiers are generated-client conventions; they do not require a separate service account outside Lovable Cloud. No service-role key or database password is needed by the active trip-saving flow, and neither is available from this Cloud project. A generated admin-client helper exists but is not used by that flow.

```bash
# Explicit port matches the project's preview address.
bun run dev -- --host 0.0.0.0 --port 8080

# Source checks and domain tests
bun run lint
bun run test -- --maxWorkers=2

# Production build / preview scripts (not a deployment command)
bun run build
bun run preview
```

Open `http://localhost:8080`. Microphone and geolocation need browser permission and a secure context (localhost qualifies); testing from a phone over plain LAN HTTP can fail those requirements. Email sign-in redirects back to the current origin/path, so local redirect configuration and real email delivery must be checked before claiming local authentication works.

The repository includes the trips migration, but local development normally uses the already-connected Cloud service; it does not bootstrap a separate local database automatically. Tests do not require real Sarvam or Serper credentials. The local run instructions above were derived from scripts and configuration and were not exercised in a fresh clone for this documentation-only change.