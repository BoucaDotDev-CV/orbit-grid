import { type CssTerm } from "./css-reference";
import { type Declarations, type Mission, type Scope } from "./missions";

const deckProperties = new Set<string>([
  "grid", "grid-template", "grid-template-columns", "grid-template-rows", "grid-template-areas",
  "grid-auto-rows", "grid-auto-columns", "grid-auto-flow", "gap", "row-gap", "column-gap",
] satisfies CssTerm[]);
const moduleProperties = new Set<string>([
  "grid-area", "grid-column", "grid-column-start", "grid-column-end",
  "grid-row", "grid-row-start", "grid-row-end", "order",
] satisfies CssTerm[]);

export function isGridProperty(property: string): property is CssTerm {
  return deckProperties.has(property) || moduleProperties.has(property);
}

export const deckDefaults = "grid-template: repeat(5, minmax(0, 1fr)) / repeat(6, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); grid-auto-columns: minmax(0, 1fr);";
export const maxInput = 1400;

export function parseDeclarations(source: string, scope: Scope) {
  const valid: string[] = [];
  const errors: string[] = [];
  if (source.replace(/\/\*[\s\S]*?\*\//g, "").includes("/*")) {
    errors.push("Close your CSS comment with */.");
  }

  for (const statement of source.replace(/\/\*[\s\S]*?\*\//g, "").split(";")) {
    if (!statement.trim()) continue;
    const colon = statement.indexOf(":");
    const property = statement.slice(0, Math.max(0, colon)).trim().toLowerCase();
    const value = statement.slice(colon + 1).trim();

    if (colon < 1) {
      errors.push("Use a property and a value, like grid-column: 2;");
    } else if (!(scope === "deck" ? deckProperties : moduleProperties).has(property)) {
      errors.push(`${property || "This property"} is unavailable in the #${scope} rule.`);
    } else if (
      !/^[\w\s.,%()\[\]'"\/+*\-]+$/.test(value) ||
      /\b(?:url|var|attr|env)\s*\(/i.test(value) ||
      [...value.matchAll(/\b(?:repeat\(\s*|span\s+)(\d+)/gi)].some((match) => Number(match[1]) > 24) ||
      [...value.matchAll(/(?:^|[^\w.\d])-?(\d+)(?![\w.\d])/g)].some((match) => Number(match[1]) > 64) ||
      !CSS.supports(property, value)
    ) {
      errors.push(`Check the value for ${property} and separate declarations with a semicolon.`);
    } else {
      valid.push(`${property}: ${value};`);
    }
  }

  return { css: valid.join(" "), errors };
}

export function prepareDraft(mission: Mission, draft: Declarations) {
  const declarations: Declarations = {};
  const errors: string[] = [];

  for (const scope of Object.keys(mission.solution) as Scope[]) {
    const result = parseDeclarations(draft[scope] ?? "", scope);
    declarations[scope] = result.css;
    if (result.errors.length) errors.push(result.errors[0]);
  }

  return { declarations, errors };
}

type Box = { x: number; y: number; width: number; height: number };
type Lane = { start: number; end: number };

export interface Layout {
  width: number;
  height: number;
  columns: Lane[];
  rows: Lane[];
  modules: Box[];
}

function readLanes(tracks: string, gap: string, basis: number) {
  const sizes = tracks.replace(/\[[^\]]*\]/g, "").match(/-?[\d.]+px/g) ?? [];
  const gapSize = Number.parseFloat(gap) || 0;
  const pixels = gap.endsWith("%") ? gapSize * basis / 100 : gapSize;
  let cursor = 0;
  return sizes.map((size) => {
    const start = cursor;
    const end = start + Number.parseFloat(size);
    cursor = end + pixels;
    return { start, end };
  });
}

export function readLayout(node: HTMLDivElement): Layout {
  const { x, y, width, height } = node.getBoundingClientRect();
  const style = getComputedStyle(node);
  return {
    width, height,
    columns: readLanes(style.gridTemplateColumns, style.columnGap, width),
    rows: readLanes(style.gridTemplateRows, style.rowGap, height),
    modules: Array.from(node.children, (element) => {
      const box = element.getBoundingClientRect();
      return { x: box.x - x, y: box.y - y, width: box.width, height: box.height };
    }),
  };
}

export const close = (first: number, second: number) => Math.abs(first - second) <= 0.8;

export function sameBox(first: Box, second: Box) {
  return close(first.x, second.x) && close(first.y, second.y) &&
    close(first.width, second.width) && close(first.height, second.height);
}

export function sameTracks(first: Layout, second: Layout) {
  return (["columns", "rows"] as const).every((axis) => {
    const candidate = first[axis];
    const target = second[axis];
    return candidate.length === target.length && candidate.every((lane, index) =>
      close(lane.start, target[index].start) && close(lane.end, target[index].end),
    );
  });
}

export function sameLayout(first: Layout, second: Layout) {
  return sameTracks(first, second) && first.modules.every((box, index) => sameBox(box, second.modules[index]));
}
