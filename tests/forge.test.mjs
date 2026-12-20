import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {
  examples,
  defaults,
  identify,
  questions,
  quality,
  redact,
  rewrite,
  styles,
  targets,
} from "../lib/forge.ts";

test("all 20 templates select the intended category", () => {
  const expected = [
    "build",
    "writing",
    "learn",
    "marketing",
    "debug",
    "learn",
    "email",
    "research",
    "design",
    "career",
    "data",
    "marketing",
    "design",
    "learn",
    "research",
    "career",
    "summary",
    "build",
    "trip",
    "food",
  ];
  assert.equal(examples.length, expected.length);
  examples.forEach(({ title, text }, i) => assert.equal(identify(text).key, expected[i], title));
});
test("study plans include the user's exact time and experience", () => {
  const input = "I want to learn Java for placement";
  const qs = questions(input, defaults);
  assert.deepEqual(
    qs.map(([label]) => label),
    ["Experience", "Time available"],
  );
  const result = rewrite(input, defaults, { Experience: "Beginner", "Time available": "30 days" });
  for (const word of ["Java", "Beginner", "30 days", "collections", "mock interview"])
    assert.ok(result.includes(word));
  assert.equal(questions("Learn Java for placement as a beginner in 30 days", defaults).length, 0);
});
test("targets and styles give distinct instructions while retaining intent", () => {
  const input = "Build a portfolio website using React";
  const variants = new Set();
  for (const target of targets)
    for (const style of styles) {
      const result = rewrite(input, {
        ...defaults,
        target,
        style,
        tone: "Friendly",
        language: "Marathi",
        context: "Use accessible components.",
      });
      for (const text of [input, "Friendly", "Marathi", "Use accessible components."])
        assert.ok(result.includes(text));
      variants.add(result);
    }
  assert.equal(variants.size, styles.length * targets.length);
  assert.ok(!questions(input, defaults).some(([label]) => label === "Tech stack"));
});
test("an architecture-only brief does not request implementation code", () => {
  const result = rewrite("Build an e-commerce app", defaults, { Scope: "Architecture only" });
  assert.ok(result.includes("checkout"));
  assert.ok(result.includes("Omit implementation code"));
  assert.ok(!result.includes("code by file"));
});
test("a short explicit format overrides optional platform conventions", () => {
  const result = rewrite("Explain JSON in one sentence only", { ...defaults, target: "ChatGPT" });
  assert.ok(result.includes("one sentence only"));
  assert.ok(!/Markdown|practice question/i.test(result));
});
test("the privacy scan masks common credential and contact patterns", () => {
  const input =
    "Email user@example.com or call +91 98765 43210. password: ExampleOnly, key sk-abcdefghijklmno";
  const masked = redact(input);
  assert.deepEqual(new Set(masked.flags), new Set(["credential", "secret", "email", "number"]));
  assert.doesNotMatch(masked.clean, /example\.com|98765|ExampleOnly|abcde/i);
  assert.deepEqual(redact(masked.clean).flags, []);
  assert.deepEqual(redact("Make a 7-day plan for learning Java 17 in 2026").flags, []);
});
test("scores reflect the underlying checks and stay within bounds", () => {
  assert.equal(quality("").total, 0);
  const scores = new Set();
  for (const item of examples) {
    const detailed = quality(rewrite(item.text, defaults));
    assert.equal(detailed.metrics.length, 5);
    assert.equal(
      detailed.metrics.reduce((n, m) => n + m.checks.filter(([, ok]) => ok).length, 0) * 5,
      detailed.total,
    );
    assert.ok(detailed.total >= 0 && detailed.total <= 100);
    scores.add(detailed.total);
  }
  assert.ok(scores.size > 3);
});
test("domain fallbacks are useful for Hindi, Hinglish, and Marathi input", () => {
  for (const sample of ["मुझे Java सीखना है", "mujhe DSA seekhna hai", "मला अभ्यास करायचा आहे"]) {
    assert.equal(identify(sample).key, "learn", sample);
    assert.ok(rewrite(sample, defaults).includes(sample));
  }
});
test("migration isolates records with the same ID under different owners", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../drizzle/0000_curious_joseph.sql", import.meta.url), "utf8"));
  const insert = db.prepare("INSERT INTO prompts (owner,id,data,updated,saved) VALUES(?,?,?,?,?)");
  insert.run("a", "record", "first", 1, 0);
  insert.run("b", "record", "second", 2, 0);
  db.prepare("UPDATE prompts SET saved=1 WHERE owner=? AND id=?").run("a", "record");
  assert.equal(db.prepare("SELECT saved FROM prompts WHERE owner='b'").get().saved, 0);
  db.prepare("DELETE FROM prompts WHERE owner=? AND id=?").run("a", "record");
  assert.equal(db.prepare("SELECT data FROM prompts").get().data, "second");
  db.close();
});
test("quoted credentials with whitespace are completely removed", () => {
  assert.doesNotMatch(redact('{"password":"private test value"}').clean, /private|test value/);
});
