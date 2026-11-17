// src/config/letters.ts — the two letters waiting at each checkpoint.
// Content is hard-coded for Sprint 1. TODO(team): finalize letters for B–D.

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

export const LETTERS: Record<"A" | "B" | "C" | "D", [Letter, Letter]> = {
  A: [
    {
      id: "A-fungi", kind: "connection", category: "Nature · Connection",
      title: "Mycorrhizal fungi", teaser: "How trees quietly share food underground.",
      body: "Mycorrhizal fungi form a mutually beneficial partnership with plant roots, trading soil water and nutrients for plant-produced sugars to boost growth and stress resistance.",
      prompt: "What does this remind you of?",
    },
    {
      id: "A-crown", kind: "space", category: "Nature · Space",
      title: "Crown shyness", teaser: "Why some treetops never touch.",
      body: "In some forests, the crowns of neighboring trees stop just short of touching, leaving thin channels of sky between them. The gaps may protect each tree's light and limit the spread of insects.",
      prompt: "Where could you use a little more space?",
    },
  ],
  B: [
    {
      id: "B-birdsong", kind: "connection", category: "Nature · Connection",
      title: "Dawn chorus", teaser: "Why birds sing together at sunrise.",
      body: "Many songbirds sing most at dawn, when still, cool air carries sound farthest. Neighbors answer each other, keeping track of who is nearby and well.",
      prompt: "Who do you check in with, and who checks in on you?",
    },
    {
      id: "B-seeds", kind: "space", category: "Nature · Space",
      title: "Seed dormancy", teaser: "How seeds wait for the right moment.",
      body: "Some seeds rest in the soil for years, waiting for the right mix of warmth, water or even fire before they sprout. Waiting is part of how they survive.",
      prompt: "What are you letting rest until the time is right?",
    },
  ],
  C: [
    {
      id: "C-lichen", kind: "connection", category: "Nature · Connection",
      title: "Lichen", teaser: "Two lives that become one.",
      body: "A lichen is a fungus and an alga (or cyanobacterium) living as one. The partner makes food from sunlight while the fungus gives it shelter, letting both live on bare rock.",
      prompt: "Who helps you grow somewhere you couldn't alone?",
    },
    {
      id: "C-rings", kind: "space", category: "Nature · Space",
      title: "Tree rings", teaser: "A year of growth in every line.",
      body: "Each ring in a tree trunk marks a year. Wide rings mean easy years; narrow ones mean drought or cold. The tree keeps growing either way.",
      prompt: "What kind of year has this been for you?",
    },
  ],
  D: [
    {
      id: "D-murmuration", kind: "connection", category: "Nature · Connection",
      title: "Murmurations", teaser: "Thousands of birds, moving as one.",
      body: "In a starling murmuration, each bird follows only its seven or so nearest neighbors, yet the whole flock turns together like a single shape.",
      prompt: "Which few people shape how you move through the world?",
    },
    {
      id: "D-fallow", kind: "space", category: "Nature · Space",
      title: "Fallow fields", teaser: "Why farmers let land rest.",
      body: "Leaving a field unplanted for a season lets the soil rebuild nutrients and moisture. Rest is how the land gets ready to grow again.",
      prompt: "What would it look like to let yourself lie fallow?",
    },
  ],
};
