import type { Itinerary } from "./itinerary";
import { detectLanguage, type Language } from "./languages";

type Message = { role: "user" | "assistant"; content: string };
export type IntakeStep = "dates" | "budget";

const timing = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|tomorrow|today|this weekend|next (?:week|month|weekend)|monday|tuesday|wednesday|thursday|friday|saturday|sunday|new year|christmas|diwali)\b|जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|अगले|कल|જાન્યુઆરી|ફેબ્રુઆરી|માર્ચ|એપ્રિલ|મે મહિન|જૂન|જુલાઈ|ઓગસ્ટ|સપ્ટેમ્બર|ઓક્ટોબર|નવેમ્બર|ડિસેમ્બર|આવતા|કાલે/i;
const spending = /(?:₹|\brs\.?|\binr\b|rupees|रुपये|रुपए|રૂપિયા)\s*[\d,]+|[\d,]+\s*(?:k\b|thousand\b|lakh\b|rupees\b|रुपये|रुपए|હજાર|રૂપિયા)|(?:budget|बजट|બજેટ)\s*(?:is|of|:|है|છે)?\s*[\d,]+/i;
const flexibleDates = /(?:dates?|timing|when).{0,30}(?:flexible|not sure|undecided|haven.t decided)|(?:flexible|not sure|undecided).{0,30}(?:dates?|timing)|तारीख.{0,20}(?:तय नहीं|लचीली)|તારીખ.{0,20}(?:નક્કી નથી|લવચીક)/i;
const flexibleBudget = /(?:budget|spend|cost).{0,30}(?:flexible|no limit|not sure|undecided)|no (?:fixed )?budget|बजट.{0,20}(?:तय नहीं|लचीला)|બજેટ.{0,20}(?:નક્કી નથી|લવચીક)/i;

export function intakeStep(itinerary: Itinerary, history: Message[], text: string): IntakeStep | null {
  if (itinerary.days.length) return null;
  const messages: Message[] = [...history, { role: "user", content: text }];
  const userText = messages.filter((message) => message.role === "user").map((message) => message.content).join("\n");
  // Discovery stays conversational; concrete trip requests start intake.
  if (!history.length && /^(?:hi|hello|hey)[!.\s]*$/i.test(text.trim())) return null;
  if (!history.length && /where should|where can|or .*\?|compare|कहाँ|ક્યાં/i.test(text) && !/plan|trip to|go to/i.test(text)) return null;
  let hasDates = Boolean(itinerary.startDate) || timing.test(userText) || flexibleDates.test(userText);
  let hasBudget = spending.test(userText) || flexibleBudget.test(userText);
  for (let index = 1; index < messages.length; index += 1) {
    const previous = messages[index - 1];
    const answer = messages[index];
    if (previous?.role !== "assistant" || answer?.role !== "user") continue;
    if (/When would you like to travel|कब यात्रा|ક્યારે મુસાફરી/.test(previous.content)) {
      if (/^(?:flexible|not sure|undecided|haven.t decided|लचीली|तय नहीं|નક્કી નથી|લવચીક)[.!\s]*$/i.test(answer.content.trim())) hasDates = true;
    }
    if (/budget for this trip|यात्रा का बजट|મુસાફરીનું બજેટ/.test(previous.content)) {
      if (/^[\d,]+(?:\s*[-–]\s*[\d,]+)?$/.test(answer.content.trim()) || /^(?:flexible|not sure|undecided|no limit|लचीला|तय नहीं|નક્કી નથી|લવચીક)[.!\s]*$/i.test(answer.content.trim())) hasBudget = true;
    }
  }
  if (!hasDates) return "dates";
  if (!hasBudget) return "budget";
  return null;
}

export function intakeQuestion(step: IntakeStep, text: string, preferred?: Language): string {
  const language = detectLanguage(text, preferred);
  const translated: Partial<Record<Language, [string, string]>> = {
    "mr-IN": ["तुम्हाला कधी प्रवास करायचा आहे? तारीख किंवा महिना सांगा, किंवा तारीख ठरलेली नाही असे सांगा.", "या सहलीचे एकूण बजेट किती आहे? रक्कम सांगा किंवा बजेट ठरलेले नाही असे सांगा."],
    "bn-IN": ["আপনি কখন ভ্রমণ করতে চান? তারিখ বা মাস বলুন, অথবা বলুন তারিখ ঠিক হয়নি।", "এই ভ্রমণের মোট বাজেট কত? টাকার পরিমাণ বলুন অথবা বলুন বাজেট ঠিক হয়নি।"],
    "ta-IN": ["நீங்கள் எப்போது பயணம் செய்ய விரும்புகிறீர்கள்? தேதி அல்லது மாதம் சொல்லுங்கள், அல்லது தேதி முடிவாகவில்லை என்று சொல்லுங்கள்.", "இந்தப் பயணத்தின் மொத்த செலவுத் திட்டம் என்ன? ரூபாயில் தொகை அல்லது இன்னும் முடிவு செய்யவில்லை என்று சொல்லுங்கள்."],
    "te-IN": ["మీరు ఎప్పుడు ప్రయాణించాలనుకుంటున్నారు? తేదీ లేదా నెల చెప్పండి, లేదా ఇంకా నిర్ణయించలేదని చెప్పండి.", "ఈ యాత్రకు మొత్తం బడ్జెట్ ఎంత? రూపాయల్లో మొత్తం లేదా ఇంకా నిర్ణయించలేదని చెప్పండి."],
    "kn-IN": ["ನೀವು ಯಾವಾಗ ಪ್ರಯಾಣಿಸಲು ಬಯಸುತ್ತೀರಿ? ದಿನಾಂಕ ಅಥವಾ ತಿಂಗಳು ಹೇಳಿ, ಅಥವಾ ಇನ್ನೂ ನಿರ್ಧರಿಸಿಲ್ಲ ಎಂದು ಹೇಳಿ.", "ಈ ಪ್ರಯಾಣದ ಒಟ್ಟು ಬಜೆಟ್ ಎಷ್ಟು? ರೂಪಾಯಿಗಳಲ್ಲಿ ಮೊತ್ತ ಅಥವಾ ಇನ್ನೂ ನಿರ್ಧರಿಸಿಲ್ಲ ಎಂದು ಹೇಳಿ."],
    "ml-IN": ["എപ്പോഴാണ് യാത്ര ചെയ്യാൻ ആഗ്രഹിക്കുന്നത്? തീയതിയോ മാസമോ പറയൂ, അല്ലെങ്കിൽ തീരുമാനിച്ചിട്ടില്ലെന്ന് പറയൂ.", "ഈ യാത്രയുടെ ആകെ ബജറ്റ് എത്രയാണ്? രൂപയിൽ തുക പറയൂ, അല്ലെങ്കിൽ തീരുമാനിച്ചിട്ടില്ലെന്ന് പറയൂ."],
    "pa-IN": ["ਤੁਸੀਂ ਕਦੋਂ ਯਾਤਰਾ ਕਰਨਾ ਚਾਹੁੰਦੇ ਹੋ? ਤਾਰੀਖ ਜਾਂ ਮਹੀਨਾ ਦੱਸੋ, ਜਾਂ ਕਹੋ ਅਜੇ ਤੈਅ ਨਹੀਂ ਹੈ।", "ਇਸ ਯਾਤਰਾ ਦਾ ਕੁੱਲ ਬਜਟ ਕਿੰਨਾ ਹੈ? ਰੁਪਇਆਂ ਵਿੱਚ ਰਕਮ ਦੱਸੋ ਜਾਂ ਕਹੋ ਅਜੇ ਤੈਅ ਨਹੀਂ ਹੈ।"],
    "od-IN": ["ଆପଣ କେବେ ଯାତ୍ରା କରିବାକୁ ଚାହୁଁଛନ୍ତି? ତାରିଖ କିମ୍ବା ମାସ କୁହନ୍ତୁ, କିମ୍ବା ଏଯାଏଁ ନିଷ୍ପତ୍ତି ହୋଇନାହିଁ କୁହନ୍ତୁ।", "ଏହି ଯାତ୍ରାର ମୋଟ ବଜେଟ୍ କେତେ? ଟଙ୍କାରେ ପରିମାଣ କୁହନ୍ତୁ କିମ୍ବା ଏଯାଏଁ ନିଷ୍ପତ୍ତି ହୋଇନାହିଁ କୁହନ୍ତୁ।"],
  };
  const pair = translated[language];
  if (pair) return pair[step === "dates" ? 0 : 1];
  if (language === "gu-IN") return step === "dates"
    ? "તમે ક્યારે મુસાફરી કરવા માંગો છો? તારીખ, મહિનો જણાવો અથવા તારીખ નક્કી નથી એવું કહો."
    : "આ મુસાફરીનું બજેટ કેટલું છે? કુલ રકમ રૂપિયામાં જણાવો અથવા બજેટ નક્કી નથી એવું કહો.";
  if (language === "hi-IN") return step === "dates"
    ? "आप कब यात्रा करना चाहते हैं? तारीख, महीना बताएं या कहें कि तारीख तय नहीं है।"
    : "इस यात्रा का बजट कितना है? कुल रकम रुपये में बताएं या कहें कि बजट तय नहीं है।";
  return step === "dates"
    ? "When would you like to travel? Share a date or month, or say your dates are flexible."
    : "What is your total budget for this trip? Share an amount in rupees, or say your budget is flexible.";
}