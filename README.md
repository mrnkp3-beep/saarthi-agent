# Saarthi Agent

Build a chat-first voice trip planner called Safar. It plans trips anywhere in India, from a two-day break to a week away, and the whole app is one conversation.

Feel: a warm editorial travel journal, closer to a beautifully printed guidebook than a booking app. Off-white paper background, one serif display face for headings, a clean sans for body text, one accent colour. Rounded cards, soft shadows, generous whitespace.

Home: a bold "Hi there!", then "Explore more" with a refresh icon, then five suggested prompts as full-width cards, each with a small lightbulb, the question and a send arrow. Make them real: "A budget trip to Goa", "Four days in Coorg under 30k", "Where should I go for a quiet weekend?", "Chikmagalur or Coorg in December?", "Somewhere for New Year that isn't crowded".

Conversation: the user's message appears as a soft blue-grey bubble on the right. The assistant answers on the left in plain warm prose, two or three sentences, then shows a horizontal carousel of place cards. Cards are about eighty percent of the screen with the next peeking in: a large image, a dark gradient rising from the bottom, a bold white title, a location line with a pin, a small rating with a flame icon, and a round plus button that saves the spot to the trip.

The plan arrives as a chat message too: a heading like "3-Day Budget Goa Escape", a short paragraph on why the route works, then Day 1, Day 2, Day 3 blocks with a bold area name, a morning and afternoon split, the stops with times and a one-line note each, and a photo under the first stop.

After the plan: a summary card with the trip title, a thumbnail and a "View itinerary" button, plus a small grey line saying when it was generated. Then two follow-ups: "Would you like me to adjust the number of days?" with chips for 2, 4, 5 and Other; and "When do you plan to leave?" with a date field.

A transport block: three columns, airport or station, how to get into town, and the recommendation. Stack it as row cards on a phone.

Trip screen, opened from View itinerary: the trip name with an edit pencil, "Set departure date", then tabs Itinerary, Ideas and Bookings. Under Itinerary a chip row: Overview, Day 1, Day 2, Day 3 and a plus. Each day is a card with a bold title and the route underneath as "Fort Aguada → Candolim → Baga" with small arrows. Then a "To be planned" card, a Notes field, and a floating "Continue asking AI" pill with a plus button.

Bottom bar everywhere: a keyboard toggle, a wide pill that says "Hold to speak" and animates while pressed, and a plus button. Above it, chips: "Chat history", "Compare hotels", "Recognise image".

Data: one file of places across several regions (Coorg, Chikmagalur, Goa, Udaipur, Pondicherry, Alleppey, Gokarna), each with name, town, region, category, entry price, opening hours, closed days and an image URL. Never show a price, a time or a place that isn't in that file.

Sarvam: use sarvam-105b on the chat completions endpoint for the replies, and saaras for speech to text behind hold-to-speak. The endpoints are OpenAI-compatible, so it is a base URL and a key. Keep the key in an environment secret and call from a server function, never from client code. If no key is set, say so plainly instead of pretending..

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://saarthi-agent.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ba3084bd-0760-4a75-a618-7b0d66b0d998).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
