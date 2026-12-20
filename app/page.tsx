"use client";
import { useState, useRef, useEffect } from "react";
import {
  Bookmark,
  Check,
  ChevronDown,
  Clipboard,
  Copy,
  Globe,
  History,
  LayoutGrid,
  Maximize2,
  PenLine,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  WandSparkles,
  X,
  LoaderCircle,
  ShieldAlert,
  ChartNoAxesColumn,
  SquarePen,
  Languages,
  AudioLines,
  BookOpen,
  FlaskConical,
  Columns2,
  RotateCcw,
  UserRound,
  MessageCircleQuestion,
  Layers,
  CircleHelp,
  Paintbrush,
  BriefcaseBusiness,
  Zap,
} from "lucide-react";
import {
  defaults,
  examples,
  identify,
  questions,
  languages,
  tones,
  quality,
  targets,
  styles,
  redact,
} from "@/lib/forge";
import type { Options, Version } from "@/lib/forge";
import { DocumentArt, Waves } from "./art";
import { useWorkspace } from "./use-workspace";
import type { ResponseInfo } from "./use-workspace";
import { IconButton, Modal, Example, Select, Switch, Analysis } from "./ui";

const navigation = [
  ["Optimizer", WandSparkles],
  ["Templates", LayoutGrid],
  ["History", History],
  ["Saved", Bookmark],
] as const;
type Page = (typeof navigation)[number][0];
type Dialog =
  | "preferences"
  | "profile"
  | "clarify"
  | "privacy"
  | "input"
  | "output"
  | "analysis"
  | "delete"
  | "test"
  | "custom"
  | "guide"
  | "paste"
  | null;
const headlines: Record<Page, string[]> = {
  Optimizer: ["Prompt Optimizer", "Turn your ideas into clear, effective AI prompts."],
  Templates: ["Prompt Templates", "Choose a starting point and adapt it to your task."],
  History: ["Prompt History", "Revisit previous prompts and compare your versions."],
  Saved: ["Saved Prompts", "Your bookmarked prompts, ready to use again."],
};
const styleIcons = {
  Detailed: Layers,
  Quick: Zap,
  Creative: Paintbrush,
  Professional: BriefcaseBusiness,
  Advanced: SlidersHorizontal,
};
const initialEdits: Record<string, string> = {};

export default function Page() {
  const w = useWorkspace();
  const {
    options: opts,
    setOptions,
    input,
    setInput,
    current,
    setCurrent,
    prefs,
    setPrefs,
    toast,
    message,
    busy,
  } = w;
  const [compareFirst, setCompareFirst] = useState(false);
  const [page, setPage] = useState<Page>("Optimizer");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [answers, setAnswers] = useState(initialEdits);
  const [search, setSearch] = useState(""),
    [category, setCategory] = useState("All");
  const [deletion, setDeletion] = useState<Version | null>(null);
  const [copied, setCopied] = useState(false);
  const [isMac, setMac] = useState(false);
  const [test, setTest] = useState<ResponseInfo[] | string | null>(null);
  const [testing, setTesting] = useState(false);

  const [clipboard, setClipboard] = useState("");
  const editor = useRef<HTMLTextAreaElement>(null);
  const outputPanel = useRef<HTMLDivElement>(null);
  const output = current?.output || "";
  const isEdited = !!current && w.records.some((r) => r.id === current.id && r.output !== output);
  const saved = !!current?.saved && !isEdited;
  const pendingQuestions = questions(input, opts);
  const sensitive = [input, opts.context, ...Object.values(answers)].some((v) => redact(v).flags.length);

  const subtype = identify(input);

  const isDirty =
    current &&
    (input !== current.input ||
      Object.keys(opts).some((k) => opts[k as keyof Options] !== current[k as keyof Options]));
  const isFiltered = (s: string) => s.toLowerCase().includes(search.toLowerCase().trim());
  const filtered = w.records.filter(
    (i) => (page !== "Saved" || i.saved) && isFiltered([i.input, i.output, i.target, i.style].join(" ")),
  );
  const filteredExamples = examples.filter(
    (i) => (category === "All" || i.name === category) && isFiltered([i.name, i.title, i.text].join(" ")),
  );
  const initials = (w.account || "My workspace")
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  useEffect(() => {
    setMac(/Mac|iPhone|iPad/i.test(navigator.platform));
    function sync() {
      const tab = navigation.find(([id]) => id.toLowerCase() === location.hash.slice(1));
      setPage(tab?.[0] || "Optimizer");
      setCategory("All");
      setSearch("");
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function navigate(to: Page) {
    setPage(to);
    setCategory("All");
    setSearch("");
    setDialog(null);
    if (location.hash.slice(1) !== to.toLowerCase()) location.hash = to.toLowerCase();
    window.scrollTo(0, 0);
  }
  function load(text: string) {
    if (busy) {
      message("Wait for the current prompt to finish.");
      return;
    }
    setInput(text.slice(0, 5000));
    setAnswers({});
    setCurrent(null);
    setTest(null);
    setCopied(false);
    setOptions((o) => ({ ...o, context: "" }));
    navigate("Optimizer");
    requestAnimationFrame(() => editor.current?.focus({ preventScroll: true }));
  }
  function updateText(text: string) {
    if (input !== text) {
      setAnswers({});
      setCopied(false);
    }
    setInput(text.slice(0, 5000));
    if (!text) setCurrent(null);
  }
  function editOutput(text: string) {
    if (current) setCurrent({ ...current, output: text.slice(0, 16000) });
    setCopied(false);
  }
  function close() {
    setDialog(null);
  }
  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) throw Error();
      updateText(text);
      editor.current?.focus();
      if (text.length > 5000) message("Pasted the first 5,000 characters.");
    } catch {
      setClipboard("");
      setDialog("paste");
    }
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const node = document.createElement("textarea");
      node.value = value;
      node.style.cssText = "position:fixed;left:-200vw;top:0";
      (document.querySelector<HTMLDialogElement>("dialog[open]") || document.body).appendChild(node);
      node.select();
      const ok = document.execCommand("copy");
      node.remove();
      if (!ok) {
        message("Select the prompt to copy it manually.");
        return;
      }
    }
    message("Prompt copied");
    if (value === output) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }
  async function finish(text: string, options: Options, details: Record<string, string>) {
    close();
    setTest(null);
    setCopied(false);

    const response = await w.generate(text.trim(), options, details);
    if (response) {
      setInput(text.trim());
      setAnswers(details);
      setOptions(options);
      if (matchMedia("(max-width: 800px)").matches)
        requestAnimationFrame(() =>
          outputPanel.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
        );
    }
  }
  function run(skip = false, details = answers) {
    if (!input.trim()) {
      message("Enter an idea or choose an example first.");
      editor.current?.focus();
      return;
    }
    if (busy || !w.ready) return;
    if (prefs.guided && pendingQuestions.length && !skip) {
      setDialog("clarify");
      return;
    }
    const values = Object.fromEntries(
      Object.entries(details).filter(([k, v]) => v.trim() && pendingQuestions.some(([key]) => key === k)),
    );
    if ([input, opts.context, ...Object.values(values)].some((t) => redact(t).flags.length)) {
      setAnswers(values);
      setDialog("privacy");
      return;
    }
    void finish(input, opts, values);
  }
  function mask() {
    void finish(
      redact(input).clean,
      { ...opts, context: redact(opts.context).clean },
      Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, redact(v).clean])),
    );
  }
  async function runBoth() {
    if (!current || testing || w.engine === "Local") return;
    if ([current.input, output].some((v) => redact(v).flags.length)) {
      setTest("Mask sensitive information first.");
      return;
    }
    setTesting(true);
    setTest(null);
    try {
      setTest(await Promise.all([w.run(current.input), w.run(output)]));
    } catch (e) {
      setTest(e instanceof Error ? e.message : "Test failed. Please try again.");
    } finally {
      setTesting(false);
    }
  }
  function openVersion(v: Version) {
    if (busy) {
      message("Wait for the current prompt to finish.");
      return;
    }
    w.open(v);
    setAnswers(v.answers);
    setTest(null);
    navigate("Optimizer");
  }
  const controls = (
    <>
      <Select
        label="Target AI"
        icon={Globe}
        value={opts.target}
        choices={targets}
        onChange={(target) => setOptions({ ...opts, target })}
        disabled={busy}
      />
      <Select
        label="Prompt style"
        icon={styleIcons[opts.style]}
        value={opts.style}
        choices={styles}
        onChange={(style) => setOptions({ ...opts, style })}
        disabled={busy}
      />
    </>
  );
  const customControls = (
    <>
      <div className="pair">
        <Select
          label="Response language"
          icon={Languages}
          value={opts.language}
          choices={languages}
          onChange={(language) => setOptions({ ...opts, language })}
        />
        <Select
          label="Tone"
          icon={AudioLines}
          value={opts.tone}
          choices={tones}
          onChange={(tone) => setOptions({ ...opts, tone })}
        />
      </div>
      <label className="textLabel">
        Extra context <small>Optional</small>
        <textarea
          maxLength={800}
          value={opts.context}
          placeholder="Audience, requirements, deadline or constraints…"
          onChange={(e) => setOptions({ ...opts, context: e.target.value })}
        />
      </label>
      <p className="caption">
        Context applies to this draft. In local mode, language sets the language requested from the target AI.
      </p>
    </>
  );
  const customOn = opts.context.trim() || opts.tone !== "Auto" || opts.language !== "Auto";
  const clear = <IconButton label="Clear prompt" icon={Trash2} onClick={() => load("")} disabled={busy} />;
  const outputTools = (
    <div className="tools">
      <IconButton
        icon={Bookmark}
        label={saved ? "Remove from Saved" : isEdited ? "Save as new version" : "Save prompt"}
        onClick={() => current && w.bookmark(current, true)}
        disabled={!output.trim() || busy}
        active={saved}
      />
      <IconButton
        icon={copied ? Check : Copy}
        label={copied ? "Copied" : "Copy prompt"}
        onClick={() => copy(output)}
        disabled={!output.trim() || busy}
      />
      <span className="divider" />
      <IconButton
        icon={Maximize2}
        label="Expand optimized prompt"
        onClick={() => setDialog("output")}
        disabled={!current || busy}
      />
    </div>
  );

  return (
    <>
      <header className="topbar">
        <div className="shell topInner">
          <button onClick={() => navigate("Optimizer")} className="brand" aria-label="PromptForge AI home">
            <img src="/favicon.svg" alt="" width="37" height="37" />
            PromptForge<span>AI</span>
          </button>
          <nav aria-label="Main navigation">
            {navigation.map(([id, Icon]) => (
              <button onClick={() => navigate(id)} key={id} aria-current={page === id ? "page" : undefined}>
                <Icon size={18} />
                {id}
              </button>
            ))}
          </nav>
          <div className="account">
            <IconButton icon={Settings} label="Settings" onClick={() => setDialog("preferences")} />
            <span className="divider" />
            <button className="avatar" aria-label="My profile" onClick={() => setDialog("profile")}>
              {initials || <UserRound size={18} />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <div className="heroArt">
          <Waves />
        </div>
        <div className="shell">
          <section className="hero">
            <h1>{headlines[page][0]}</h1>
            <p>{headlines[page][1]}</p>
          </section>
          {page === "Optimizer" ? (
            <>
              <div className="workspace">
                <section className="panel inputPanel" aria-label="Original prompt">
                  <div className="panelHead">
                    <h2>
                      <SquarePen size={20} />
                      Your prompt
                    </h2>
                    <div className="tools">
                      {input ? (
                        clear
                      ) : (
                        <button className="inline paste" onClick={paste}>
                          <Clipboard size={16} />
                          Paste
                        </button>
                      )}
                      <span className="divider" />
                      <IconButton
                        icon={Maximize2}
                        label="Expand your prompt"
                        onClick={() => setDialog("input")}
                        disabled={busy}
                      />
                    </div>
                  </div>
                  <div className="entry">
                    <textarea
                      aria-label="Your prompt"
                      ref={editor}
                      placeholder="Type or paste your prompt here..."
                      maxLength={5000}
                      disabled={busy}
                      value={input}
                      onChange={(e) => updateText(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                          e.preventDefault();
                          run();
                        }
                      }}
                    />
                    {sensitive && (
                      <div className="warning">
                        <ShieldAlert size={16} />
                        Possible sensitive details. Review before optimizing.
                      </div>
                    )}
                    <div className="entryRow">
                      <Switch checked={prefs.guided} onChange={(guided) => setPrefs({ ...prefs, guided })}>
                        Clarify first
                      </Switch>
                      <button
                        className="subtleHelp"
                        aria-label="How clarification works"
                        title="How clarification works"
                        onClick={() => setDialog("guide")}
                      >
                        <CircleHelp size={15} />
                      </button>
                      <span className="counter">{input.length.toLocaleString("en-US")} / 5,000</span>
                    </div>
                  </div>
                  <div className="controls">
                    <div className="config">
                      {controls}
                      <IconButton
                        className={"configButton " + (customOn ? "active" : "")}
                        icon={SlidersHorizontal}
                        label="Customize prompt"
                        onClick={() => setDialog("custom")}
                        disabled={busy}
                      />
                    </div>
                    <button
                      aria-label="Optimize prompt"
                      className="primary optimize"
                      onClick={() => run()}
                      disabled={busy || !w.ready}
                    >
                      {busy ? <LoaderCircle className="spin" size={20} /> : <WandSparkles size={21} />}
                      {busy ? "Optimizing..." : "Optimize prompt"}
                      <kbd>
                        {isMac ? "⌘" : "Ctrl"} <span>↵</span>
                      </kbd>
                    </button>
                  </div>
                </section>
                <section
                  ref={outputPanel}
                  className={"panel outPanel" + (current ? " produced" : "")}
                  aria-label="Result"
                  aria-busy={busy}
                >
                  <div className="panelHead">
                    <h2>
                      <Sparkles size={21} />
                      Optimized prompt
                    </h2>
                    {outputTools}
                  </div>
                  {busy ? (
                    <div className="blank" role="status">
                      <LoaderCircle className="spin" size={34} />
                      <h3>Optimizing your prompt…</h3>
                      <p>
                        {w.engine} · {subtype.name}
                      </p>
                    </div>
                  ) : !current ? (
                    <div className="blank">
                      <DocumentArt />
                      <h3>Your optimized prompt will appear here</h3>
                      <p>Enter a prompt and click Optimize prompt to get started.</p>
                    </div>
                  ) : (
                    <>
                      <div className="resultMeta">
                        <span>{identify(current.input).name}</span>
                        <span>{current.style}</span>
                        <span>{current.target}</span>
                        <span
                          className="origin"
                          title={
                            current.engine === "Local"
                              ? "Task classification and writing rules"
                              : current.engine
                          }
                        >
                          {current.engine}
                        </span>
                      </div>
                      {isDirty && (
                        <p className="changed">
                          Showing the last result. Optimize again to apply your changes.
                        </p>
                      )}
                      <textarea
                        key={current.id}
                        aria-label="Optimized prompt"
                        className="resultArea"
                        value={output}
                        onChange={(e) => editOutput(e.target.value)}
                        maxLength={16000}
                      />
                      <div className="outputFooter">
                        <button
                          className="score"
                          onClick={() => {
                            setCompareFirst(false);
                            setDialog("analysis");
                          }}
                          title="View quality score and compare text"
                        >
                          <ChartNoAxesColumn size={17} />
                          Score {quality(current.input).total} <span>to</span> {quality(output).total}
                        </button>
                        <button
                          className="secondary"
                          disabled={!output.trim()}
                          onClick={() => {
                            setTest(null);
                            setCompareFirst(true);
                            setDialog(w.engine === "Local" ? "analysis" : "test");
                          }}
                        >
                          {w.engine === "Local" ? (
                            <>
                              <Columns2 size={16} />
                              Compare
                            </>
                          ) : (
                            <>
                              <FlaskConical size={16} />
                              Test
                            </>
                          )}
                        </button>
                        <button className="primary" disabled={!output.trim()} onClick={() => copy(output)}>
                          {copied ? <Check size={16} /> : <Copy size={16} />}
                          {copied ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </>
                  )}
                </section>
              </div>
              <section className="examples">
                <div className="sectionLine">
                  <h2>Try an example</h2>
                  <button className="inline" onClick={() => navigate("Templates")}>
                    View all templates
                  </button>
                </div>
                <div className="exampleGrid">
                  {examples.slice(0, 4).map((item) => (
                    <Example key={item.title} item={item} load={load} />
                  ))}
                </div>
              </section>
            </>
          ) : (
            <>
              <div className="searchRow">
                <label className="search">
                  <Search size={18} />
                  <input
                    aria-label="Search"
                    placeholder={page === "Templates" ? "Search templates..." : "Search prompts..."}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {search && <IconButton label="Clear search" icon={X} onClick={() => setSearch("")} />}
                </label>
                <button className="primary" onClick={() => load("")}>
                  <SquarePen size={17} />
                  New prompt
                </button>
              </div>
              {page === "Templates" ? (
                <>
                  <div className="filters">
                    {["All", ...new Set(examples.map((i) => i.name))].map((v) => (
                      <button
                        key={v}
                        onClick={() => setCategory(v)}
                        className={category === v ? "chosen" : ""}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                  <div className="exampleGrid all">
                    {filteredExamples.map((item) => (
                      <Example item={item} key={item.title} load={load} full />
                    ))}
                  </div>
                  {!filteredExamples.length && (
                    <div className="noItems">
                      <Search />
                      <h2>No matching templates</h2>
                      <button
                        className="inline"
                        onClick={() => {
                          setSearch("");
                          setCategory("All");
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="records">
                  {!w.ready ? (
                    <div className="noItems">
                      <LoaderCircle className="spin" />
                    </div>
                  ) : filtered.length ? (
                    filtered.map((v) => (
                      <article className="record" key={v.id}>
                        <button className="openVersion" onClick={() => openVersion(v)}>
                          <small>
                            {v.style} · {v.target} ·{" "}
                            {new Date(v.updated).toLocaleString(undefined, {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </small>
                          <strong>{v.input}</strong>
                          <span>{v.output}</span>
                        </button>
                        <div className="tools">
                          <IconButton
                            active={v.saved}
                            icon={Bookmark}
                            label={v.saved ? "Remove from Saved" : "Save prompt"}
                            onClick={() => w.bookmark(v)}
                          />
                          <IconButton icon={Copy} label="Copy prompt" onClick={() => copy(v.output)} />
                          <IconButton
                            icon={Trash2}
                            label="Delete prompt"
                            onClick={() => {
                              setDeletion(v);
                              setDialog("delete");
                            }}
                          />
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="noItems">
                      {search ? <Search /> : page === "Saved" ? <Bookmark /> : <History />}
                      <h2>
                        {search
                          ? "No matching prompts"
                          : page === "Saved"
                            ? "No saved prompts yet"
                            : "No history yet"}
                      </h2>
                      <p>
                        {search
                          ? "Try a different word or phrase."
                          : page === "Saved"
                            ? "Use the bookmark icon on a result to keep it here."
                            : prefs.remember
                              ? "Your optimized prompts will appear here."
                              : "Enable history in Settings to keep your results."}
                      </p>
                      <button
                        className="secondary"
                        onClick={() => (search ? setSearch("") : navigate("Optimizer"))}
                      >
                        {search ? "Clear search" : "Open optimizer"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
          <footer>
            <button className="inline" onClick={() => setDialog("guide")}>
              <BookOpen size={15} />
              How it works
            </button>
            <button className="inline" onClick={() => setDialog("preferences")}>
              {w.canDownload ? "Enable browser AI" : w.engine === "Local" ? "Local optimizer" : w.engine}
              <ChevronDown size={14} />
            </button>
          </footer>
        </div>
      </main>
      {toast && !dialog && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}

      {dialog === "clarify" && (
        <Modal title="Clarify your prompt" close={close}>
          <p className="description">
            Choose details that matter for this {subtype.name.toLowerCase()} task. You can skip any question.
          </p>
          {pendingQuestions.map(([key, label, choices]) => (
            <fieldset className="question" key={key}>
              <legend>{label}</legend>
              <div className="filters">
                {choices.map((choice) => (
                  <button
                    key={choice}
                    className={answers[key] === choice ? "chosen" : ""}
                    onClick={() => setAnswers({ ...answers, [key]: answers[key] === choice ? "" : choice })}
                  >
                    {choice}
                  </button>
                ))}
              </div>
              <input
                value={choices.includes(answers[key]) ? "" : answers[key] || ""}
                placeholder="Or add your own answer"
                aria-label={label}
                maxLength={240}
                onChange={(e) => setAnswers({ ...answers, [key]: e.target.value })}
              />
            </fieldset>
          ))}
          <div className="actions">
            <button className="inline" onClick={() => run(true, {})}>
              Skip all
            </button>
            <button className="primary" onClick={() => run(true)}>
              <WandSparkles size={17} />
              Optimize prompt
            </button>
          </div>
        </Modal>
      )}
      {dialog === "privacy" && (
        <Modal title="Review sensitive information" close={close}>
          <p className="description">
            Your input may contain private information. Edit it or replace detected values with placeholders
            before continuing. Check the preview for anything the scan missed.
          </p>
          <div className="previewText">
            {[input, opts.context, ...Object.values(answers)]
              .filter(Boolean)
              .map((t) => redact(t).clean)
              .join("\n")}
          </div>
          <div className="actions">
            <button
              className="secondary"
              onClick={() => {
                if (Object.values(answers).some((v) => redact(v).flags.length)) setDialog("clarify");
                else if (redact(opts.context).flags.length) setDialog("custom");
                else close();
              }}
            >
              Edit details
            </button>
            <button className="primary" onClick={mask}>
              Mask and optimize
            </button>
          </div>
        </Modal>
      )}
      {(dialog === "input" || dialog === "output" || dialog === "paste") && (
        <Modal
          title={
            dialog === "input" ? "Your prompt" : dialog === "paste" ? "Paste your prompt" : "Optimized prompt"
          }
          wide={dialog !== "paste"}
          close={close}
        >
          {dialog === "paste" && (
            <p className="description">
              Clipboard access is unavailable. Paste your text here with {isMac ? "⌘" : "Ctrl"} + V.
            </p>
          )}
          <textarea
            className={"expanded " + (dialog === "paste" ? "small" : "")}
            aria-label="Expanded editor"
            autoFocus
            maxLength={dialog === "output" ? 16000 : 5000}
            placeholder="Type or paste your prompt here..."
            value={dialog === "output" ? output : dialog === "paste" ? clipboard : input}
            onChange={(e) =>
              dialog === "input"
                ? updateText(e.target.value)
                : dialog === "paste"
                  ? setClipboard(e.target.value)
                  : editOutput(e.target.value)
            }
          />
          <div className="actions">
            {dialog === "output" && (
              <button className="secondary" onClick={() => copy(output)}>
                <Copy size={16} />
                {copied ? "Copied" : "Copy"}
              </button>
            )}
            <button
              className="primary"
              disabled={dialog === "paste" && !clipboard.trim()}
              onClick={() => {
                if (dialog === "paste") updateText(clipboard);
                close();
              }}
            >
              {dialog === "paste" ? "Use prompt" : "Done"}
            </button>
          </div>
        </Modal>
      )}
      {dialog === "analysis" && current && (
        <Modal title="Prompt analysis" close={close} wide>
          <Analysis compareFirst={compareFirst} input={current.input} output={output} />
        </Modal>
      )}
      {dialog === "delete" && deletion && (
        <Modal title="Delete this prompt?" close={close}>
          <p className="description">This version will be permanently removed from History and Saved.</p>
          <div className="actions">
            <button className="secondary" onClick={close}>
              Cancel
            </button>
            <button
              className="primary danger"
              onClick={() => {
                void w.erase(deletion);
                close();
              }}
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
      {dialog === "profile" && (
        <Modal title="Your workspace" close={close}>
          <div className="person">
            <span className="avatar">{initials}</span>
            <div>
              <h3>{w.account || "My workspace"}</h3>
              <p>{w.online ? "Private account" : "Local preview"}</p>
            </div>
          </div>
          <div className="pair profileStats">
            {(["History", "Saved"] as const).map((p) => (
              <button className="secondary" key={p} onClick={() => navigate(p)}>
                {p === "History" ? w.records.length : w.records.filter((v) => v.saved).length}{" "}
                {p === "History" ? "in history" : "saved"}
              </button>
            ))}
          </div>
          <button className="inline" onClick={() => setDialog("preferences")}>
            <Settings size={16} />
            Workspace settings
          </button>
        </Modal>
      )}
      {dialog === "custom" && (
        <Modal title="Customize prompt" close={close}>
          {customControls}
          <div className="actions">
            <button
              className="inline"
              onClick={() => setOptions({ ...opts, tone: "Auto", language: "Auto", context: "" })}
            >
              <RotateCcw size={15} />
              Reset
            </button>
            <button className="primary" onClick={close}>
              Done
            </button>
          </div>
        </Modal>
      )}
      {dialog === "preferences" && (
        <Modal title="Settings" close={close}>
          <Select
            label="Optimization engine"
            choices={["Auto" as const, ...w.available]}
            value={prefs.model !== "Auto" && !w.available.includes(prefs.model) ? "Auto" : prefs.model}
            onChange={(model) => setPrefs({ ...prefs, model })}
          />
          <p className="description">
            {w.engine === "Local"
              ? "Local mode classifies your task and uses structured writing rules. Generative rewriting needs a browser model or an OpenAI connection."
              : w.engine === "Browser AI"
                ? "The downloaded language model in this browser will rewrite your prompts."
                : "Prompts and context are sent to OpenAI for rewriting. API usage may incur charges."}
          </p>
          {w.canDownload && (
            <div className="settingsRow">
              <h3>On-device AI</h3>
              <p className="description">
                Your browser offers a downloadable language model for generative rewriting and response
                comparisons. The download may use several GB of storage and data.
              </p>
              <button className="secondary" disabled={w.installing} onClick={w.enableBrowserAI}>
                {w.installing ? "Preparing model…" : "Download browser model"}
              </button>
              <p className="caption" role="status">
                {w.downloadStatus}
              </p>
            </div>
          )}
          <div className="settingsRow">
            <Switch checked={prefs.guided} onChange={(guided) => setPrefs({ ...prefs, guided })}>
              Ask clarifying questions first
            </Switch>
          </div>
          <div className="settingsRow">
            <Switch checked={prefs.remember} onChange={(remember) => setPrefs({ ...prefs, remember })}>
              Keep prompt history
            </Switch>
            <p className="caption">
              {w.online
                ? "History and saved prompts are stored in your private account."
                : "History and saved prompts use this browser in preview."}{" "}
              When off, only bookmarked results are stored. Existing history is kept.
            </p>
          </div>
          <div className="actions">
            <button
              className="inline"
              onClick={() => {
                setPrefs({ guided: false, remember: true, model: "Auto" });
                setOptions({ ...defaults, context: opts.context });
              }}
            >
              Reset preferences
            </button>
            <button className="primary" onClick={close}>
              Done
            </button>
          </div>
        </Modal>
      )}
      {dialog === "guide" && (
        <Modal title="How it works" close={close}>
          <div className="guide">
            <h3>
              <PenLine />
              Describe your goal
            </h3>
            <p>
              Start with an idea or pick an example. Choose the AI you plan to use and a writing style. Use
              the sliders to set tone, language and context.
            </p>
            <h3>
              <MessageCircleQuestion />
              Clarify first
            </h3>
            <p>
              Turn on Clarify first for optional questions about missing details. Leave it off for an
              immediate rewrite.
            </p>
            <h3>
              <Sparkles />
              Review and reuse
            </h3>
            <p>
              Click the result to edit it. Select its score to compare the wording, then copy or bookmark it.
              Editing a stored result and bookmarking again creates a separate version.
            </p>
            <h3>
              <ShieldAlert />
              Check private details
            </h3>
            <p>
              Common passwords, tokens, emails and long numbers are flagged before optimization. Remove other
              private information yourself.
            </p>
          </div>
          <div className="actions">
            <button className="primary" onClick={close}>
              Got it
            </button>
          </div>
        </Modal>
      )}
      {dialog === "test" && current && (
        <Modal title="Test both prompts" close={close} wide>
          <p className="description">
            {w.engine === "Local"
              ? "Compare the instructions below. Live answer testing requires a connected OpenAI model or an available on-device browser model."
              : "Run the original and optimized prompts separately with " +
                w.engine +
                "." +
                (w.engine === "OpenAI"
                  ? " This sends both prompts to OpenAI and uses two API requests."
                  : "")}
          </p>
          <div className="comparison">
            {[current.input, output].map((text, i) => (
              <section key={i}>
                <h3>{i ? "Optimized" : "Original"}</h3>
                <div className="compareText">{Array.isArray(test) ? test[i].output : text}</div>
                {Array.isArray(test) && (
                  <small>
                    {test[i].ms} ms {test[i].tokens ? " · " + test[i].tokens + " total tokens" : ""}
                  </small>
                )}
              </section>
            ))}
          </div>
          {typeof test === "string" && <p role="alert">{test}</p>}
          <div className="actions">
            <button className="secondary" onClick={() => setDialog("analysis")}>
              Compare scores
            </button>
            {w.engine === "Local" ? (
              <button className="primary" onClick={() => setDialog("preferences")}>
                Engine settings
              </button>
            ) : (
              <button className="primary" onClick={runBoth} disabled={testing}>
                {testing ? "Running…" : "Run both"}
              </button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
