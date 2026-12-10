"use client";

import {
  type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
} from "react";
import { isGridProperty, maxInput } from "@/lib/css-grid";
import { type CssTerm } from "@/lib/css-reference";
import { type Scope } from "@/lib/missions";
import { CssTooltip, useCssHelp } from "./css-help";

function mirrorText(value: string) {
  const parts: ReactNode[] = [];
  let start = 0;
  let declarationStart = true;
  const tokens = /\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\])*(?:"|$)|'(?:\\[\s\S]|[^'\\])*(?:'|$)|[\w-]+|\S/g;

  for (const { 0: token, index } of value.matchAll(tokens)) {
    if (token.startsWith("/*")) continue;
    if (token === ";") {
      declarationStart = true;
      continue;
    }
    if (!declarationStart) continue;
    declarationStart = false;

    const term = token.toLowerCase();
    if (!isGridProperty(term)) continue;
    parts.push(value.slice(start, index), <span data-property={term} key={index}>{token}</span>);
    start = index + token.length;
  }

  // The final space preserves the height of an empty line after a trailing newline.
  parts.push(value.slice(start) + "\u200b");
  return parts;
}

type Hit = { element: HTMLElement; term: CssTerm; fragment: number };

function propertyAt(mirror: HTMLDivElement, x: number, y: number): Hit | null {
  for (const element of mirror.querySelectorAll<HTMLElement>("[data-property]")) {
    const rects = Array.from(element.getClientRects());
    const fragment = rects.findIndex((rect) =>
      x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom,
    );
    if (fragment >= 0) return { element, term: element.dataset.property as CssTerm, fragment };
  }
  return null;
}

type Timer = ReturnType<typeof setTimeout>;

export function CssEditorInput({ editor, scope, value, edit, run }: {
  editor: RefObject<HTMLTextAreaElement | null>;
  scope: Scope;
  value: string;
  edit: (value: string) => void;
  run: () => void;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const pending = useRef<Hit | null>(null);
  const [hovered, setHovered] = useState<Hit | null>(null);
  const showTimer = useRef<Timer | undefined>(undefined);
  const hideTimer = useRef<Timer | undefined>(undefined);
  const { id, open, show, hide } = useCssHelp(wrapper);
  const parts = useMemo(() => mirrorText(value), [value]);

  const anchorRect = useCallback(() => hovered?.element.getClientRects()[hovered.fragment] ?? null, [hovered]);
  const editorRect = useCallback(() => editor.current?.getBoundingClientRect() ?? null, [editor]);

  const syncMirror = useCallback(() => {
    const field = editor.current;
    const layer = mirror.current;
    if (!field || !layer) return;
    layer.style.width = `${field.clientWidth}px`;
    layer.style.height = `${field.clientHeight}px`;
    layer.style.left = `${field.clientLeft}px`;
    layer.scrollTop = field.scrollTop;
    layer.scrollLeft = field.scrollLeft;
  }, [editor]);

  useLayoutEffect(syncMirror, [syncMirror, value]);

  useEffect(() => {
    const field = editor.current;
    if (!field) return;
    const observer = new ResizeObserver(syncMirror);
    observer.observe(field);
    return () => observer.disconnect();
  }, [editor, syncMirror]);

  useEffect(() => () => {
    clearTimeout(showTimer.current);
    clearTimeout(hideTimer.current);
  }, []);

  function dismiss() {
    clearTimeout(showTimer.current);
    clearTimeout(hideTimer.current);
    hideTimer.current = undefined;
    pending.current = null;
    hide();
  }

  function leave() {
    clearTimeout(showTimer.current);
    pending.current = null;
    if (open && hideTimer.current === undefined) hideTimer.current = setTimeout(dismiss, 200);
  }

  function holdOpen() {
    clearTimeout(hideTimer.current);
    hideTimer.current = undefined;
  }

  function inspectPointer(event: PointerEvent<HTMLTextAreaElement>) {
    if (event.pointerType === "touch" || event.buttons || !mirror.current) return;
    const hit = propertyAt(mirror.current, event.clientX, event.clientY);
    if (!hit) {
      leave();
      return;
    }

    holdOpen();
    if (pending.current?.element === hit.element && pending.current.fragment === hit.fragment) return;

    clearTimeout(showTimer.current);
    pending.current = hit;
    if (open && hovered?.element === hit.element && hovered.fragment === hit.fragment) return;
    hide();
    showTimer.current = setTimeout(() => {
      setHovered(hit);
      show();
    }, 350);
  }

  return (
    <div className="editor-input" ref={wrapper}>
      <textarea ref={editor} id="mission-css" value={value}
        aria-label={`CSS declarations for #${scope}`} aria-describedby={open ? id : undefined}
        placeholder="/* Write your CSS here */"
        spellCheck={false} autoCorrect="off" autoCapitalize="off" maxLength={maxInput}
        onPointerMove={inspectPointer} onPointerLeave={leave} onPointerDown={dismiss}
        onScroll={() => { syncMirror(); dismiss(); }}
        onChange={(event) => { dismiss(); edit(event.target.value); }}
        onKeyDown={(event) => {
          dismiss();
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            event.preventDefault();
            run();
          }
        }} />
      <div className="editor-text-mirror" ref={mirror} aria-hidden="true">{parts}</div>
      {hovered && <CssTooltip term={hovered.term} id={id} open={open} anchorRect={anchorRect} outsideRect={editorRect}
        onPointerEnter={holdOpen} onPointerLeave={leave} />}
    </div>
  );
}
