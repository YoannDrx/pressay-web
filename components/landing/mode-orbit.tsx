"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

type Row = { name: string; plan: string; output: string };

/**
 * Modes laid out on an orbit around the shortcut key. Each mode is a tab;
 * choosing one rewrites the spoken sentence in that shape. Arrow keys move
 * between modes, as in any tab list.
 */
export function ModeOrbit({ rows, label, spokenLabel, spoken, outputLabel }: {
  rows: readonly Row[];
  label: string;
  spokenLabel: string;
  spoken: string;
  outputLabel: string;
}) {
  const [active, setActive] = useState(1);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const select = (index: number) => {
    const next = (index + rows.length) % rows.length;
    setActive(next);
    tabs.current[next]?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key in moves) { event.preventDefault(); select(active + moves[event.key]); }
    else if (event.key === "Home") { event.preventDefault(); select(0); }
    else if (event.key === "End") { event.preventDefault(); select(rows.length - 1); }
  };
  const row = rows[active];
  return (
    <div className="orbit-wrap">
      <div className="orbit" style={{ "--count": rows.length } as CSSProperties}>
        <div className="orbit-ring" aria-hidden="true" />
        <div className="orbit-ring orbit-ring-outer" aria-hidden="true" />
        <div className="orbit-core" aria-hidden="true"><span>⌥</span><small>pressay</small></div>
        <div className="orbit-tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
          {rows.map((item, index) => (
            <button
              key={item.name}
              ref={(element) => { tabs.current[index] = element; }}
              type="button"
              role="tab"
              id={`mode-tab-${index}`}
              aria-selected={index === active}
              aria-controls="mode-panel"
              tabIndex={index === active ? 0 : -1}
              className="orbit-mode"
              style={{ "--i": index } as CSSProperties}
              onClick={() => setActive(index)}
            >
              {item.name}
              <span className="plan-tag" data-plan={item.plan}>{item.plan}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mode-sheet" role="tabpanel" id="mode-panel" aria-labelledby={`mode-tab-${active}`}>
        <div className="mode-spoken">
          <span>{spokenLabel}</span>
          <p>{spoken}</p>
        </div>
        <div className="mode-output">
          <span>{outputLabel} · {row.name}</span>
          <p key={row.name}>{row.output}</p>
        </div>
      </div>
    </div>
  );
}
