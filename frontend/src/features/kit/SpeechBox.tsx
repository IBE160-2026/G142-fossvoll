"use client";

import { useRef, useState } from "react";
import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { cx } from "./cx";
import { MoreIcon } from "./icons";
import { RpgBox } from "./RpgBox";
import { useStatus } from "./StatusRegion";

interface SpeechBoxProps {
  /** One message per page; ▼ shows while more pages follow. */
  pages: string[];
  /** Name tag, sentence case (shown in caps). */
  tag?: string;
  /** Controls under the last page (e.g. an "Ok" button). */
  actions?: ReactNode;
  id?: string;
  className?: string;
}

/**
 * Buddy's words: RPG box with the BUDDY tag. While ▼ shows, the whole box is a
 * "Neste melding" button (tap anywhere, Enter or Space advances).
 */
export function SpeechBox({ pages, tag = ui["speech.tag"], actions, id, className }: SpeechBoxProps) {
  const [index, setIndex] = useState(0);
  const textRef = useRef<HTMLParagraphElement>(null);
  const announce = useStatus();
  const hasMore = index < pages.length - 1;

  const advance = () => {
    const next = index + 1;
    setIndex(next);
    if (next === pages.length - 1) {
      // The button goes away on the last page: focus moves to the message, which
      // reads it, so no status announcement (it would be read twice).
      requestAnimationFrame(() => textRef.current?.focus());
    } else {
      announce(pages[next]);
    }
  };

  return (
    <RpgBox id={id} drop className={cx("relative mt-5 px-4 pt-6 pb-3", className)}>
      <span className="speech-tag px-box px-outline type-pixel-label absolute -top-4 left-3 z-[1] px-2 pb-1 uppercase">
        {tag}
      </span>
      <p ref={textRef} tabIndex={-1} className={cx("type-speech", hasMore && "pr-10")}>
        {pages[index]}
      </p>
      {!hasMore && actions && <div className="mt-3 flex flex-wrap justify-end gap-2">{actions}</div>}
      {hasMore && (
        <button
          type="button"
          aria-label={ui["a11y.next-message"]}
          onClick={advance}
          className="px-box px-outline absolute inset-0 flex items-end justify-end p-3"
        >
          {/* Keyed so the 5 s blink restarts on every page. */}
          <MoreIcon key={index} scale={3} className="speech-more animate-px-blink" />
        </button>
      )}
    </RpgBox>
  );
}
