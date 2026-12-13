import { useEffect, useState } from "react";
import { File, Paths } from "expo-file-system";
import { restoreDemo } from "@lunchlink/core";

function load() {
  try {
    const file = new File(Paths.document, "lunchlink-demo.json");
    return { file, demo: restoreDemo(file.exists ? file.textSync() : null) };
  } catch {
    return { file: null, demo: restoreDemo(null) };
  }
}

export function useDemo() {
  const [{ file, demo }] = useState(load);
  const [state, setState] = useState(demo);
  const [temporary, setTemporary] = useState(!file);
  useEffect(() => {
    if (!file || state === demo) return;
    try {
      if (!file.exists) file.create();
      file.writeSync(JSON.stringify(state));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }, [demo, file, state]);
  return { state, setState, temporary };
}
