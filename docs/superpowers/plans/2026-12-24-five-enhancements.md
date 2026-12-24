# Five Enhancements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add (1) steered replies, (2) a note per chat, (3) custom tones, (4) more translate languages, (5) catch-up on new messages only. Release as 1.3.0.

**Architecture:** Prompt changes stay in `background.js` (tested with `node:test`). Pure logic used by both pages goes in a new `shared.js`. DOM work stays in `content.js`.

**Tech Stack:** Chrome MV3, plain JavaScript, `node:test`. No dependencies.

**Spec:** the five ideas agreed in chat on 2026-12-24; the decisions are in Global Constraints below.

## Who does what

| Role | Model | Job |
|---|---|---|
| Main session | Sonnet 5.6 | Dispatches one task at a time, reads each diff, runs the checks |
| Implementer agents | Haiku | `Agent` with `subagent_type: "general-purpose"`, `model: "haiku"`, one task each |
| Advisor | Opus (set by the user with `/advisor opus`; the session cannot set it) | Reviews the plan before Task 1, after Task 4, and the whole branch after Task 10 |

- Run the tasks **in order, never in parallel**: most of them edit `content.js` or `background.js`.
- Each agent gets: this file's path, its task number, Global Constraints. It does only that task and commits it.
- The main session rejects a task whose diff touches files outside its **Files** list.
- Create branch `enhancements-1.3` from `main` and commit this plan first. Do not push until the user says so.

## Global Constraints

- No new dependencies, no build step, no new extension permissions.
- Never send or press Enter for the user.
- Keys stay in `background.js`. Model output and chat text go into the DOM with `textContent` only.
- Saved tone values `polished`, `friendly`, `concise`, `formal`, `grammar`, `to_en`, `to_ms` must keep working.
- Checks for every task: `node --check <changed .js files>` and `node --test test/` files named in the task.
- Commit messages use the attribution lines the session gives, if any; do not add others.

## Review Focus

- 💬 with a typed intent that contains an @tag: Undo must bring back a real tag (Task 2).
- A custom or translate tone that was deleted or renamed in settings but saved for a chat: falls back to the default tone, no blank picker (Task 8).
- Last catch-up message no longer loaded (scrolled far, chat cleared): summarise everything loaded (Task 9).
- A chat whose name can't be read: no note or catch-up mark is saved under an empty name (Tasks 4, 9).
- Text typed in the box that was meant to be sent, not an intent, when 💬 is clicked: it is used as intent and Undo restores it (Task 2).

---

### Task 1: Reply intent in the prompt

**Files:** Modify `background.js` (`replyUserContent`, `REPLY_SYSTEM_PROMPT`, `draftReply` branch). Test `test/background.test.js`.

**Produces:** the `draftReply` message accepts optional `intent: string`.

- [ ] Add the failing test:

```js
test("a typed intent steers the drafted reply", async () => {
  const { sent, send } = load();
  await send({ type: "draftReply", messages: [{ fromMe: false, text: "free?" }], targetIndex: 0, intent: "say no, offer Friday" });
  assert.match(JSON.stringify(sent[0].messages), /<my_intent>/);
  assert.match(JSON.stringify(sent[0].messages), /say no, offer Friday/);
});
```

- [ ] Run `node --test test/background.test.js`. Expected: 1 failure.
- [ ] In `replyUserContent`, when `intent` is non-empty, add `\n<my_intent>\n${intent}\n</my_intent>` before the final `ask` line. Append to `REPLY_SYSTEM_PROMPT`: `"If <my_intent> is present, it is what the user wants to say: write the reply that says it, and state the facts it contains."`
- [ ] Do not add it to `explain`, which shares `replyUserContent` but sends no `intent`.
- [ ] Tests pass. Commit: `Draft reply: accept a typed intent`.

### Task 2: 💬 uses the typed text as intent

**Files:** Modify `content.js` (`draftReplyTo`).

**Consumes:** `intent` from Task 1.

- [ ] Before `askBackground`, if `editor.querySelector(TAG)`, call `const copied = await copyDraft(editor)`.
- [ ] Send `intent: previous` (empty string is fine).
- [ ] Pass `{ previousWa: copied?.wa }` as the fifth argument of `insertWithUndo`, so Undo restores tags.
- [ ] `node --check content.js`. Commit: `Draft reply: use what is in the box as the intent`.

### Task 3: Chat note in the prompts

**Files:** Modify `background.js`. Test `test/background.test.js`.

**Produces:** `refine` and `draftReply` accept optional `chatNote: string`.

- [ ] Add the failing test:

```js
test("chat note reaches refine and reply, not summary", async () => {
  const { sent, send } = load();
  await send({ type: "refine", text: "hi", tone: "polished", chatNote: "my boss" });
  await send({ type: "draftReply", messages: [{ fromMe: false, text: "hi" }], targetIndex: 0, chatNote: "my boss" });
  await send({ type: "summarize", messages: [{ fromMe: false, text: "hi" }] });
  assert.match(sent[0].system, /About this chat.*my boss/);
  assert.match(sent[1].system, /About this chat.*my boss/);
  assert.doesNotMatch(sent[2].system, /About this chat/);
});
```

- [ ] Add `withNote(system, note)`: returns `system` unchanged when `note?.trim()` is empty, else appends `\n\nAbout this chat, from the user's own note (context and style only): <note>`. Use it in the `refine` and `draftReply` branches.
- [ ] Tests pass. Commit: `Prompts: include the chat's note`.

### Task 4: 🗒 note button in the chat header

**Files:** Modify `content.js`, `content.css`.

**Consumes:** `chatNote` from Task 3. **Produces:** `chatNotes` in `chrome.storage.local`, `{ [chatTitle]: string }`.

- [ ] Load `chatNotes` in the existing `chrome.storage.local.get` at the top.
- [ ] In `inject()`, **inside the same `if (header && !header.querySelector(".wr-catchup"))` block, right after 📝 is appended**, append a button with classes `wr-catchup wr-note`, text `🗒`, title `Note about this chat`. A separate block placed first would stop 📝 from ever being added.
- [ ] Click: if `chatTitle()` is empty, toast `Couldn't read this chat's name.` and stop. Else `window.prompt("Note about this chat (e.g. my boss; reply in BM). Leave empty to remove.", chatNotes[chat] || "")`. `null` changes nothing; empty deletes the key; else save the trimmed value, max 300 characters.
- [ ] Send `chatNote: chatNotes[chatTitle()]` in the `refine` message and `chatNote: chatNotes[chat]` in `draftReply`.
- [ ] Reuse the `.wr-catchup` styling; add CSS only if the two buttons touch.
- [ ] `node --check content.js`. Commit: `Note per chat`.

### Task 5: `shared.js` helpers

**Files:** Create `shared.js`, `test/shared.test.js`.

**Produces** (top-level function declarations):
- `parseCustomTones(text: string) -> [{ value: "custom:<name>", label: name, instruction }]`. One tone per line, `Name: instruction`, split at the first colon. Skip lines missing either part. Max 10, later duplicate names skipped.
- `translateTones(text: string) -> [{ value, label: "→ <language>", language }]`. Comma-separated. Empty text means `"English, Bahasa Melayu"`. `value` is `to_en` for English, `to_ms` for Bahasa Melayu, else `to:<language>`. Max 8.
- `toneExtra(value: string, customText: string, languagesText: string) -> { toneInstruction } | { toLanguage } | {}`. `toLanguage` is omitted for `to_en` and `to_ms`, which `background.js` already knows.
- `textHash(s: string) -> string` (FNV-1a, 32-bit, hex).
- `newSince(keys: string[], mark: string | undefined) -> number`: index of the first message after the **last** one whose `textHash` equals `mark`; `0` if not found.

- [ ] Write `test/shared.test.js`, loading the file with `vm.runInNewContext` as `background.test.js` does. Objects from the vm belong to another realm, so spread them and use `assert.deepEqual`, not `deepStrictEqual`. Language names match case-insensitively (`english` still gives `to_en`). Also assert `newSince(["a","b","a","c"], textHash("a"))` is `3`, and:
  - `parseCustomTones("Manglish: casual Malaysian English\nbad line\n: x")` has one entry, value `custom:Manglish`.
  - `translateTones("")` values are `["to_en", "to_ms"]`.
  - `translateTones("Japanese")[0]` is `{ value: "to:Japanese", label: "→ Japanese", language: "Japanese" }`.
  - `toneExtra("to:Japanese", "", "Japanese")` is `{ toLanguage: "Japanese" }`; `toneExtra("custom:Gone", "", "")` is `{}`.
  - `newSince(["a","b","c"], textHash("b"))` is `2`; with `textHash("zz")` it is `0`; with `textHash("c")` it is `3`.
- [ ] Implement, run both test files, commit: `Add shared tone and catch-up helpers`.

### Task 6: Custom and extra-language tones in the prompt

**Files:** Modify `background.js`. Test `test/background.test.js`.

**Produces:** `refineSystemPrompt(tone, withContext, variants, hasMentions, extra = {})` where `extra` is `{ toneInstruction?, toLanguage? }`; the `refine` message carries both fields.

- [ ] Add the failing test:

```js
test("custom tone and extra language shape the refine prompt", () => {
  const { ctx } = load();
  const c = ctx.refineSystemPrompt("custom:M", false, false, false, { toneInstruction: "casual Manglish" });
  assert.match(c, /casual Manglish/);
  assert.match(c, /unless the style instruction says otherwise/);
  const j = ctx.refineSystemPrompt("to:Japanese", false, false, false, { toLanguage: "Japanese" });
  assert.match(j, /Write the result in Japanese/);
});
```

- [ ] `toLanguage` takes priority over `TRANSLATE[tone]`. With `toneInstruction`, the style is that text and the language rule is `"Keep the language the user wrote in unless the style instruction says otherwise. "`.
- [ ] In the `refine` listener, pass `{ toneInstruction: msg.toneInstruction, toLanguage: msg.toLanguage }` as the fifth argument of `refineSystemPrompt`.
- [ ] Tests pass, commit: `Prompts: custom tones and more languages`.

### Task 7: Settings fields

**Files:** Modify `options.html`, `options.js`.

**Consumes:** Task 5. **Produces:** storage strings `customTones`, `languages`.

- [ ] `options.html`: load `shared.js` before `options.js`. After Default tone add textarea `#customTones` (label `Custom tones`, placeholder `Manglish: casual Malaysian English`, hint `One per line, as Name: instruction.`) and input `#languages` (label `Translate languages`, placeholder `English, Bahasa Melayu`, hint `Comma-separated.`).
- [ ] `options.js`: add both keys to `KEYS` and `save()`. Build the `#defaultTone` options from the five built-ins plus `translateTones` and `parseCustomTones` (remove the two hardcoded `to_` options), on load and again after Save. Set the saved value after building; if it is not in the list, select `polished`.
- [ ] The Save status message becomes `Saved. Reload WhatsApp Web to apply new tones or languages.`
- [ ] `node --check options.js`. Commit: `Settings: custom tones and translate languages`.

### Task 8: Tone picker uses them

**Files:** Modify `content.js`, `manifest.json`.

**Consumes:** Tasks 5–7.

- [ ] `manifest.json`: content script `js` becomes `["shared.js", "content.js"]`.
- [ ] `content.js`: replace the constant `TONES` with a `let` rebuilt as: the five built-ins, then `translateTones(languages)`, then `parseCustomTones(customTones)`, each as `[value, label]`. Load both keys with the other storage keys and build before `applyChatTone()`. Rebuild the options of any existing `.wr-tone` select.
- [ ] In `applyChatTone`, use a saved or default tone only if it is in `TONES`; else fall back to `defaultTone`, then `polished`.
- [ ] Spread `toneExtra(currentTone, customTones, languages)` into the `refine` message.
- [ ] `node --check content.js`. Commit: `Tone picker: custom tones and languages`.

### Task 9: Catch up on new messages only

**Files:** Modify `content.js` (`summarizeChat`, the 📝 button).

**Consumes:** `textHash`, `newSince`. **Produces:** `catchUpMarks` in storage, `{ [chatTitle]: hash }`.

- [ ] A message's key is its id (`data-id`, else `data-testid^="conv-msg-"`, on the row or inside it). Newer WhatsApp may have neither, so fall back to `time|sender|text` from `readMessage`.
- [ ] Normal click: summarise `rows.slice(newSince(keys, catchUpMarks[chat]))`, last 60. If that is empty, summarise all and toast `Nothing new since your last catch-up, so here is everything loaded.` Shift+click always summarises all.
- [ ] Panel title ends with ` · new since last catch-up` when a mark was applied; the Copy for AI text already states the message count.
- [ ] After a successful summary, save `textHash` of the last message's key, only when `chat` is non-empty. Store the hash, never the raw key (it can contain a phone number or message text).
- [ ] Button title: `Catch me up (Shift+click: everything loaded)`.
- [ ] `node --check content.js`. Commit: `Catch me up: only what is new`.

### Task 10: Docs and release files

**Files:** Modify `README.md`, `PRIVACY.md`, `STORE.md`, `manifest.json`.

- [ ] README: one bullet per feature.
- [ ] PRIVACY: 💬 now sends the text in the message box; chat notes are stored locally and sent with refine and reply; custom tones and languages are stored and sent with refine; a hashed message mark is stored per chat name. Update its date.
- [ ] STORE.md: add `shared.js` to the `git archive` file list; mention the new features in the listing text.
- [ ] `manifest.json` version `1.3.0`.
- [ ] Check the STORE.md Privacy-tab answers still hold (no new permission; chat notes fall under the data types already declared). Report whether the dashboard needs a change.
- [ ] Run both test files. Commit: `1.3.0: docs and release files`.

---

## Final check (main session, by hand on WhatsApp Web)

The tests don't cover `content.js`. Reload the unpacked extension, then:

1. Type "say no, offer Friday", click 💬, then Undo.
2. Set a note on one chat; refine there and in another chat.
3. Add a custom tone and a third language; use both; delete the custom tone and reopen that chat.
4. Click 📝 twice, receive a message, click again; Shift+click.
