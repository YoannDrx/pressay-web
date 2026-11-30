import { Fragment, type CSSProperties } from "react";

/**
 * Splits a sentence into words that light up one after another as the
 * element crosses the screen. Put it inside an element with `data-scroll` and
 * the `scrub` class; without motion the sentence is simply shown.
 */
export function Scrub({ text }: { text: string }) {
  const words = text.split(" ");
  return words.map((word, index) => (
    <Fragment key={index}>
      <span className="scrub-word" style={{ "--wn": index / words.length } as CSSProperties}>{word}</span>
      {index < words.length - 1 ? " " : null}
    </Fragment>
  ));
}
