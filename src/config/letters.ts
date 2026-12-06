// src/config/letters.ts — the bank of letters waiting at checkpoints.
// Hard-coded content for the prototype. Each walk deals every checkpoint one
// Connection letter and one Space letter from the bank, at random, with no
// repeats within a walk (dealLetters). Add letters to either list below:
// the more there are, the more walks differ. Each list needs at least 4
// (one per checkpoint, A–D).

export type LetterKind = "connection" | "space";

export type Letter = {
  id: string;
  kind: LetterKind; // decides the envelope + seal color
  category: string; // small overline, e.g. "Nature · Connection"
  title: string;
  teaser: string; // one line on the closed envelope
  body: string; // the opened letter
  prompt: string; // the reflection question
};

export const CONNECTION_LETTERS: Letter[] = [
  {
    id: "fungi", kind: "connection", category: "Nature · Connection",
    title: "Mycorrhizal fungi", teaser: "How trees quietly share food underground.",
    body: "Mycorrhizal fungi form a mutually beneficial partnership with plant roots, trading soil water and nutrients for plant-produced sugars to boost growth and stress resistance.",
    prompt: "What does this remind you of?",
  },
  {
    id: "birdsong", kind: "connection", category: "Nature · Connection",
    title: "Dawn chorus", teaser: "Why birds sing together at sunrise.",
    body: "Many songbirds sing most at dawn, when still, cool air carries sound farthest. Neighbors answer each other, keeping track of who is nearby and well.",
    prompt: "Who do you check in with, and who checks in on you?",
  },
  {
    id: "lichen", kind: "connection", category: "Nature · Connection",
    title: "Lichen", teaser: "Two lives that become one.",
    body: "A lichen is a fungus and an alga (or cyanobacterium) living as one. The partner makes food from sunlight while the fungus gives it shelter, letting both live on bare rock.",
    prompt: "Who helps you grow somewhere you couldn't alone?",
  },
  {
    id: "murmuration", kind: "connection", category: "Nature · Connection",
    title: "Murmurations", teaser: "Thousands of birds, moving as one.",
    body: "In a starling murmuration, each bird follows only its seven or so nearest neighbors, yet the whole flock turns together like a single shape.",
    prompt: "Which few people shape how you move through the world?",
  },
];

export const SPACE_LETTERS: Letter[] = [
  {
    id: "crown", kind: "space", category: "Nature · Space",
    title: "Crown shyness", teaser: "Why some treetops never touch.",
    body: "In some forests, the crowns of neighboring trees stop just short of touching, leaving thin channels of sky between them. The gaps may protect each tree's light and limit the spread of insects.",
    prompt: "Where could you use a little more space?",
  },
  {
    id: "seeds", kind: "space", category: "Nature · Space",
    title: "Seed dormancy", teaser: "How seeds wait for the right moment.",
    body: "Some seeds rest in the soil for years, waiting for the right mix of warmth, water or even fire before they sprout. Waiting is part of how they survive.",
    prompt: "What are you letting rest until the time is right?",
  },
  {
    id: "rings", kind: "space", category: "Nature · Space",
    title: "Tree rings", teaser: "A year of growth in every line.",
    body: "Each ring in a tree trunk marks a year. Wide rings mean easy years; narrow ones mean drought or cold. The tree keeps growing either way.",
    prompt: "What kind of year has this been for you?",
  },
  {
    id: "fallow", kind: "space", category: "Nature · Space",
    title: "Fallow fields", teaser: "Why farmers let land rest.",
    body: "Leaving a field unplanted for a season lets the soil rebuild nutrients and moisture. Rest is how the land gets ready to grow again.",
    prompt: "What would it look like to let yourself lie fallow?",
  },
];

export type CheckpointLetters = Record<"A" | "B" | "C" | "D", [Letter, Letter]>;

/** Small seeded random generator, so the same walk always deals the same letters. */
function seeded(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * This walk's letters: one Connection and one Space letter per checkpoint,
 * picked at random from the bank, never the same letter twice in a walk.
 * `seed` (the walk's start time) makes it stable for the whole walk.
 */
export function dealLetters(seed: number): CheckpointLetters {
  const rand = seeded(seed);
  const c = shuffled(CONNECTION_LETTERS, rand);
  const s = shuffled(SPACE_LETTERS, rand);
  return { A: [c[0], s[0]], B: [c[1], s[1]], C: [c[2], s[2]], D: [c[3], s[3]] };
}
