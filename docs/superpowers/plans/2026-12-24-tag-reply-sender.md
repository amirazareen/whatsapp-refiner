# Tag the Sender on 💬 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In a group chat, a reply drafted with 💬 starts with a real tag of the person whose message was clicked.

**Architecture:** WhatsApp turns a hidden marker (`<id>@lid` between zero-width spaces) in its `application/whatsapp` clipboard data into a tag; `setDraft` already pastes that. So we need the sender's id and the name WhatsApp shows in a tag. Task 0 finds out whether the page exposes them.

**Tech Stack:** Chrome MV3, plain JavaScript, `node:test`.

**Spec:** the request of 2026-12-24: "tag the person from which i click the 💬 reply icon".

## Global Constraints

- Never press Enter or Tab, and never send.
- Groups only. One-to-one chats behave as today.
- If a real tag can't be made, the reply is still drafted; never lose it.
- Branch `enhancements-1.3` (needs commit `c62ace7`). Version stays 1.3.0.

## Review Focus

- The typed intent already tags that person: one tag, not two.
- The AI opens with their name anyway: avoid "@Sam Hi Sam".
- WhatsApp shows a different name in the tag than on the message (contact name vs `~name`): the paste check must still pass.
- The clicked message is mine, or the chat is one-to-one: no tag.
- The tag doesn't stick: the existing "re-tag" toast appears.

---

### Task 0: Find the sender's id (done 2026-12-24, on a real group)

- A tag's marker is `<digits>@lid`, and the tag shows `@` + the same name as `data-pre-plain-text` (checked for one saved contact; a `~name` non-contact is **not checked**).
- The message row's attributes do **not** hold the sender's id: `data-id` is only the message id.
- WhatsApp's React data does: walking up from the `conv-msg-` element, `memoizedProps.msg.__x_id.participant._serialized` is the same `<digits>@lid`.

**Route A, with one addition:** only a script in the page's own world can read React data, so it needs a small `MAIN`-world content script. This is private WhatsApp internals: if it moves, the reply is drafted without a tag.

### Task 1: `page.js`, the sender lookup

**Files:** Create `page.js`. Modify `manifest.json`.

**Produces:** dispatching `new CustomEvent("wr-sender", { bubbles: true })` on a message element sets its `data-wr-sender` attribute to the sender's id before `dispatchEvent` returns.

- [ ] `page.js`: a capturing `document` listener for `wr-sender`. From `e.target`'s `__reactFiber…` key, walk `.return` at most 15 levels; take `p.msg.__x_id || p.msg.id`, then `.participant._serialized`. Set the attribute only if it matches `/^\d+@(lid|c\.us)$/`. Wrap in `try`.
- [ ] `manifest.json`: a second `content_scripts` entry, same match, `"js": ["page.js"], "world": "MAIN"`. No new permission.
- [ ] `node --check page.js`, commit.

### Task 2: Tag helper

**Files:** Modify `shared.js`. Test `test/shared.test.js`.

**Produces:** `prependTag(text: string, wa: string|undefined, name: string, id: string) -> { text, wa, token }`: `token` is `"\u200b" + id + "\u200b"`; `text` becomes `name + " " + text`; `wa` becomes `token + " " + (wa || text)` using the original `text`. If `wa` already contains `token`, both are returned unchanged.

- [ ] Failing tests: `prependTag("hi", undefined, "@Sam", "1@lid")` gives text `"@Sam hi"` and wa `"\u200b1@lid\u200b hi"`; a `wa` that already has the token is unchanged.
- [ ] Implement, run `node --test test/shared.test.js`, commit.

### Task 3: Use it in 💬

**Files:** Modify `content.js` (`draftReplyTo`), `background.js` (`draftReply` branch). Test `test/background.test.js`.

**Consumes:** `wr-sender`, `prependTag`.

- [ ] Before the request: dispatch `wr-sender` on the row's `[data-testid^="conv-msg-"]` element (or the row) and read `data-wr-sender`. No attribute means a one-to-one chat or a failed lookup: carry on without a tag. The name is `"@" + readMessage(row).sender`; no sender, no tag.
- [ ] Send `tagging: <sender>` in `draftReply`. In `background.js`, when set, add to the system prompt: `"The reply will start with a tag of <sender>; don't open with their name."` Test that it is there.
- [ ] After the reply arrives, call `prependTag(res.text, res.wa, name, id)` and add `{ token, name }` to `tags.mentions`, so the existing check in `insertWithUndo` warns if it didn't stick. Do this in `content.js`: `maskMentions` in the background needs a `wa`, which is absent when nothing was typed.
- [ ] `node --check content.js`, run both test files, commit.

### Task 4: Docs and check

**Files:** Modify `README.md` (one sentence on the 💬 bullet), `STORE.md` (add `page.js` to the `git archive` list).

- [ ] Commit.
- [ ] By hand, in a test group: 💬 with an empty box; with text typed; with that person already tagged; then **Undo**; a non-contact sender. In a one-to-one chat: no tag.
