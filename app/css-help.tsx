"use client";

import {
  createContext, Fragment, type Dispatch, type ReactNode, type SetStateAction,
  useContext, useEffect, useId, useLayoutEffect, useRef, useState,
} from "react";
import { cssReference, type CssTerm } from "@/lib/css-reference";

const HelpContext = createContext<{
  active: string | null;
  setActive: Dispatch<SetStateAction<string | null>>;
}>({ active: null, setActive: () => {} });

export function CssHelpProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  return <HelpContext.Provider value={{ active, setActive }}>{children}</HelpContext.Provider>;
}

function HelpTerm({ term, label }: { term: CssTerm; label: string }) {
  const { active, setActive } = useContext(HelpContext);
  const id = useId();
  const open = active === id;
  const wrapper = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const tooltip = useRef<HTMLSpanElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const entry = cssReference[term];

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  useLayoutEffect(() => {
    if (!open || !trigger.current || !tooltip.current) return;
    const anchor = trigger.current;
    const popup = tooltip.current;
    const margin = 8;
    const gap = 5;

    function position() {
      const rect = anchor.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = popup;
      const below = window.innerHeight - rect.bottom;
      const placeBelow = below >= height + gap + margin || below > rect.top;
      const y = placeBelow ? rect.bottom + gap : rect.top - height - gap;
      popup.dataset.placement = placeBelow ? "below" : "above";
      popup.style.left = `${Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin))}px`;
      popup.style.top = `${Math.max(margin, Math.min(y, window.innerHeight - height - margin))}px`;
    }

    function dismiss() {
      setActive((current) => current === id ? null : current);
    }

    function handleOutside(event: PointerEvent) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) dismiss();
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") dismiss();
    }

    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, id, setActive]);

  function show() {
    clearTimeout(closeTimer.current);
    setActive(id);
  }

  function close() {
    clearTimeout(closeTimer.current);
    setActive((current) => current === id ? null : current);
  }

  return (
    <span
      className="css-help"
      ref={wrapper}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") show();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "touch" || trigger.current?.matches(":focus-visible")) return;
        closeTimer.current = setTimeout(close, 200);
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="css-help-trigger"
        aria-describedby={id}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) show();
        }}
        onBlur={close}
        onClick={show}
      >{label}</button>
      <span className="css-help-tooltip" role="tooltip" id={id} ref={tooltip} hidden={!open}>
        <strong>{term === "repeat" || term === "minmax" ? `${term}()` : term}</strong>
        <span>{entry.description}</span>
        <code>{entry.example}</code>
      </span>
    </span>
  );
}

function annotate(text: string, allTerms: boolean) {
  const parts: ReactNode[] = [];
  let start = 0;

  for (const { 0: token, index } of text.matchAll(/[\w-]+(?:\(\))?/g)) {
    const term = token.toLowerCase().replace(/\(\)$/, "");
    const isPropertyName = term.startsWith("grid-") || term === "column-gap" || term === "row-gap";
    if (!(allTerms || isPropertyName) || !Object.hasOwn(cssReference, term)) continue;

    parts.push(text.slice(start, index), <HelpTerm key={index} term={term as CssTerm} label={token} />);
    start = index + token.length;
  }

  parts.push(text.slice(start));
  return parts;
}

export function CssReferenceText({ value, label = false }: { value: string; label?: boolean }) {
  return value.split("`").map((part, index) =>
    index % 2
      ? <code key={index}>{annotate(part, true)}</code>
      : <Fragment key={index}>{annotate(part, label)}</Fragment>,
  );
}
