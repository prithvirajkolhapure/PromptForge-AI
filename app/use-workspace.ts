"use client";
import { useRef, useEffect, useState } from "react";
import { defaults, editorData, editorInstruction, redact, rewrite } from "@/lib/forge";
import type { Engine, Options, Version } from "@/lib/forge";

type DeviceAI = {
  availability: () => Promise<string>;
  create: (
    settings?: object,
  ) => Promise<{ prompt: (s: string, options?: object) => Promise<string>; destroy: () => void }>;
};
const device = () => (window as Window & { LanguageModel?: DeviceAI }).LanguageModel;
export type ResponseInfo = { output: string; tokens?: number; ms: number };
type Prefs = { guided: boolean; remember: boolean; model: "Auto" | Engine };
const initial: Prefs = { guided: false, remember: true, model: "Auto" };
const key = "pf-prefs-v1",
  archive = "pf-history-v1";

async function aiRequest(
  engine: Engine,
  input: string,
  options?: Options,
  answers: Record<string, string> = {},
): Promise<ResponseInfo> {
  const start = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    let output = "",
      tokens: number | undefined;
    if (engine === "OpenAI") {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(
          options ? { task: "optimize", input, options, answers } : { task: "run", input },
        ),
      });
      const data = (await res.json()) as { error?: string; output: string; tokens?: number };
      if (!res.ok) throw new Error(data?.error || "Cloud AI unavailable.");
      output = data.output;
      tokens = data.tokens;
    } else if (engine === "Browser AI") {
      const session = await device()?.create({
        signal: controller.signal,
        initialPrompts: options ? [{ role: "system", content: editorInstruction }] : [],
      });
      if (!session) throw new Error("Browser AI unavailable.");
      try {
        output = (
          await session.prompt(options ? editorData(input, options, answers) : input, {
            signal: controller.signal,
          })
        ).trim();
      } finally {
        session.destroy();
      }
    } else if (options) {
      output = rewrite(input, options, answers);
    }
    if (!output || output.length > 16000) throw new Error("No usable output. Try a shorter prompt.");
    return { output, tokens, ms: Math.round(performance.now() - start) };
  } finally {
    clearTimeout(timer);
  }
}

export function useWorkspace() {
  const [prefs, setPrefs] = useState<Prefs>(initial);
  const [canDownload, setCanDownload] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState("");
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const [account, setAccount] = useState("");
  const [available, setAvailable] = useState<Engine[]>(["Local"]);
  const [records, setRecords] = useState<Version[]>([]);
  const [options, setOptions] = useState<Options>(defaults);
  const [input, setInput] = useState("");
  const [current, setCurrent] = useState<Version | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function message(text: string) {
    setToast(text);
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setToast(""), 3600);
  }
  useEffect(() => {
    let dead = false;
    try {
      const settings = JSON.parse(localStorage.getItem(key) || "{}");
      setPrefs({ ...initial, ...settings.prefs });
      setOptions((o) => ({ ...o, ...settings.options, context: "" }));
    } catch {}
    async function init() {
      let cloud = false,
        browser = false;
      const ai = device();
      const detected = ai?.availability().catch(() => "unavailable");
      try {
        const res = await fetch("/api/prompts", { cache: "no-store", signal: AbortSignal.timeout(9000) });
        if (!res.ok) throw Error();
        const data = (await res.json()) as { account: string | null; cloud: boolean; records: Version[] };
        if (dead) return;
        setAccount(data.account || "");
        setOnline(!!data.account);
        cloud = data.cloud;
        const history = data.account ? data.records : JSON.parse(localStorage.getItem(archive) || "[]");
        setRecords(history.sort((a: Version, b: Version) => b.updated - a.updated));
      } catch {
        if (!dead) message("History is unavailable. Your work will stay in this tab.");
      }
      const capability = await detected;
      if (dead) return;
      browser = capability === "available";
      setCanDownload(capability === "downloadable" || capability === "downloading");
      const models: Engine[] = ["Local"];
      if (browser) models.unshift("Browser AI");
      if (cloud) models.unshift("OpenAI");
      setAvailable(models);
      setReady(true);
    }
    init();
    return () => {
      dead = true;
      clearTimeout(timeout.current);
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(key, JSON.stringify({ prefs, options: { ...options, context: "" } }));
    } catch {}
  }, [prefs, options, ready]);
  const engine: Engine =
    prefs.model !== "Auto" && available.includes(prefs.model) ? prefs.model : available[0];
  async function enableBrowserAI() {
    const model = device();
    if (!model || installing) return;
    setInstalling(true);
    setDownloadStatus("Preparing browser model…");
    try {
      const session = await model.create({
        monitor(m: EventTarget) {
          m.addEventListener("downloadprogress", (event) => {
            const loaded = (event as ProgressEvent).loaded;
            setDownloadStatus("Downloading model · " + Math.round(loaded * 100) + "%");
          });
        },
      });
      session.destroy();
      setAvailable((a) => ["Browser AI", ...a.filter((v) => v !== "Browser AI")]);
      setPrefs((p) => ({ ...p, model: "Browser AI" }));
      setCanDownload(false);
      setDownloadStatus("");
      message("Browser AI is ready.");
    } catch {
      setDownloadStatus("The download didn't complete. Local mode is still available.");
    } finally {
      setInstalling(false);
    }
  }
  const writeQueue = useRef(Promise.resolve());
  const nextRecords = useRef<Version[]>([]);
  useEffect(() => {
    nextRecords.current = records;
  }, [records]);
  function persist(item: Version, remove = false) {
    const commit = async () => {
      if (
        !remove &&
        [item.input, item.output, item.context, ...Object.values(item.answers)].some(
          (s) => redact(s).flags.length,
        )
      ) {
        message("Mask sensitive details before saving this prompt.");
        return false;
      }
      const others = nextRecords.current.filter((v) => v.id !== item.id);
      const data = remove ? others : [item, ...others];
      try {
        if (online) {
          const r = await fetch("/api/prompts", {
            method: remove ? "DELETE" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(remove ? { id: item.id } : item),
          });
          if (!r.ok) throw Error();
        } else if (online === false) {
          localStorage.setItem(archive, JSON.stringify(data.slice(0, 250)));
        } else throw Error();
      } catch {
        message("Could not save changes. Copy your prompt to keep it.");
        return false;
      }
      nextRecords.current = data;
      setRecords(data);
      return true;
    };
    const result = writeQueue.current.then(commit, commit);
    writeQueue.current = result.then(() => {});
    return result;
  }

  async function generate(text: string, opts: Options, answers: Record<string, string>) {
    if (busy) return;
    setBusy(true);
    try {
      let used = engine;
      let result: ResponseInfo;
      try {
        result = await aiRequest(engine, text, opts, answers);
      } catch {
        message("AI was unavailable. Used the local optimizer instead.");
        used = "Local";
        result = await aiRequest("Local", text, opts, answers);
      }
      const version: Version = {
        ...opts,
        answers,
        input: text,
        output: result.output,
        id: crypto.randomUUID(),
        updated: Date.now(),
        saved: false,
        engine: used,
      };
      setCurrent(version);
      if (prefs.remember) void persist(version);
      return version;
    } catch {
      message("Could not optimize this prompt. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function open(item: Version) {
    setCurrent(item);
    setInput(item.input);
    setOptions({
      style: item.style,
      target: item.target,
      tone: item.tone,
      language: item.language,
      context: item.context,
    });
  }
  async function bookmark(item: Version, fromEditor = false) {
    if (!item.output.trim()) return;
    const changed = fromEditor && records.some((r) => r.id === item.id && r.output !== item.output);
    const saved = changed || !item.saved;
    const copy = { ...item, id: changed ? crypto.randomUUID() : item.id, updated: Date.now(), saved };
    if (await persist(copy, !saved && !prefs.remember)) {
      if (current?.id === item.id) setCurrent((v) => (v?.id === item.id ? { ...v, id: copy.id, saved } : v));
      message(saved ? (changed ? "Saved as a new version" : "Added to Saved") : "Removed from Saved");
    }
  }
  async function erase(item: Version) {
    if (await persist(item, true)) {
      setCurrent((v) => (v?.id === item.id ? null : v));
      message("Prompt deleted");
    }
  }
  return {
    prefs,
    setPrefs,
    canDownload,
    enableBrowserAI,
    installing,
    downloadStatus,
    options,
    setOptions,
    current,
    setCurrent,
    input,
    setInput,
    busy,
    toast,
    message,
    records,
    account,
    online,
    ready,
    available,
    engine,
    generate,
    open,
    bookmark,
    erase,
    run: (text: string) => aiRequest(engine, text),
  };
}
