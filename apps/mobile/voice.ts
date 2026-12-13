import { requireOptionalNativeModule } from "expo";

type Language = "en-US" | "de-DE";

const native = requireOptionalNativeModule<{
  isAvailable(): boolean;
  listen(language: Language): Promise<string>;
  cancel(): Promise<void>;
}>("LunchVoice");

let session = 0;

export function supportsVoice(): boolean {
  return native?.isAvailable() ?? false;
}

export async function listen(language: Language): Promise<string> {
  if (!native || !native.isAvailable()) throw new Error("Speech recognition unavailable");
  const current = ++session;
  try {
    const transcript = await native.listen(language);
    return current === session ? transcript.trim() : "";
  } catch (error) {
    if (current !== session) return "";
    throw error;
  }
}

export function cancelVoice(): void {
  ++session;
  void native?.cancel().catch(() => {});
}
