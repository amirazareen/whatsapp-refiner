const $ = (id) => document.getElementById(id);

function status(text, kind = "") {
  const el = $("status");
  el.textContent = text;
  el.className = `status ${kind}`;
}

const provider = () => document.querySelector("[name=mainProvider]:checked").value;
const tone = () => document.querySelector("[name=tone]:checked")?.value || "polished";
// The last tone picked, kept while its custom line is half-typed and the chip is gone.
let wanted = "polished";

function dirty(on) {
  $("dirty").textContent = on ? "● Unsaved changes" : "All changes saved";
  $("dirty").className = on ? "on" : "";
  if (on) status("");
}

// A saved model that's no longer in the list shows as its successor, so saving doesn't drop it.
const NEWER = { "claude-sonnet-5-5": "claude-sonnet-5-6", "claude-opus-5-5": "claude-opus-5-6", "gpt-6.1-sol": "gpt-6.2-sol" };

const KEYS = ["apiKey", "openaiKey", "mainProvider", "defaultTone", "model", "openaiModel", "refineContext", "aboutMe", "customTones", "languages", "ollamaModel"];
chrome.storage.local.get(KEYS, (s) => {
  $("apiKey").value = s.apiKey || "";
  $("openaiKey").value = s.openaiKey || "";
  const saved = document.querySelector(`[name=mainProvider][value="${s.mainProvider}"]`);
  if (saved) saved.checked = true;
  $("openaiModel").value = NEWER[s.openaiModel] || s.openaiModel || "gpt-6-luna";
  $("model").value = NEWER[s.model] || s.model || "claude-haiku-5-5";
  $("refineContext").checked = s.refineContext !== false;
  $("aboutMe").value = s.aboutMe || "";
  $("customTones").value = s.customTones || "";
  $("languages").value = s.languages || "";
  fillModels([s.ollamaModel || "qwen3:8b"]);
  wanted = s.defaultTone || "polished";
  fillTones(wanted);
  providers();
});

function fillModels(names, current) {
  $("ollamaModel").replaceChildren(...names.map((name) => new Option(name, name)));
  if (names.includes(current)) $("ollamaModel").value = current;
}

$("checkLocal").addEventListener("click", async () => {
  const show = (text, kind, command) => {
    const el = $("localStatus");
    el.textContent = text;
    el.className = `status ${kind}`;
    if (command) el.appendChild(document.createElement("code")).textContent = command;
  };
  show("Checking…", "");
  $("checkLocal").disabled = true;
  const res = await checkOllama(fetch);
  $("checkLocal").disabled = false;
  if (res.state === "off") return show("Ollama isn't running. Open the Ollama app, then check again.", "err");
  if (res.state === "refused") {
    return show("Ollama refused this extension. Run this in PowerShell, then quit and reopen Ollama:", "err",
      `[Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', 'chrome-extension://${chrome.runtime.id}', 'User')`);
  }
  if (res.state === "empty") return show("Ollama is running but has no models. Download one:", "err", "ollama pull qwen3:8b");
  if (res.state === "error") return show(`Ollama error (HTTP ${res.status}).`, "err");
  const current = $("ollamaModel").value;
  fillModels(res.models, current);
  if ($("ollamaModel").value !== current) dirty(true);
  show(`Ready: ${res.models.length} model(s) found.${res.models.includes(current) ? "" : ` ${current} isn't installed, so another is selected.`} Click Save to keep your choice.`, "ok");
});

// Canned examples for the preview. No request is sent.
const SAMPLES = {
  polished: "Hi, I wanted to ask if you're free tomorrow.",
  friendly: "Hey! Just wondering, are you free tomorrow? 😊",
  concise: "Free tomorrow?",
  formal: "Good day. May I ask whether you are available tomorrow?",
  grammar: "hey i wanted to ask if you're free tomorrow",
};
let toneList = [];

// Built-in tones, then translate and custom tones from settings. Selects `current` if still listed.
function fillTones(current) {
  toneList = [
    { value: "polished", label: "Polished" },
    { value: "friendly", label: "Friendly" },
    { value: "concise", label: "Concise" },
    { value: "formal", label: "Formal" },
    { value: "grammar", label: "Fix grammar only" },
    ...translateTones($("languages").value),
    ...parseCustomTones($("customTones").value),
  ];
  const selected = toneList.some((t) => t.value === current) ? current : "polished";
  $("defaultTone").replaceChildren(...toneList.map((t) => {
    const label = document.createElement("label");
    const input = Object.assign(document.createElement("input"), { type: "radio", name: "tone", value: t.value, checked: t.value === selected });
    const chip = Object.assign(document.createElement("span"), { className: "chip", textContent: t.label });
    input.addEventListener("change", () => { wanted = t.value; preview(); });
    label.append(input, chip);
    return label;
  }));
  preview();
}

function preview() {
  const t = toneList.find((x) => x.value === tone());
  if (!t) return;
  const el = $("result");
  el.textContent = SAMPLES[t.value] || (t.instruction ? `Instruction: ${t.instruction}` : `Translates your draft to ${t.language}.`);
  el.classList.remove("in"); void el.offsetWidth; el.classList.add("in");
  const name = { anthropic: "Claude", openai: "OpenAI", ollama: "Local Ollama" }[provider()];
  $("via").textContent = `${t.label} · via ${name}`;
}

// Only the selected provider's fields show; hidden values are still saved.
function providers() {
  const main = provider();
  document.querySelectorAll("[name=mainProvider]").forEach((r) => {
    const key = $(r.value === "openai" ? "openaiKey" : "apiKey").value.trim();
    r.parentElement.querySelector(".role").textContent =
      r.value === main ? "Main" : main !== "ollama" && r.value !== "ollama" ? (key ? "Backup" : "Add key") : "";
  });
  $("anthropic").classList.toggle("shut", main !== "anthropic");
  $("openai").classList.toggle("shut", main !== "openai");
  $("local").classList.toggle("shut", main !== "ollama");
  $("rule").textContent = main === "ollama"
    ? "Local never falls back to a cloud provider. Your cloud keys are kept."
    : "The other cloud provider is the backup, used only when the main one fails. With one key, that one is always used. To add or change its key or model, select it, then switch back.";
  preview();
}

async function save() {
  await chrome.storage.local.set({
    apiKey: $("apiKey").value.trim(),
    openaiKey: $("openaiKey").value.trim(),
    mainProvider: provider(),
    openaiModel: $("openaiModel").value,
    defaultTone: tone(),
    model: $("model").value,
    refineContext: $("refineContext").checked,
    aboutMe: $("aboutMe").value.trim(),
    customTones: $("customTones").value.trim(),
    languages: $("languages").value.trim(),
    ollamaModel: $("ollamaModel").value.trim(),
  });
}

$("save").addEventListener("click", async () => {
  await save();
  dirty(false);
  status("Saved. Reload WhatsApp Web to apply new tones or languages.", "ok");
});

$("test").addEventListener("click", async () => {
  await save();
  dirty(false);
  const providers = [["anthropic", "Claude", "apiKey"], ["openai", "OpenAI", "openaiKey"]].filter(([, , id]) => $(id).value.trim());
  if (provider() === "ollama") providers.push(["ollama", "Ollama"]);
  if (!providers.length) return status("Add at least one API key.", "err");
  status("Testing…");
  const lines = [];
  let failed = false;
  for (const [provider, name] of providers) {
    const res = await chrome.runtime.sendMessage({
      type: "refine",
      text: "hey i wanted ask if your free tomorow",
      tone: "polished",
      provider,
    });
    if (res?.error) failed = true;
    lines.push(res?.error ? `${name}: ${res.message}` : `${name}: works! Sample: "${res.text}"`);
  }
  status(lines.join("\n"), failed ? "err" : "ok");
});

document.querySelector("main").addEventListener("input", () => dirty(true));
document.querySelectorAll("[name=mainProvider]").forEach((r) => r.addEventListener("change", providers));
for (const id of ["apiKey", "openaiKey"]) $(id).addEventListener("input", providers);
for (const id of ["customTones", "languages"]) $(id).addEventListener("input", () => fillTones(wanted));

document.querySelectorAll("[data-show]").forEach((b) => b.addEventListener("click", () => {
  const input = $(b.dataset.show), show = input.type === "password";
  input.type = show ? "text" : "password";
  b.textContent = show ? "Hide" : "Show";
  b.setAttribute("aria-pressed", show);
}));

// Highlight the section in view. The last one is too short to reach the observer band.
const mark = (id) => document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("on", a.hash === `#${id}`));
const spy = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) mark(e.target.id);
}, { rootMargin: "-20% 0px -60% 0px" });
document.querySelectorAll("main section").forEach((s) => spy.observe(s));
addEventListener("scroll", () => {
  if (innerHeight + scrollY >= document.body.scrollHeight - 4) mark("s-you");
});
