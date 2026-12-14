import { isPresentation } from "../../packages/lunch-core/src/clock";
import { useEffect, useState } from "react";
import { File, Paths } from "expo-file-system";
import { presentationStudent, restoreStudent } from "@lunchlink/core";

function load() {
  if (isPresentation()) return { file: null, demo: presentationStudent() };
  try {
    const file = new File(Paths.document, "lunchlink-demo.json");
    return { file, demo: restoreStudent(file.exists ? file.textSync() : null) };
  } catch {
    return { file: null, demo: restoreStudent(null) };
  }
}

export function useDemo() {
  const [{ file, demo }] = useState(load);
  const [state, setState] = useState(demo);
  const [temporary, setTemporary] = useState(!file && !isPresentation());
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
