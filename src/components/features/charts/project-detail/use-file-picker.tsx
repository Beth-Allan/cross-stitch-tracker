import { useRef } from "react";
import { WORKING_COPY_ACCEPT } from "./working-copies";

/** A hidden file box and the way to open it. `input` has to be on the page for `open` to work. */
export function useFilePicker(label: string, onPick: (files: File[]) => void) {
  const inputRef = useRef<HTMLInputElement>(null);
  return {
    open: () => inputRef.current?.click(),
    input: (
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={WORKING_COPY_ACCEPT}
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
