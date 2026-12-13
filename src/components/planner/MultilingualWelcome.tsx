import { Languages } from "lucide-react";

export function MultilingualWelcome() {
  return (
    <div className="mt-4">
      <div className="space-y-2 text-base leading-relaxed text-muted-foreground">
        <p lang="en">Where shall we go? Let's plan a trip, one conversation at a time.</p>
        <p lang="hi">कहाँ चलें? अपनी पसंद बताइए, साथ मिलकर सफ़र की योजना बनाते हैं।</p>
        <p lang="gu">ક્યાં જવું છે? તમારી પસંદ જણાવો, સાથે મળીને સફરની યોજના બનાવીએ.</p>
      </div>
      <div className="mt-5 rounded-2xl border border-primary/15 bg-accent/60 px-4 py-3">
        <p className="flex items-start gap-2 text-sm leading-relaxed font-medium text-primary">
          <Languages className="size-4 shrink-0" /> English · हिन्दी · ગુજરાતી · मराठी · বাংলা · தமிழ் · తెలుగు · ಕನ್ನಡ · മലയാളം · ਪੰਜਾਬੀ · ଓଡ଼ିଆ
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Speak or type in any of these languages. Safar answers, and reads its answer aloud, in the same one.
        </p>
      </div>
    </div>
  );
}