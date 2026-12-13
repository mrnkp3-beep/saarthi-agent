import type { Language } from "./languages";

/** The helpline number the owner gave. */
export const helpline = { label: "81223 57909", href: "tel:+918122357909" };

const english = [
  "Which month is best for Shirdi with elderly parents?",
  "Do I need a darshan pass in advance?",
  "Is a sleeper bus or a train better for an overnight journey?",
] as const;
const questions: Partial<Record<Language, readonly string[]>> = {
  "hi-IN": [
    "बुज़ुर्ग माता-पिता के साथ शिरडी जाने के लिए कौन सा महीना अच्छा है?",
    "क्या दर्शन पास पहले से लेना ज़रूरी है?",
    "रात के सफ़र के लिए स्लीपर बस अच्छी है या ट्रेन?",
  ],
  "gu-IN": [
    "વડીલ માતા-પિતા સાથે શિરડી જવા કયો મહિનો સારો છે?",
    "શું દર્શન પાસ પહેલેથી લેવો જરૂરી છે?",
    "રાતની મુસાફરી માટે સ્લીપર બસ સારી કે ટ્રેન?",
  ],
};
/** Questions people ask before they have a trip; other languages fall back to English. */
export function starterQuestions(language: Language) {
  return questions[language] ?? english;
}
