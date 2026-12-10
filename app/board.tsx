"use client";

import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { deckDefaults, type Layout, readLayout, sameBox } from "@/lib/css-grid";
import { type Declarations, type Mission, modules } from "@/lib/missions";
import { Icon } from "./icons";

function BayLayout({ mission, declarations, node, hidden = false }: {
  mission: Mission;
  declarations: Declarations;
  node: RefObject<HTMLDivElement | null>;
  hidden?: boolean;
}) {
  useLayoutEffect(() => {
    const grid = node.current!;
    grid.style.cssText = `${deckDefaults} ${mission.setup.deck ?? ""} ${declarations.deck ?? ""}`;
    mission.items.forEach((id, index) => {
      (grid.children[index] as HTMLElement).style.cssText = `${mission.setup[id] ?? ""} ${declarations[id] ?? ""}`;
    });
  }, [node, mission, declarations]);

  return (
    <div ref={node} className={`bay-layout${hidden ? " bay-hidden" : ""}`} aria-hidden={hidden || undefined}>
      {mission.items.map((id) => {
        const module = modules[id];
        return (
          <div key={id} className={`piece tone-${module.color}`}>
            <div className="piece-body">
              <Icon name={module.icon} size={24} />
              <span>{module.name}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Rulers({ layout }: { layout: Layout }) {
  const linesFor = (axis: "columns" | "rows", length: number) => {
    const lanes = layout[axis];
    return [...new Set([...lanes.map((lane) => lane.start), lanes.at(-1)?.end ?? 0])]
      .filter((position) => position >= 0 && position <= length + 0.8);
  };

  return <div className="rulers" aria-hidden="true">
    {linesFor("columns", layout.width).map((position, index) =>
      <div key={position} className="column-line" style={{ left: position }}><span>{index + 1}</span></div>,
    )}
    {linesFor("rows", layout.height).map((position, index) =>
      <div key={position} className="row-line" style={{ top: position }}><span>{index + 1}</span></div>,
    )}
  </div>;
}

export interface MeasuredBay {
  current: Layout;
  target: Layout;
  alternate?: { current: Layout; target: Layout };
}

export function Board({ mission, declarations, compact, setCompact, measure }: {
  mission: Mission;
  declarations: Declarations;
  compact: boolean;
  setCompact: (compact: boolean) => void;
  measure: RefObject<(() => MeasuredBay | null) | null>;
}) {
  const area = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const otherCurrent = useRef<HTMLDivElement>(null);
  const otherTarget = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<MeasuredBay | null>(null);

  const read = useMemo(() => () => {
    if (!current.current || !target.current || !current.current.offsetWidth) return null;
    const alternate = mission.verifyAtCompact && otherCurrent.current && otherTarget.current
      ? { current: readLayout(otherCurrent.current), target: readLayout(otherTarget.current) }
      : undefined;
    return { current: readLayout(current.current), target: readLayout(target.current), alternate };
  }, [mission]);

  useLayoutEffect(() => {
    measure.current = read;
    setLayout(read());
    return () => { measure.current = null; };
  }, [declarations, compact, measure, read]);

  useEffect(() => {
    if (!area.current) return;
    const observer = new ResizeObserver(() => setLayout(read()));
    observer.observe(area.current);
    return () => observer.disconnect();
  }, [read]);

  return (
    <section className="board-panel" aria-labelledby="bay-title">
      <div className="panel-heading">
        <div className="panel-title"><Icon name="layout" size={18} /><h2 id="bay-title">Docking bay</h2></div>
        <span className="live-label"><i /> Live preview</span>
      </div>
      {mission.verifyAtCompact && (
        <div className="size-controls" aria-label="Bay size">
          <button type="button" aria-pressed={!compact} onClick={() => setCompact(false)}>Standard</button>
          <button type="button" aria-pressed={compact} onClick={() => setCompact(true)}>Compact</button>
        </div>
      )}
      <div className="board-frame">
        <div className="board-scene">
          <div className={`bay-window${compact ? " bay-compact" : ""}`}>
            <div ref={area} className="bay-area">
              {layout && <Rulers layout={layout.current} />}
              <div className="bay-clipping">
                <BayLayout mission={mission} declarations={declarations} node={current} />
                <BayLayout mission={mission} declarations={mission.solution} node={target} hidden />
                {layout?.target.modules.map((box, index) => {
                  const id = mission.items[index];
                  const item = modules[id];
                  const aligned = layout.current.modules[index] && sameBox(layout.current.modules[index], box);
                  return (
                    <div key={id} aria-hidden="true" className={`dock-target tone-${item.color}${aligned ? " dock-aligned" : ""}`} style={{
                      left: box.x, top: box.y, width: box.width, height: box.height,
                    }}>
                      <span className="target-body">
                        <Icon name={aligned ? "check" : "crosshair"} size={16} />
                        <span>{item.name}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
      {mission.verifyAtCompact && (
        <div className={`alternate-bay${compact ? " alternate-standard" : ""}`} aria-hidden="true">
          <BayLayout mission={mission} declarations={declarations} node={otherCurrent} hidden />
          <BayLayout mission={mission} declarations={mission.solution} node={otherTarget} hidden />
        </div>
      )}
      <div className="board-footer">
        <div className="legend"><span><i className="legend-piece" /> Module</span><span><i className="legend-target" /> Target</span></div>
        <span className="board-size">{layout ? `${layout.current.columns.length} × ${layout.current.rows.length} grid` : "Grid preview"}</span>
      </div>
      {layout && <p className="sr-only">
        {mission.items.map((id, index) => {
          const box = layout.target.modules[index];
          const piece = layout.current.modules[index];
          if (!box || !piece) return "";
          const { columns, rows } = layout.target;
          const column = columns.findIndex((lane) => Math.abs(lane.start - box.x) < 1);
          const row = rows.findIndex((lane) => Math.abs(lane.start - box.y) < 1);
          const columnEnd = columns.findIndex((lane) => Math.abs(lane.end - box.x - box.width) < 1);
          const rowEnd = rows.findIndex((lane) => Math.abs(lane.end - box.y - box.height) < 1);
          const position = column >= 0 && row >= 0 ? `starts at column ${column + 1}, row ${row + 1}` : "uses the blueprint coordinates";
          const extent = columnEnd >= column && rowEnd >= row ? ` and spans ${columnEnd - column + 1} columns by ${rowEnd - row + 1} rows` : "";
          return `${modules[id].name} target ${position}${extent}. ${sameBox(piece, box) ? "Aligned." : "Awaiting alignment."}`;
        }).join(" ")}
      </p>}
    </section>
  );
}
