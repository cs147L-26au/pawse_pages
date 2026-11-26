// src/lib/speech.ts — spoken directions (the phone's text-to-speech, via expo-speech).
// expo-speech is native code: it only exists in a development build made after
// it was installed, so it's loaded lazily and quietly does nothing otherwise.
//
// Sounds more natural by: picking the best English voice on the phone (an
// "Enhanced" one if downloaded, preferring calm voices like Ava or Samantha),
// a slightly unhurried rate, and not cutting itself off for repeats.

let Speech: typeof import("expo-speech") | null = null;
try {
  Speech = require("expo-speech");
} catch {
  Speech = null;
}

export const canSpeak = () => Speech !== null;

const PREFERRED = ["Ava", "Samantha", "Zoe", "Allison", "Susan", "Evan", "Nathan", "Tom"];
let voiceId: string | undefined;
let voiceReady: Promise<void> | null = null;

function pickVoice(): Promise<void> {
  if (!Speech) return Promise.resolve();
  voiceReady ??= Speech.getAvailableVoicesAsync()
    .then((voices) => {
      const english = voices.filter((v) => v.language?.toLowerCase().startsWith("en-us"));
      const rank = (v: (typeof voices)[number]) => {
        const enhanced = v.quality === "Enhanced" ? 0 : 100;
        const i = PREFERRED.findIndex((n) => v.name?.includes(n));
        // Skip novelty voices (Bells, Bubbles, Zarvox…), which iOS also lists.
        const novelty = /bell|bubble|cellos|zarvox|whisper|trinoids|organ|bahh|boing|jester|wobble|superstar|grandpa|grandma|rocko|shelley|reed|flo|eddy/i.test(v.name ?? "") ? 1000 : 0;
        return enhanced + (i < 0 ? 50 : i) + novelty;
      };
      voiceId = english.sort((a, b) => rank(a) - rank(b))[0]?.identifier;
    })
    .catch(() => undefined);
  return voiceReady;
}
pickVoice();

let lastSaid = "";

/** Say `text` (after anything still being said is stopped). Skips an exact repeat. */
export async function say(text: string) {
  if (!Speech || text === lastSaid) return;
  lastSaid = text;
  await pickVoice();
  Speech.stop();
  Speech.speak(text, { language: "en-US", voice: voiceId, rate: 0.92, pitch: 1.0 });
}

export function stopSpeaking() {
  lastSaid = "";
  Speech?.stop();
}
