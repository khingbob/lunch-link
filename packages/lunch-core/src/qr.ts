// Both renderers draw horizontal black runs, leaving four blank modules on each side.
export function inviteQRLayout(url: string, encode: (text: string) => Uint8Array) {
  let modules: Uint8Array;
  try {
    modules = encode(url);
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }

  const width = Math.sqrt(modules.length);
  const margin = 4;
  const runs: { x: number; y: number; length: number }[] = [];
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width;) {
      if (!modules[y * width + x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < width && modules[y * width + x]) x++;
      runs.push({ x: margin + start, y: margin + y, length: x - start });
    }
  }
  return { size: width + margin * 2, runs };
}

export function isLocalInvite(url: string) {
  const host = new URL(url).hostname.toLowerCase().replace(/\.$/, "");
  return host === "localhost" || host.endsWith(".localhost") || host.startsWith("127.") ||
    host === "[::1]" || host === "0.0.0.0" || host === "[::]";
}
