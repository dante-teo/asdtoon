// Timing-only director's score, seconds. Each pair is [aperture, roundness]
// at the crest of one equal subdivision, not a phonetic transcription.
export const cues = [
  {
    id: "command",
    text: "Stop that!",
    duration: 0.75,
    shapes: [
      [1, 0.8],
      [0.8, 0],
    ],
  },
  { id: "silence", text: "", duration: 0.75, shapes: [] },
  {
    id: "intro",
    text: "这个计时器",
    duration: 1,
    shapes: [
      [0.55, 0.1],
      [0.48, 0.15],
      [0.32, 0],
      [0.4, 0.2],
      [0.3, 0],
    ],
  },
  {
    id: "demo",
    text: "会显示剩余时间。",
    duration: 2,
    shapes: [
      [0.5, 0.8],
      [0.35, 0.1],
      [0.5, 0.3],
      [0.4, 0],
      [0.35, 0.9],
      [0.42, 0.2],
      [0.6, 0],
    ],
  },
  { id: "recover", text: "", duration: 1, shapes: [] },
];
export const longer = cues.map((c) =>
  c.id === "intro" ? { ...c, duration: 1.75 } : c,
);
