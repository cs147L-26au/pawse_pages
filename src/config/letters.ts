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
  {
    id: "waggle", kind: "connection", category: "Nature · Connection",
    title: "The waggle dance", teaser: "How bees tell each other where the flowers are.",
    body: "When a honeybee finds good flowers, it flies back to the hive and dances. The angle of its dance points toward the flowers, and its length tells the others how far to go.",
    prompt: "What good thing have you found lately that you could share?",
  },
  {
    id: "acorns", kind: "connection", category: "Nature · Connection",
    title: "Forgotten acorns", teaser: "How squirrels plant oak trees by accident.",
    body: "Squirrels bury acorns to eat later, but they don't come back for all of them. The ones they forget can sprout, and many oaks grow from a squirrel's lost snack.",
    prompt: "What small things have you planted without knowing they'd grow?",
  },
  {
    id: "petrichor", kind: "connection", category: "Nature · Connection",
    title: "The smell of rain", teaser: "Why the ground smells sweet after a shower.",
    body: "That earthy smell after rain comes partly from geosmin, made by tiny bacteria in the soil. People can smell it at very small amounts, which may be why it feels so familiar.",
    prompt: "What smell takes you back to a person or a place?",
  },
  {
    id: "geese", kind: "connection", category: "Nature · Connection",
    title: "Flying in a V", teaser: "Why geese take turns at the front.",
    body: "Birds flying in a V ride the air lifted by the bird ahead, which saves energy. They take turns leading, so no one bird does the hardest part for long.",
    prompt: "When do you lead, and when do you let someone else take a turn?",
  },
  {
    id: "shade", kind: "connection", category: "Nature · Connection",
    title: "Tree shade", teaser: "How trees cool the street around them.",
    body: "A tree's shade can keep the ground beneath it much cooler than open pavement on a hot day. Its leaves also release water into the air, cooling the whole block a little.",
    prompt: "Who has been shade for you when things got hot?",
  },
  {
    id: "sunlight", kind: "connection", category: "Nature · Connection",
    title: "Eight-minute light", teaser: "How far the sunlight on your face has traveled.",
    body: "Sunlight takes about eight minutes to travel from the Sun to Earth. The warmth you feel right now left the Sun before you started this walk.",
    prompt: "What reached you today that started a long way off?",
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
  {
    id: "clouds", kind: "space", category: "Nature · Space",
    title: "Heavy clouds", teaser: "How something so heavy can float.",
    body: "A single puffy cloud can hold hundreds of tons of water. It floats because that water is spread out into tiny droplets across a huge space.",
    prompt: "What feels lighter when you give it more room?",
  },
  {
    id: "blue-sky", kind: "space", category: "Nature · Space",
    title: "Why the sky is blue", teaser: "What the air does to sunlight.",
    body: "Sunlight holds every color, but the air scatters blue light more than the rest. That scattered blue reaches your eyes from every direction, filling the whole sky.",
    prompt: "When did you last stop and look up?",
  },
  {
    id: "leaf-colors", kind: "space", category: "Nature · Space",
    title: "Hidden colors", teaser: "Where fall's yellows and oranges come from.",
    body: "The yellows and oranges in fall leaves are there all summer, hidden under green. When the tree stops making green chlorophyll, those colors finally show.",
    prompt: "What part of you shows up when things slow down?",
  },
  {
    id: "leaves", kind: "space", category: "Nature · Space",
    title: "Letting leaves go", teaser: "Why trees drop their leaves in fall.",
    body: "Many trees shed their leaves before winter to save water and energy. Letting go is how they make it through the cold to grow again in spring.",
    prompt: "What could you let go of to get through a busy season?",
  },
  {
    id: "sunset", kind: "space", category: "Nature · Space",
    title: "Sunset colors", teaser: "Why the sky turns orange at the end of the day.",
    body: "At sunset, light travels through much more air to reach you. The blue scatters away along the way, leaving the warm reds and oranges.",
    prompt: "What looks more beautiful to you at the end of a long day?",
  },
  {
    id: "day-moon", kind: "space", category: "Nature · Space",
    title: "The daytime moon", teaser: "Why you can sometimes see the Moon in daylight.",
    body: "The Moon is up during the day for much of each month. It's often there in the blue sky, easy to miss unless you look for it.",
    prompt: "What's been there all along that you haven't noticed?",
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
