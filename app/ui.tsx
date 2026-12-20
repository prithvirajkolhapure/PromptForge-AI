"use client";
import { useState, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import {
  BriefcaseBusiness,
  ChevronDown,
  ChartNoAxesCombined,
  CodeXml,
  GraduationCap,
  Megaphone,
  Palette,
  PenLine,
  Plane,
  Utensils,
  X,
  FileText,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { examples, identify, quality } from "@/lib/forge";

export function IconButton({
  label,
  icon: Icon,
  onClick,
  disabled,
  active,
  className = "",
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={"iconBtn " + className + (active ? " active" : "")}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      <Icon size={18} fill={active ? "currentColor" : "none"} />
    </button>
  );
}

export function Select<T extends string>({
  label,
  icon: Icon,
  value,
  choices,
  onChange,
  disabled,
}: {
  label: string;
  icon?: LucideIcon;
  value: T;
  choices: readonly T[];
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <label className="selectLabel">
      {label}
      <span className="selectField">
        {Icon && <Icon size={18} className="valueIcon" />}
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          disabled={disabled}
          className={Icon ? "withIcon" : ""}
          aria-label={label}
        >
          {choices.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <ChevronDown size={16} className="chevron" />
      </span>
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="switch"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span className="track">
        <span />
      </span>
      {children}
    </button>
  );
}

export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current;
    node?.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      node?.close();
      document.body.style.overflow = before;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-labelledby="modalTitle"
    >
      <div className="modalSurface">
        <div className="modalHeader">
          <h2 id="modalTitle">{title}</h2>
          <IconButton icon={X} label="Close" onClick={close} />
        </div>
        <div className="modalBody">{children}</div>
      </div>
    </dialog>
  );
}
const kinds: Record<string, [LucideIcon, string]> = {
  Coding: [CodeXml, "purple"],
  Writing: [PenLine, "blue"],
  Learning: [GraduationCap, "green"],
  Marketing: [Megaphone, "orange"],
  Design: [Palette, "pink"],
  Business: [BriefcaseBusiness, "blue"],
  Career: [BriefcaseBusiness, "orange"],
  Travel: [Plane, "purple"],
  Data: [ChartNoAxesCombined, "green"],
  Lifestyle: [Utensils, "pink"],
};
export function Example({
  item,
  load,
  full = false,
}: {
  item: (typeof examples)[number];
  load: (s: string) => void;
  full?: boolean;
}) {
  const [Icon, color] = kinds[item.name] || [FileText, "purple"];
  return (
    <button className={"example" + (full ? " full" : "")} onClick={() => load(item.text)}>
      <span className={"chipIcon " + color}>
        <Icon size={21} />
      </span>
      <span className="exampleText">
        <strong>{full ? item.title : item.name}</strong>
        <span>{item.text}</span>
        {full && <small>{item.name}</small>}
      </span>
    </button>
  );
}
export function Analysis({
  input,
  output,
  compareFirst,
}: {
  input: string;
  output: string;
  compareFirst: boolean;
}) {
  const [tab, setTab] = useState(compareFirst ? "Compare text" : "Score");
  const a = quality(input),
    b = quality(output);
  return (
    <>
      <div className="filters">
        {["Score", "Compare text"].map((t) => (
          <button key={t} className={tab === t ? "chosen" : ""} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === "Score" ? (
        <>
          <p className="description">
            Estimated prompt quality for {identify(input).name.toLowerCase()}. These checks look for common
            wording and structure. They can miss context and don’t predict answer accuracy.
          </p>
          <div className="metricHead">
            <strong>Quality score</strong>
            <span>
              Original <b>{a.total}/100</b>
            </span>
            <span>
              Optimized <b>{b.total}/100</b>
            </span>
          </div>
          {a.metrics.map((m, i) => (
            <div className="metric" key={m.name}>
              <details>
                <summary>
                  <strong>{m.name}</strong>
                </summary>
                <small>{m.tip}</small>
                {m.checks.map(([label, ok], j) => (
                  <small key={label}>
                    {label} · {ok ? "yes" : "no"} / {b.metrics[i].checks[j][1] ? "yes" : "no"}
                  </small>
                ))}
              </details>
              {[m, b.metrics[i]].map((v, j) => (
                <div className="meter" key={j}>
                  <span>
                    <i style={{ width: v.points * 5 + "%" }} />
                  </span>
                  {v.points}/20
                </div>
              ))}
            </div>
          ))}
          <p className="caption">
            Each of the 20 checks is worth 5 points. Expand a category to see the wording signals found in
            each version.
          </p>
        </>
      ) : (
        <div className="comparison">
          {[input, output].map((s, i) => (
            <section key={i}>
              <h3>
                {i ? "Optimized" : "Original"} · {s.trim().split(/\s+/).length} words
              </h3>
              <div className="compareText">{s}</div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
