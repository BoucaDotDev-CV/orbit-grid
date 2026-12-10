"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { deckDefaults, maxInput, prepareDraft, sameBox, sameLayout } from "@/lib/css-grid";
import { type Declarations, type Scope, missions, modules, sectors } from "@/lib/missions";
import { Board, type MeasuredBay } from "./board";
import { CssHelpProvider, CssReferenceText } from "./css-help";
import { Icon } from "./icons";

const saveKey = "orbit-grid-campaign-v1";
const perSector = 8;
const total = missions.length;
const emptyDraft: Declarations = {};
const number = (index: number) => String(index + 1).padStart(2, "0");

type Campaign = {
  current: number;
  completed: number[];
  drafts: Partial<Record<number, Declarations>>;
};

const initialCampaign: Campaign = { current: 0, completed: [], drafts: {} };

function readCampaign(): Campaign {
  try {
    const raw = JSON.parse(localStorage.getItem(saveKey) ?? "null");
    if (!raw || typeof raw !== "object") return initialCampaign;
    const validIndex = (id: unknown): id is number => typeof id === "number" && Number.isInteger(id) && id >= 0 && id < total;
    const drafts: Campaign["drafts"] = {};
    for (let index = 0; index < total; index++) {
      const entry = raw.drafts?.[index];
      if (!entry || typeof entry !== "object") continue;
      const recovered: Declarations = {};
      for (const scope of Object.keys(missions[index].solution) as Scope[]) {
        if (typeof entry[scope] === "string") recovered[scope] = entry[scope].slice(0, maxInput);
      }
      drafts[index] = recovered;
    }
    return {
      current: validIndex(raw.current) ? raw.current : 0,
      completed: Array.isArray(raw.completed) ? [...new Set<number>(raw.completed.filter(validIndex))] : [],
      drafts,
    };
  } catch {
    return initialCampaign;
  }
}

function MissionLog({ current, completed, select }: {
  current: number;
  completed: number[];
  select: (index: number) => void;
}) {
  const active = Math.floor(current / perSector);
  return (
    <div className="sector-list">
      {sectors.map((sector, index) => {
        const first = index * perSector;
        const sectorMissions = missions.slice(first, first + perSector);
        const nextOffset = sectorMissions.findIndex((_, offset) => !completed.includes(first + offset));
        const solved = completed.filter((id) => Math.floor(id / perSector) === index).length;
        return (
          <div className={`sector${active === index ? " sector-active" : ""}`} key={sector.title}>
            <button type="button" className="sector-button" aria-expanded={active === index} onClick={() => {
              if (active !== index) {
                select(first + Math.max(0, nextOffset));
              }
            }}>
              <span className="sector-icon"><Icon name={sector.icon} size={19} /></span>
              <span className="sector-text"><strong>{sector.title}</strong><small>{sector.topic}</small></span>
              <span className="sector-count">{solved}/{perSector}</span>
            </button>
            {active === index && (
              <div className="mission-picker" aria-label={`${sector.title} missions`}>
                {sectorMissions.map((mission, offset) => {
                  const id = first + offset;
                  return <button type="button" key={mission.title} className={completed.includes(id) ? "mission-done" : ""} title={mission.title}
                    aria-label={`Mission ${id + 1}, ${mission.title}${completed.includes(id) ? ", completed" : ""}`}
                    aria-current={current === id ? "step" : undefined} onClick={() => select(id)}>{number(id)}</button>;
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const reference = [
  ["Place a module", "grid-column: 2 / span 3;\ngrid-row: 1 / 3;", "Lines mark cell edges. A negative line number counts backward from the end of the explicit grid. Use row start, column start, row end, and column end in grid-area."],
  ["Size the deck", "grid-template-columns: repeat(3, 1fr);\ngap: 12px;", "Fractional units divide the available space. Use minmax() for a minimum and a maximum. An auto-fit repeat collapses empty tracks, while auto-fill reserves them."],
  ["Plan named areas", 'grid-template-areas: "relay cargo"\n                     "relay sensor";', "Each quoted string is a row. A dot makes an empty cell. Use grid-area on a module to assign it to a named rectangle."],
  ["Control auto-placement", "grid-auto-flow: row dense;\ngrid-auto-rows: 64px;", "Auto-placement fills rows by default. Dense can fill earlier gaps. Set grid-auto-columns or grid-auto-rows to size tracks created outside the explicit grid."],
];

function Dialog({ open, onClose, title, children }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode;
}) {
  const element = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = element.current;
    if (open && dialog && !dialog.open) dialog.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return <dialog ref={element} onClose={onClose} aria-label={title} className="dialog">
    <div className="dialog-heading">
      <h2>{title}</h2>
      <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button>
    </div>
    {children}
  </dialog>;
}

type Feedback = { kind: "idle" | "error" | "success"; text: string };
const idle: Feedback = { kind: "idle", text: "Run your CSS to check the docking alignment." };

export function OrbitGame() {
  const [campaign, setCampaign] = useState(initialCampaign);
  const [loaded, setLoaded] = useState(false);
  const [selectedScope, setSelectedScope] = useState<Scope | null>(null);
  const [hint, setHint] = useState(false);
  const [compact, setCompact] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(idle);
  const [dialog, setDialog] = useState<"reference" | "missions" | null>(null);
  const measures = useRef<(() => MeasuredBay | null) | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);

  const { current, completed } = campaign;
  const mission = missions[current];
  const sector = sectors[Math.floor(current / perSector)];
  const scopes = Object.keys(mission.solution) as Scope[];
  const scope = selectedScope && scopes.includes(selectedScope) ? selectedScope : scopes[0];
  const draft = campaign.drafts[current] ?? emptyDraft;
  const candidate = useMemo(() => prepareDraft(mission, draft), [mission, draft]);
  const code = draft[scope] ?? "";
  const completedCurrent = completed.includes(current);
  const progress = Math.round(completed.length / total * 100);

  useEffect(() => {
    setCampaign(readCampaign());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(saveKey, JSON.stringify(campaign));
    } catch {
      // The campaign remains playable when browser storage is disabled.
    }
  }, [campaign, loaded]);

  function select(index: number, focus = false) {
    setCampaign((previous) => ({ ...previous, current: index }));
    setSelectedScope(null);
    setFeedback(idle);
    setHint(false);
    setCompact(false);
    if (focus) titleRef.current?.focus();
  }

  function edit(value: string) {
    setCampaign((previous) => ({
      ...previous,
      drafts: { ...previous.drafts, [current]: { ...previous.drafts[current], [scope]: value } },
    }));
    if (feedback.kind !== "idle") setFeedback(idle);
  }

  function run() {
    const measurement = measures.current?.();
    if (!measurement) return;
    if (candidate.errors.length) {
      setFeedback({ kind: "error", text: candidate.errors[0] });
      return;
    }
    const missing = (Object.keys(mission.require ?? {}) as Scope[]).find((key) => {
      const valid = (candidate.declarations[key] ?? "").toLowerCase();
      return mission.require?.[key]?.some((token) => !valid.includes(token));
    });
    if (missing) {
      setFeedback({ kind: "error", text: `Use ${mission.require![missing]!.join(" and ")} in the #${missing} rule.` });
      return;
    }
    const { current: visible, target, alternate } = measurement;
    const aligned = visible.modules.filter((box, index) => sameBox(box, target.modules[index])).length;
    if (!sameLayout(visible, target)) {
      setFeedback({ kind: "error", text: aligned === mission.items.length
        ? "The modules line up. Check the deck’s track sizes and spacing."
        : `${aligned} of ${mission.items.length} modules aligned. Match each module to its dashed target.` });
      return;
    }
    if (alternate && !sameLayout(alternate.current, alternate.target)) {
      setFeedback({ kind: "error", text: `This size is aligned. Switch to the ${compact ? "Standard" : "Compact"} bay and check it there.` });
      return;
    }
    setCampaign((previous) => previous.completed.includes(current)
      ? previous : { ...previous, completed: [...previous.completed, current] });
    setFeedback({ kind: "success", text: completed.length === total || (completed.length === total - 1 && !completedCurrent)
      ? "Campaign complete. All 48 missions are cleared!"
      : "Mission cleared. All modules are aligned." });
  }

  return (
    <CssHelpProvider>
      <header className="site-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-mark"><Icon name="orbit" size={27} /></span>
            <div><strong>Orbit<span>Grid</span></strong><small>CSS GRID TRAINING</small></div>
          </div>
          <div className="header-actions">
            <button type="button" className="quiet-button mobile-log" onClick={() => setDialog("missions")}><Icon name="list" size={17} /> Missions</button>
            <button type="button" className="quiet-button" onClick={() => setDialog("reference")}><Icon name="book" size={17} /> Grid reference</button>
          </div>
        </div>
      </header>

      <main className="shell">
        <div className="topline">
          <div className="breadcrumbs"><span>Campaign</span><Icon name="chevron" size={13} /><strong>{sector.title}</strong></div>
          <div className="global-progress" aria-label={`${completed.length} out of ${total} missions complete`}>
            <div className="progress-meter" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
            <span><strong>{completed.length}</strong><span className="progress-total"> / {total} cleared</span></span>
          </div>
        </div>

        <div className="game-grid">
          <aside className="sidebar" aria-label="Mission log">
            <div className="sidebar-heading"><Icon name="list" size={18} /><h2>Mission log</h2></div>
            <MissionLog current={current} completed={completed} select={select} />
          </aside>

          <section className="mission-intro" aria-labelledby="mission-title">
            <div className="mission-meta">
              <span className="mission-label">MISSION {number(current)}</span>
              {completedCurrent && <span className="cleared-label"><Icon name="check" size={15} /> Cleared</span>}
            </div>
            <h1 id="mission-title" ref={titleRef} tabIndex={-1}>{mission.title}</h1>
            <span className="concept"><Icon name="code" size={15} /><span><CssReferenceText key={current} value={mission.concept} label /></span></span>
            <p className="brief"><CssReferenceText key={current} value={mission.brief} /></p>
          </section>

          <div className="board-slot">
            <Board key={current} mission={mission} declarations={candidate.declarations} compact={compact} setCompact={setCompact} measure={measures} />
          </div>

          <section className="workbench" aria-label="Mission controls">
            <div className="editor">
              <div className="panel-heading editor-heading">
                <div className="panel-title"><Icon name="terminal" size={19} /><h2>CSS editor</h2></div>
                <span className="file-name">mission.css</span>
              </div>
              {scopes.length > 1 && <div className="scope-controls" aria-label="Editable CSS rules">
                {scopes.map((id) => (
                  <button type="button" aria-pressed={scope === id} key={id} onClick={() => setSelectedScope(id)}>
                    #{id}{draft[id]?.trim() && <i aria-hidden="true" />}
                  </button>
                ))}
              </div>}
              <div className="code-frame">
                <div className="line"><span aria-hidden="true">1</span><code><b>#{scope}</b> {"{"}</code></div>
                <div className="input-row">
                  <div className="line-numbers" aria-hidden="true">2<br />3<br />4<br />5</div>
                  <textarea ref={textarea} key={`${current}/${scope}`} id="mission-css" value={code}
                    aria-label={`CSS declarations for #${scope}`} placeholder="/* Write your CSS here */"
                    spellCheck={false} autoCorrect="off" autoCapitalize="off" maxLength={maxInput}
                    onChange={(event) => edit(event.target.value)} onKeyDown={(event) => {
                      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                        event.preventDefault();
                        run();
                      }
                    }} />
                </div>
                <div className="line"><span aria-hidden="true">6</span><code>{"}"}</code></div>
              </div>
              <div className="editor-toolbar">
                <button type="button" className="icon-button" aria-label="Reset this CSS rule" title="Reset this CSS rule"
                  onClick={() => { edit(""); textarea.current?.focus(); }}><Icon name="reset" size={17} /></button>
                <button type="button" className="quiet-button hint-button" aria-expanded={hint} aria-controls="mission-hint"
                  onClick={() => setHint(!hint)}><Icon name="bulb" size={17} /> Hint</button>
                <button type="button" className="primary-button" onClick={run}><Icon name="play" size={17} /> Run CSS</button>
              </div>
            </div>

            <div id="mission-hint" className="hint-panel" hidden={!hint}><Icon name="bulb" size={19} /><p><CssReferenceText key={current} value={mission.hint} /></p></div>

            <div className={`feedback feedback-${feedback.kind}`} role="status">
              <Icon name={feedback.kind === "success" ? "check" : "info"} size={18} />
              <span>{feedback.text}</span>
            </div>

            <div className="workbench-bottom">
              <details className="starting-css" key={current}>
                <summary>Starting CSS</summary>
                <div>{(["deck", ...mission.items] as Scope[]).map((id) => {
                  const rules = `${id === "deck" ? `display: grid; ${deckDefaults} ` : ""}${mission.setup[id] ?? ""}`;
                  if (!rules.trim()) return null;
                  return <pre key={id}>{`#${id} {\n  ${rules.trim().replace(/;\s*(?=\S)/g, ";\n  ")}\n}`}</pre>;
                })}</div>
              </details>
              <span className="keyboard-hint"><kbd>Ctrl / ⌘</kbd><span>+</span><kbd>Enter</kbd></span>
            </div>

            {(current > 0 || completedCurrent) && (
              <div className="mission-navigation">
                {current > 0 && <button type="button" className="quiet-button" onClick={() => select(current - 1, true)}>Previous mission</button>}
                {current < total - 1 && completedCurrent && <button type="button" className="next-button" onClick={() => select(current + 1, true)}>Next mission</button>}
                {current === total - 1 && completedCurrent && completed.length < total &&
                  <button type="button" className="next-button" onClick={() => select(missions.findIndex((_, id) => !completed.includes(id)), true)}>Next unfinished mission</button>}
              </div>
            )}
          </section>
        </div>
        <footer className="site-footer">
          <span><Icon name="orbit" size={17} /> Orbit Grid</span>
          <span>Progress saves in this browser.</span>
        </footer>
      </main>

      <Dialog open={dialog === "reference"} onClose={() => setDialog(null)} title="Grid reference">
        <div className="reference-content">{reference.map(([title, sample, description]) => (
          <section key={title}><h3>{title}</h3><p>{description}</p><pre>{sample}</pre></section>
        ))}</div>
      </Dialog>
      <Dialog open={dialog === "missions"} onClose={() => setDialog(null)} title="Mission log">
        <MissionLog current={current} completed={completed} select={(index) => {
          const sameSector = Math.floor(index / perSector) === Math.floor(current / perSector);
          select(index);
          if (sameSector) setDialog(null);
        }} />
      </Dialog>
    </CssHelpProvider>
  );
}
