import { useRef, useState, type RefObject } from "react";
import { toast } from "sonner";
import { giveFilesToParts } from "@/lib/actions/part-actions";
import { guessPartFiles } from "@/lib/utils/part-names";
import type { PartData } from "@/types/chart";
import { isOnScreen } from "./use-part-files";
import type { PartWrite, WriteResult } from "./use-part-write";
import { savedButNotGiven, uploadWorkingCopy } from "./working-copies";

interface PatternFilesSave {
  projectId: string;
  /** The form, so a failure that comes after she has left it is said elsewhere */
  formRef: RefObject<HTMLFormElement | null>;
  write: PartWrite;
  onDone: () => void;
}

/** Many files, and the part each is for. Nothing is uploaded or given until `save`. */
export function usePatternFiles(chartId: string, parts: PartData[], added: File[]) {
  const [files, setFiles] = useState(added);
  // Only what she picked herself, by part; null is a picker she emptied. The rest are guesses
  const [chosen, setChosen] = useState<Record<string, File | null>>({});
  // What has reached the chart, so saving again after a refusal never sends a file twice
  const landed = useRef(new Map<File, string>());

  const guesses = guessPartFiles(
    parts.map(({ name }) => name),
    files.map(({ name }) => name),
  );
  const taken = new Set(Object.values(chosen));
  const picks = parts.map((part, index) => {
    const guess = guesses[index] === null ? null : files[guesses[index]];
    return {
      part,
      file: chosen[part.id] ?? (part.id in chosen || taken.has(guess) ? null : guess),
    };
  });

  /** A file is one part's at a time, so picking it for a second part empties the first one's picker. */
  function choose(partId: string, file: File | null) {
    const holder = file && picks.find((pick) => pick.file === file);
    setChosen((now) => ({ ...now, ...(holder && { [holder.part.id]: null }), [partId]: file }));
  }

  /** Uploads every file, then gives the ones that landed to their parts in one save. */
  async function save({ projectId, formRef, write, onDone }: PatternFilesSave) {
    const failed = new Map<File, string>();

    const fail = (error: string): WriteResult => {
      if (!isOnScreen(formRef.current)) toast.error(error);
      return { success: false, error };
    };

    async function give(): Promise<WriteResult> {
      const gifts = picks.flatMap(({ part, file }) => {
        const fileId = file && landed.current.get(file);
        return fileId ? [{ partId: part.id, fileId }] : [];
      });
      if (gifts.length === 0) return { success: true };
      try {
        return await giveFilesToParts(projectId, { gifts });
      } catch (error) {
        console.error("Giving files to their parts failed:", error);
        return { success: false, error: "Something went wrong" };
      }
    }

    write.hold();
    for (const file of files) {
      if (landed.current.has(file)) continue;
      const result = await uploadWorkingCopy(chartId, file);
      if (result.success) landed.current.set(file, result.fileId);
      else failed.set(file, `${file.name}: ${result.error}`);
    }

    write.run(async () => {
      const problems = [...failed.values()];
      const saved = files.filter((file) => !failed.has(file));
      const given = await give();
      if (!given.success) {
        const names = saved.map(({ name }) => name);
        return fail([savedButNotGiven(given.error, names), ...problems].join(" "));
      }
      if (failed.size === 0) return given;

      // What is saved leaves the box, and the rest keep the parts they had
      setFiles([...failed.keys()]);
      setChosen(
        Object.fromEntries(
          picks.map(({ part, file }) => [part.id, file && failed.has(file) ? file : null]),
        ),
      );
      if (saved.length > 0) problems.push("Everything else is saved.");
      return fail(problems.join(" "));
    }, onDone);
  }

  return {
    files,
    picks,
    choose,
    addMore: (more: File[]) => setFiles((now) => [...now, ...more]),
    save,
  };
}
