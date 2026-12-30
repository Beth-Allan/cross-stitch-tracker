import { useEffect, useRef, useState } from "react";

/** For a step that takes the place of the button that opened it: the keyboard starts there. */
export function useFocusOnOpen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => ref.current?.focus(), []);
  return ref;
}

const isInView = (element: Element) => {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
};

/**
 * For when such a step closes: `handBack` focuses the element holding the ref once the step has gone,
 * unless she has moved on to something else. Given the step's own place on the page, it leaves the
 * page where it is when she has scrolled away from it, since a save can outlast her looking.
 */
export function useHandBack<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [asked, setAsked] = useState<FocusOptions | null>(null);

  useEffect(() => {
    if (asked && document.activeElement === document.body) ref.current?.focus(asked);
  }, [asked]);

  function handBack(place: Element | null) {
    setAsked({ preventScroll: place !== null && !isInView(place) });
  }

  return [ref, handBack] as const;
}
