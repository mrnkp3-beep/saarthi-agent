import type { Itinerary } from "./itinerary";
import { detectLanguage, type Language } from "./languages";

type Message = { role: "user" | "assistant"; content: string };
/** What Saarthi asks before the first plan, in this order, one question a turn. */
export const intakeSteps = ["destination", "origin", "people", "reason", "days", "dates", "budget"] as const;
export type IntakeStep = (typeof intakeSteps)[number];

const greeting = /^(?:hi|hello|hey|namaste|नमस्ते|નમસ્તે)[!.\s]*$/i;
const timing = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|tomorrow|today|this weekend|next (?:week|month|weekend)|monday|tuesday|wednesday|thursday|friday|saturday|sunday|new year|christmas|diwali)\b|जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|अगले|कल|જાન્યુઆરી|ફેબ્રુઆરી|માર્ચ|એપ્રિલ|મે મહિન|જૂન|જુલાઈ|ઓગસ્ટ|સપ્ટેમ્બર|ઓક્ટોબર|નવેમ્બર|ડિસેમ્બર|આવતા|કાલે/i;
const spending = /(?:₹|\brs\.?|\binr\b|rupees|रुपये|रुपए|રૂપિયા)\s*[\d,]+|[\d,]+\s*(?:k\b|thousand\b|lakh\b|rupees\b|रुपये|रुपए|હજાર|રૂપિયા)|(?:budget|बजट|બજેટ)\s*(?:is|of|:|है|છે)?\s*[\d,]+/i;
const flexibleDates = /(?:dates?|timing|when).{0,30}(?:flexible|not sure|undecided|haven.t decided)|(?:flexible|not sure|undecided).{0,30}(?:dates?|timing)|तारीख.{0,20}(?:तय नहीं|लचीली)|તારીખ.{0,20}(?:નક્કી નથી|લવચીક)/i;
const flexibleBudget = /(?:budget|spend|cost).{0,30}(?:flexible|no limit|not sure|undecided)|no (?:fixed )?budget|बजट.{0,20}(?:तय नहीं|लचीला)|બજેટ.{0,20}(?:નક્કી નથી|લવચીક)/i;

// Shortcuts only: a detail these miss is simply asked for, and any reply to that question counts.
const origin = /\bfrom\s+(?!next\b|this\b|the\b|\d)[a-z]{3,}/i;
const people = /\b(?:solo|alone|by myself|wife|husband|spouse|partner|couple|family|kids|children|parents|friends|\d+\s*(?:people|persons|adults|travell?ers)|(?:two|three|four|five|six) of us)\b/i;
const reason = /\b(?:honeymoon|anniversary|romantic|pilgrimage|darshan|spiritual|party|nightlife|adventure|trek(?:king)?|relax(?:ing|ation)?|leisure)\b/i;
const length = /\b(?:\d+|one|two|three|four|five|six|seven|a)[\s-]*(?:days?|nights?|weeks?)\b|\bweekend\b|\d+\s*(?:दिन|દિવસ)/i;

export function intakeStep(itinerary: Itinerary, history: Message[], text: string): IntakeStep | null {
  if (itinerary.days.length) return null;
  const messages: Message[] = [...history, { role: "user", content: text }];
  const said = messages.filter((message) => message.role === "user").map((message) => message.content.trim());
  const userText = said.join("\n");
  // Discovery stays conversational; concrete trip requests start intake.
  if (said.length === 1 && /where should|where can|or .*\?|compare|कहाँ|ક્યાં/i.test(text) && !/plan|trip to|go to/i.test(text)) return null;
  const known = new Set<IntakeStep>();
  if (said.some((message) => message && !greeting.test(message))) known.add("destination");
  if (origin.test(userText)) known.add("origin");
  if (people.test(userText)) known.add("people");
  if (reason.test(userText)) known.add("reason");
  if (length.test(userText)) known.add("days");
  if (itinerary.startDate || timing.test(userText) || flexibleDates.test(userText)) known.add("dates");
  if (spending.test(userText) || flexibleBudget.test(userText)) known.add("budget");
  // A reply to an intake question answers it in any language; the planner asks again only if it is unusable.
  for (let index = 1; index < messages.length; index += 1) {
    const previous = messages[index - 1];
    const answer = messages[index];
    if (previous?.role !== "assistant" || answer?.role !== "user" || !answer.content.trim()) continue;
    const asked = questionStep(previous.content);
    if (asked && asked !== "destination") known.add(asked);
  }
  return intakeSteps.find((step) => !known.has(step)) ?? null;
}

/** One row per language, in the order of intakeSteps. */
const questions: Record<Language, readonly string[]> = {
    "en-IN": ["Namaste! Where would you like to travel?", "Lovely choice! Which city will you start your journey from?", "Who is travelling with you?", "What is this trip for?", "How many days would you like this trip to be?", "When would you like to travel? Share a date or month, or say your dates are flexible.", "What is your total budget for this trip? Share an amount in rupees, or say your budget is flexible."],
    "hi-IN": ["नमस्ते! आप कहाँ घूमने जाना चाहते हैं?", "बढ़िया पसंद! आप किस शहर से यात्रा शुरू करेंगे?", "आपके साथ कौन-कौन जा रहा है?", "यह यात्रा किस लिए है?", "आप कितने दिन की यात्रा चाहते हैं?", "आप कब यात्रा करना चाहते हैं? तारीख, महीना बताएं या कहें कि तारीख तय नहीं है।", "इस यात्रा का बजट कितना है? कुल रकम रुपये में बताएं या कहें कि बजट तय नहीं है।"],
    "gu-IN": ["નમસ્તે! તમે ક્યાં ફરવા જવા માંગો છો?", "સરસ પસંદગી! તમે કયા શહેરથી મુસાફરી શરૂ કરશો?", "તમારી સાથે કોણ કોણ આવે છે?", "આ મુસાફરી શેના માટે છે?", "તમારે કેટલા દિવસની મુસાફરી જોઈએ છે?", "તમે ક્યારે મુસાફરી કરવા માંગો છો? તારીખ, મહિનો જણાવો અથવા તારીખ નક્કી નથી એવું કહો.", "આ મુસાફરીનું બજેટ કેટલું છે? કુલ રકમ રૂપિયામાં જણાવો અથવા બજેટ નક્કી નથી એવું કહો."],
    "mr-IN": ["नमस्कार! तुम्हाला कुठे फिरायला जायचे आहे?", "छान निवड! तुम्ही कोणत्या शहरातून प्रवास सुरू कराल?", "तुमच्यासोबत कोण कोण येत आहे?", "ही सहल कशासाठी आहे?", "तुम्हाला किती दिवसांची सहल हवी आहे?", "तुम्हाला कधी प्रवास करायचा आहे? तारीख किंवा महिना सांगा, किंवा तारीख ठरलेली नाही असे सांगा.", "या सहलीचे एकूण बजेट किती आहे? रक्कम सांगा किंवा बजेट ठरलेले नाही असे सांगा."],
    "bn-IN": ["নমস্কার! আপনি কোথায় বেড়াতে যেতে চান?", "দারুণ পছন্দ! আপনি কোন শহর থেকে যাত্রা শুরু করবেন?", "আপনার সঙ্গে কে কে যাচ্ছেন?", "এই ভ্রমণ কী উপলক্ষে?", "আপনি কত দিনের ভ্রমণ চান?", "আপনি কখন ভ্রমণ করতে চান? তারিখ বা মাস বলুন, অথবা বলুন তারিখ ঠিক হয়নি।", "এই ভ্রমণের মোট বাজেট কত? টাকার পরিমাণ বলুন অথবা বলুন বাজেট ঠিক হয়নি।"],
    "ta-IN": ["வணக்கம்! நீங்கள் எங்கு பயணம் செய்ய விரும்புகிறீர்கள்?", "நல்ல தேர்வு! எந்த ஊரிலிருந்து பயணத்தைத் தொடங்குவீர்கள்?", "உங்களுடன் யார் யார் வருகிறார்கள்?", "இந்தப் பயணம் எதற்காக?", "எத்தனை நாள் பயணம் வேண்டும்?", "நீங்கள் எப்போது பயணம் செய்ய விரும்புகிறீர்கள்? தேதி அல்லது மாதம் சொல்லுங்கள், அல்லது தேதி முடிவாகவில்லை என்று சொல்லுங்கள்.", "இந்தப் பயணத்தின் மொத்த செலவுத் திட்டம் என்ன? ரூபாயில் தொகை அல்லது இன்னும் முடிவு செய்யவில்லை என்று சொல்லுங்கள்."],
    "te-IN": ["నమస్కారం! మీరు ఎక్కడికి వెళ్లాలనుకుంటున్నారు?", "మంచి ఎంపిక! మీరు ఏ నగరం నుంచి ప్రయాణం మొదలుపెడతారు?", "మీతో ఎవరెవరు వస్తున్నారు?", "ఈ యాత్ర దేని కోసం?", "మీకు ఎన్ని రోజుల యాత్ర కావాలి?", "మీరు ఎప్పుడు ప్రయాణించాలనుకుంటున్నారు? తేదీ లేదా నెల చెప్పండి, లేదా ఇంకా నిర్ణయించలేదని చెప్పండి.", "ఈ యాత్రకు మొత్తం బడ్జెట్ ఎంత? రూపాయల్లో మొత్తం లేదా ఇంకా నిర్ణయించలేదని చెప్పండి."],
    "kn-IN": ["ನಮಸ್ಕಾರ! ನೀವು ಎಲ್ಲಿಗೆ ಪ್ರಯಾಣಿಸಲು ಬಯಸುತ್ತೀರಿ?", "ಒಳ್ಳೆಯ ಆಯ್ಕೆ! ನೀವು ಯಾವ ನಗರದಿಂದ ಪ್ರಯಾಣ ಆರಂಭಿಸುತ್ತೀರಿ?", "ನಿಮ್ಮ ಜೊತೆ ಯಾರು ಯಾರು ಬರುತ್ತಿದ್ದಾರೆ?", "ಈ ಪ್ರವಾಸ ಯಾವುದಕ್ಕಾಗಿ?", "ನಿಮಗೆ ಎಷ್ಟು ದಿನಗಳ ಪ್ರವಾಸ ಬೇಕು?", "ನೀವು ಯಾವಾಗ ಪ್ರಯಾಣಿಸಲು ಬಯಸುತ್ತೀರಿ? ದಿನಾಂಕ ಅಥವಾ ತಿಂಗಳು ಹೇಳಿ, ಅಥವಾ ಇನ್ನೂ ನಿರ್ಧರಿಸಿಲ್ಲ ಎಂದು ಹೇಳಿ.", "ಈ ಪ್ರಯಾಣದ ಒಟ್ಟು ಬಜೆಟ್ ಎಷ್ಟು? ರೂಪಾಯಿಗಳಲ್ಲಿ ಮೊತ್ತ ಅಥವಾ ಇನ್ನೂ ನಿರ್ಧರಿಸಿಲ್ಲ ಎಂದು ಹೇಳಿ."],
    "ml-IN": ["നമസ്കാരം! നിങ്ങൾ എവിടേക്ക് യാത്ര പോകാൻ ആഗ്രഹിക്കുന്നു?", "നല്ല തിരഞ്ഞെടുപ്പ്! ഏത് നഗരത്തിൽ നിന്നാണ് യാത്ര തുടങ്ങുന്നത്?", "നിങ്ങളോടൊപ്പം ആരെല്ലാം വരുന്നു?", "ഈ യാത്ര എന്തിനുവേണ്ടിയാണ്?", "എത്ര ദിവസത്തെ യാത്രയാണ് വേണ്ടത്?", "എപ്പോഴാണ് യാത്ര ചെയ്യാൻ ആഗ്രഹിക്കുന്നത്? തീയതിയോ മാസമോ പറയൂ, അല്ലെങ്കിൽ തീരുമാനിച്ചിട്ടില്ലെന്ന് പറയൂ.", "ഈ യാത്രയുടെ ആകെ ബജറ്റ് എത്രയാണ്? രൂപയിൽ തുക പറയൂ, അല്ലെങ്കിൽ തീരുമാനിച്ചിട്ടില്ലെന്ന് പറയൂ."],
    "pa-IN": ["ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਤੁਸੀਂ ਕਿੱਥੇ ਘੁੰਮਣ ਜਾਣਾ ਚਾਹੁੰਦੇ ਹੋ?", "ਵਧੀਆ ਚੋਣ! ਤੁਸੀਂ ਕਿਹੜੇ ਸ਼ਹਿਰ ਤੋਂ ਯਾਤਰਾ ਸ਼ੁਰੂ ਕਰੋਗੇ?", "ਤੁਹਾਡੇ ਨਾਲ ਕੌਣ-ਕੌਣ ਜਾ ਰਿਹਾ ਹੈ?", "ਇਹ ਯਾਤਰਾ ਕਿਸ ਲਈ ਹੈ?", "ਤੁਸੀਂ ਕਿੰਨੇ ਦਿਨਾਂ ਦੀ ਯਾਤਰਾ ਚਾਹੁੰਦੇ ਹੋ?", "ਤੁਸੀਂ ਕਦੋਂ ਯਾਤਰਾ ਕਰਨਾ ਚਾਹੁੰਦੇ ਹੋ? ਤਾਰੀਖ ਜਾਂ ਮਹੀਨਾ ਦੱਸੋ, ਜਾਂ ਕਹੋ ਅਜੇ ਤੈਅ ਨਹੀਂ ਹੈ।", "ਇਸ ਯਾਤਰਾ ਦਾ ਕੁੱਲ ਬਜਟ ਕਿੰਨਾ ਹੈ? ਰੁਪਇਆਂ ਵਿੱਚ ਰਕਮ ਦੱਸੋ ਜਾਂ ਕਹੋ ਅਜੇ ਤੈਅ ਨਹੀਂ ਹੈ।"],
    "od-IN": ["ନମସ୍କାର! ଆପଣ କେଉଁଠାକୁ ବୁଲିବାକୁ ଯିବାକୁ ଚାହୁଁଛନ୍ତି?", "ଭଲ ପସନ୍ଦ! ଆପଣ କେଉଁ ସହରରୁ ଯାତ୍ରା ଆରମ୍ଭ କରିବେ?", "ଆପଣଙ୍କ ସହ କିଏ କିଏ ଯାଉଛନ୍ତି?", "ଏହି ଯାତ୍ରା କାହିଁକି?", "ଆପଣ କେତେ ଦିନର ଯାତ୍ରା ଚାହୁଁଛନ୍ତି?", "ଆପଣ କେବେ ଯାତ୍ରା କରିବାକୁ ଚାହୁଁଛନ୍ତି? ତାରିଖ କିମ୍ବା ମାସ କୁହନ୍ତୁ, କିମ୍ବା ଏଯାଏଁ ନିଷ୍ପତ୍ତି ହୋଇନାହିଁ କୁହନ୍ତୁ।", "ଏହି ଯାତ୍ରାର ମୋଟ ବଜେଟ୍ କେତେ? ଟଙ୍କାରେ ପରିମାଣ କୁହନ୍ତୁ କିମ୍ବା ଏଯାଏଁ ନିଷ୍ପତ୍ତି ହୋଇନାହିଁ କୁହନ୍ତୁ।"],
};

/** Which intake question, in any supported language, a message contains. */
export function questionStep(text: string): IntakeStep | null {
  for (const row of Object.values(questions)) {
    const index = row.findIndex((question) => text.includes(question));
    if (index >= 0) return intakeSteps[index] ?? null;
  }
  return null;
}

export function intakeQuestion(step: IntakeStep, text: string, preferred?: Language): string {
  return questions[detectLanguage(text, preferred)][intakeSteps.indexOf(step)] ?? "";
}
