import { useRef } from "react";
import { WORKING_COPY_ACCEPT } from "./working-copies";

/** What a file box lets her choose: any of the chart files, several at once, unless told otherwise. */
const CHART_FILES = { accept: WORKING_COPY_ACCEPT, multiple: true };

/** A hidden file box and the way to open it. `input` has to be on the page for `open` to work. */
export function useFilePicker(
  label: string,
  onPick: (files: File[]) => void,
  { accept, multiple } = CHART_FILES,
) {
  const inputRef = useRef<HTMLInputElement>(null);
  return {
    open: () => inputRef.current?.click(),
    input: (
      <input
        ref={inputRef}
        type="file"
        multiple={multiple}
        accept={accept}
        className="hidden"
        aria-label={label}
        onChange={(e) => {
          onPick(Array.from(e.target.files ?? []));
          // So the same file can be chosen again
          e.target.value = "";
        }}
      />
    ),
  };
}
