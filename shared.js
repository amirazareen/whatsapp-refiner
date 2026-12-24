// Pure helpers shared by content.js, options.js and background.js.
// Plain function declarations only: test/shared.test.js loads this with vm.runInNewContext.

function parseCustomTones(text) {
  const tones = [];
  const seen = new Set();
  for (const line of String(text || "").split("\n")) {
    const i = line.indexOf(":");
    if (i < 0) continue;
    const name = line.slice(0, i).trim();
    const instruction = line.slice(i + 1).trim();
    if (!name || !instruction || seen.has(name)) continue;
    seen.add(name);
    tones.push({ value: "custom:" + name, label: name, instruction });
    if (tones.length === 10) break;
  }
  return tones;
}

function translateTones(text) {
  const raw = String(text || "").trim() || "English, Bahasa Melayu";
  const tones = [];
  for (const part of raw.split(",")) {
    const name = part.trim();
    if (!name) continue;
    const lower = name.toLowerCase();
    let language = name;
    let value = "to:" + name;
    if (lower === "english") { language = "English"; value = "to_en"; }
    else if (lower === "bahasa melayu") { language = "Bahasa Melayu"; value = "to_ms"; }
    tones.push({ value, label: "→ " + language, language });
    if (tones.length === 8) break;
  }
  return tones;
}

function toneExtra(value, customText, languagesText) {
  if (value.startsWith("custom:")) {
    const name = value.slice("custom:".length);
    const tone = parseCustomTones(customText).find((t) => t.label === name);
    return tone ? { toneInstruction: tone.instruction } : {};
  }
  if (value.startsWith("to:")) {
    const tone = translateTones(languagesText).find((t) => t.value === value);
    return tone ? { toLanguage: tone.language } : {};
  }
  return {};
}

// FNV-1a, 32-bit.
function textHash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

// Index of the first message after the last one whose hash equals mark; 0 if not found.
function newSince(keys, mark) {
  for (let i = keys.length - 1; i >= 0; i--) {
    if (textHash(keys[i]) === mark) return i + 1;
  }
  return 0;
}

// Puts a real tag at the start of a reply: `text` gets the name, `wa` (WhatsApp's clipboard format) the hidden marker.
// If `wa` already has this tag, nothing changes, so a typed tag isn't doubled.
function prependTag(text, wa, name, id) {
  const token = "\u200b" + id + "\u200b";
  if (wa && wa.includes(token)) return { text, wa, token };
  return { text: name + " " + text, wa: token + " " + (wa || text), token };
}
