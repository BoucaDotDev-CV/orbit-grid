"use client";

import {
  createContext, Fragment, type Dispatch, type PointerEventHandler, type ReactNode, type RefObject,
  type SetStateAction, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState,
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

export function useCssHelp(wrapper: RefObject<HTMLElement | null>) {
  const { active, setActive } = useContext(HelpContext);
  const id = useId();
  const open = active === id;
  const show = useCallback(() => setActive(id), [id, setActive]);
  const hide = useCallback(() => {
    setActive((current) => current === id ? null : current);
  }, [id, setActive]);

  useEffect(() => {
    if (!open) return;

    function handleOutside(event: PointerEvent) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) hide();
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") hide();
    }

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, hide, wrapper]);

  return { id, open, show, hide };
}

export function CssTooltip({ term, id, open, anchorRect, outsideRect, onPointerEnter, onPointerLeave }: {
  term: CssTerm;
  id: string;
  open: boolean;
  anchorRect: () => DOMRect | null;
  outsideRect?: () => DOMRect | null;
  onPointerEnter?: PointerEventHandler<HTMLSpanElement>;
  onPointerLeave?: PointerEventHandler<HTMLSpanElement>;
}) {
  const tooltip = useRef<HTMLSpanElement>(null);
  const entry = cssReference[term];

  useLayoutEffect(() => {
    if (!open || !tooltip.current) return;
    const popup = tooltip.current;
    const margin = 8;
    const gap = 5;

    function position() {
      const rect = anchorRect();
      if (!rect) return;
      const bounds = outsideRect?.() ?? rect;
      const { offsetWidth: width, offsetHeight: height } = popup;
      const below = window.innerHeight - bounds.bottom;
      const fitsAbove = bounds.top >= height + gap + margin;
      const fitsBelow = below >= height + gap + margin;
      const nearerEdgeIsBelow = bounds.bottom - rect.bottom <= rect.top - bounds.top;
      let placeBelow = fitsBelow;
      if (fitsAbove === fitsBelow) {
        placeBelow = fitsBelow ? nearerEdgeIsBelow : below > bounds.top;
      }
      const y = placeBelow ? bounds.bottom + gap : bounds.top - height - gap;
      popup.dataset.placement = placeBelow ? "below" : "above";
      popup.style.left = `${Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin))}px`;
      popup.style.top = `${Math.max(margin, Math.min(y, window.innerHeight - height - margin))}px`;
    }

    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);

    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open, anchorRect, outsideRect]);

  return (
    <span className="css-help-tooltip" role="tooltip" id={id} ref={tooltip} hidden={!open}
      onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      <strong>{term === "repeat" || term === "minmax" ? `${term}()` : term}</strong>
      <span>{entry.description}</span>
      <code>{entry.example}</code>
    </span>
  );
}

function HelpTerm({ term, label }: { term: CssTerm; label: string }) {
  const wrapper = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const anchorRect = useCallback(() => trigger.current?.getBoundingClientRect() ?? null, []);
  const { id, open, show, hide } = useCssHelp(wrapper);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  function reveal() {
    clearTimeout(closeTimer.current);
    show();
  }

  function close() {
    clearTimeout(closeTimer.current);
    hide();
  }

  return (
    <span
      className="css-help"
      ref={wrapper}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") reveal();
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
          if (event.currentTarget.matches(":focus-visible")) reveal();
        }}
        onBlur={close}
        onClick={reveal}
      >{label}</button>
      <CssTooltip term={term} id={id} open={open} anchorRect={anchorRect} />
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
