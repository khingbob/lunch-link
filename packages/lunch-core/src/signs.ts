const signs = [
  { glyph: "🍒", name: "Cherry", paper: "#ffccd7", ink: "#781333" },
  { glyph: "🍀", name: "Clover", paper: "#b9f4b0", ink: "#14452f" },
  { glyph: "☀", name: "Sun", paper: "#ffe077", ink: "#582806" },
  { glyph: "🌙", name: "Moon", paper: "#d8ccff", ink: "#382072" },
  { glyph: "🐟", name: "Fish", paper: "#abe6ff", ink: "#06386b" },
  { glyph: "🍋", name: "Lemon", paper: "#e7f880", ink: "#37460b" },
  { glyph: "🐦", name: "Bird", paper: "#a7f6df", ink: "#104349" },
  { glyph: "🌸", name: "Flower", paper: "#ffc397", ink: "#73260e" },
] as const;

// The same lunch keeps its sign through edits, joins and reloads.
export function signFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return signs[hash % signs.length];
}
