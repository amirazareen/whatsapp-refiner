const $ = (id) => document.getElementById(id);

function status(text, kind = "") {
  const el = $("status");
  el.textContent = text;
  el.className = kind;
}

// A saved model that's no longer in the list shows as its successor, so saving doesn't drop it.
const NEWER = { "claude-sonnet-5-5": "claude-sonnet-5-6", "claude-opus-5-5": "claude-opus-5-6", "gpt-6.1-sol": "gpt-6.2-sol" };

const KEYS = ["apiKey", "openaiKey", "mainProvider", "defaultTone", "model", "openaiModel", "refineContext", "aboutMe", "customTones", "languages", "ollamaModel"];
chrome.storage.local.get(KEYS, (s) => {
  $("apiKey").value = s.apiKey || "";
  $("openaiKey").value = s.openaiKey || "";
  $("mainProvider").value = s.mainProvider || "anthropic";
  $("openaiModel").value = NEWER[s.openaiModel] || s.openaiModel || "gpt-6-luna";
  $("model").value = NEWER[s.model] || s.model || "claude-haiku-5-5";
  $("refineContext").checked = s.refineContext !== false;
  $("aboutMe").value = s.aboutMe || "";
  $("customTones").value = s.customTones || "";
  $("languages").value = s.languages || "";
  $("ollamaModel").value = s.ollamaModel || "";
  fillTones(s.defaultTone || "polished");
});

// Built-in tones, then translate and custom tones from settings. Keeps `current` if still listed.
function fillTones(current) {
  const tones = [
    { value: "polished", label: "Polished" },
    { value: "friendly", label: "Friendly" },
    { value: "concise", label: "Concise" },
    { value: "formal", label: "Formal" },
    { value: "grammar", label: "Fix grammar only" },
    ...translateTones($("languages").value),
    ...parseCustomTones($("customTones").value),
  ];
  $("defaultTone").replaceChildren(...tones.map((t) => {
    const option = document.createElement("option");
    option.value = t.value;
    option.textContent = t.label;
    return option;
  }));
  $("defaultTone").value = tones.some((t) => t.value === current) ? current : "polished";
}

async function save() {
  await chrome.storage.local.set({
    apiKey: $("apiKey").value.trim(),
    openaiKey: $("openaiKey").value.trim(),
    mainProvider: $("mainProvider").value,
    openaiModel: $("openaiModel").value,
    defaultTone: $("defaultTone").value,
    model: $("model").value,
    refineContext: $("refineContext").checked,
    aboutMe: $("aboutMe").value.trim(),
    customTones: $("customTones").value.trim(),
    languages: $("languages").value.trim(),
    ollamaModel: $("ollamaModel").value.trim(),
  });
}

$("save").addEventListener("click", async () => {
  // Rebuild first so the saved default tone is one that is still listed.
  fillTones($("defaultTone").value);
  await save();
  status("Saved. Reload WhatsApp Web to apply new tones or languages.", "ok");
});

$("test").addEventListener("click", async () => {
  await save();
  const providers = [["anthropic", "Claude", "apiKey"], ["openai", "OpenAI", "openaiKey"]].filter(([, , id]) => $(id).value.trim());
  if ($("mainProvider").value === "ollama") providers.push(["ollama", "Ollama"]);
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
