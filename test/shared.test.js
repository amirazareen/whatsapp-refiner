// Run: node --test test/shared.test.js
// Loads shared.js into a fresh vm context and checks the pure helpers.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "shared.js"), "utf8"), ctx);
const { parseCustomTones, translateTones, toneExtra, textHash, newSince, prependTag } = ctx;

test("parseCustomTones: one tone per line, skips bad lines", () => {
  const tones = parseCustomTones("Manglish: casual Malaysian English\nbad line\n: x");
  assert.equal(tones.length, 1);
  assert.equal(tones[0].value, "custom:Manglish");
  assert.equal(tones[0].label, "Manglish");
  assert.equal(tones[0].instruction, "casual Malaysian English");
});

test("parseCustomTones: max 10 and later duplicates skipped", () => {
  const lines = Array.from({ length: 12 }, (_, i) => `T${i}: do ${i}`);
  lines.push("T0: again");
  const tones = parseCustomTones(lines.join("\n"));
  assert.equal(tones.length, 10);
  assert.equal(tones.filter((t) => t.label === "T0").length, 1);
  assert.equal(tones.find((t) => t.label === "T0").instruction, "do 0");
});

test("translateTones: empty text gives English and Bahasa Melayu", () => {
  const tones = translateTones("");
  assert.deepEqual(tones.map((t) => t.value), ["to_en", "to_ms"]);
});

test("translateTones: other languages use to:<language>", () => {
  assert.deepEqual({ ...translateTones("Japanese")[0] }, {
    value: "to:Japanese",
    label: "→ Japanese",
    language: "Japanese",
  });
});

test("translateTones: language names are case-insensitive", () => {
  assert.equal(translateTones("english")[0].value, "to_en");
  assert.equal(translateTones("BAHASA MELAYU")[0].value, "to_ms");
});

test("translateTones: max 8", () => {
  const text = Array.from({ length: 10 }, (_, i) => `Lang${i}`).join(", ");
  assert.equal(translateTones(text).length, 8);
});

test("toneExtra: translate tone gives toLanguage", () => {
  assert.deepEqual({ ...toneExtra("to:Japanese", "", "Japanese") }, { toLanguage: "Japanese" });
});

test("toneExtra: deleted custom tone gives empty object", () => {
  assert.deepEqual({ ...toneExtra("custom:Gone", "", "") }, {});
});

test("toneExtra: custom tone gives toneInstruction", () => {
  const extra = toneExtra("custom:Manglish", "Manglish: casual Malaysian English", "");
  assert.deepEqual({ ...extra }, { toneInstruction: "casual Malaysian English" });
});

test("textHash: FNV-1a hex, stable and distinct", () => {
  assert.equal(textHash("a"), textHash("a"));
  assert.notEqual(textHash("a"), textHash("b"));
  assert.match(textHash("a"), /^[0-9a-f]+$/);
});

test("newSince: index after the last message matching the mark", () => {
  assert.equal(newSince(["a", "b", "a", "c"], textHash("a")), 3);
});

test("newSince: mark not found gives 0", () => {
  assert.equal(newSince(["a", "b", "c"], textHash("zz")), 0);
  assert.equal(newSince(["a", "b", "c"], undefined), 0);
});

test("newSince: mark found gives index after it", () => {
  assert.equal(newSince(["a", "b", "c"], textHash("b")), 2);
  assert.equal(newSince(["a", "b", "c"], textHash("c")), 3);
});

test("prependTag: name in the text, WhatsApp marker in the draft", () => {
  const r = ctx.prependTag("hi", undefined, "@Sam", "1@lid");
  assert.equal(r.text, "@Sam hi");
  assert.equal(r.wa, "\u200b1@lid\u200b hi");
  assert.equal(r.token, "\u200b1@lid\u200b");
});

test("prependTag: a wa that already has the tag is left alone", () => {
  const wa = "\u200b1@lid\u200b hi";
  const r = ctx.prependTag("hi", wa, "@Sam", "1@lid");
  assert.equal(r.text, "hi");
  assert.equal(r.wa, wa);
});

test("prependTag: keeps the other tags in wa", () => {
  const r = ctx.prependTag("hi", "\u200b2@lid\u200b yo", "@Sam", "1@lid");
  assert.equal(r.wa, "\u200b1@lid\u200b \u200b2@lid\u200b yo");
});
