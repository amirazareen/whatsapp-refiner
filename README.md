# Text Refiner for WhatsApp Web

> Not affiliated with, endorsed by or sponsored by WhatsApp or Meta. WhatsApp is a trademark of WhatsApp LLC.

A Chrome/Edge extension that refines your WhatsApp Web drafts with Claude, OpenAI or a local model (Ollama) before you send them. Privacy policy: [PRIVACY.md](PRIVACY.md).

- **✨ Refine** button and ▾ tone picker next to the send button (also in the "Edit message" box and the photo/video caption box). Clicking ✨ shows 3 versions to pick from (shorter / best / different wording)
- **Alt+R** hotkey while typing: refines and inserts one version straight away
- Tones: Polished, Friendly, Concise, Formal, Fix grammar only, → English, → Bahasa Melayu. Add your own **custom tones** and **translate languages** in settings; they appear in the picker
- Each chat remembers the tone you last picked there
- Keeps the language you typed, except the → English / → Bahasa Melayu tones, which translate
- **About me** note in settings, sent with every request so results sound like you
- **🗒 Chat note:** button in the chat header to save a note about this chat (for example "my boss; reply in BM"). It is kept in this browser for that chat name and sent with ✨ and 💬 in that chat
- **📝 Catch me up:** button in the chat header that summarises only the messages since your last catch-up of that chat, and lists what is waiting for your answer. Shift+click summarises everything loaded. **📋 Copy for AI** copies the summary as a ready prompt (chat name, date, `<chat_summary>`, then a `Task:` line for you to fill in); the summary text can also be selected and copied
- **💬 Draft reply:** hover over any incoming message and click 💬. Claude reads the recent conversation and writes a reply to that message in your own style (learned from your messages in the chat), then puts it in the message box. In a group, the reply starts with a real tag of the person whose message you clicked. Type what you want to say in the message box first: that text is used as the intent, so the reply says it. Undo brings your typed text back.
- **💡 Explain:** hover over any message (yours too) and click 💡. A private panel explains what the message or screenshot shows, with a **📋 Copy** button. Nothing is put in the message box or sent.
- Works with an **Anthropic (Claude) or OpenAI API key**, or both: choose the main one in settings, and the other is used as a backup if the main one fails (bad key, out of credit, rate limit, outage). The message toast then says "via … (backup)"
- ✨ keeps @mentions as real tags (if one can't be kept, the toast tells you to re-tag it)
- 💬 replies can tag people as real tags, if someone has already tagged them in the messages on screen; apart from the sender, anyone else is written as a plain name
- Never sends anything for you: you review the result and press Enter yourself
- **Undo** in the toast, or Ctrl+Z

## Local AI (Ollama)

To keep chat text on your computer, install [Ollama](https://ollama.com), run `ollama pull qwen3:8b`, then:

1. Let extensions call Ollama (PowerShell, once), then quit Ollama from the tray and reopen it:
   `[Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', 'chrome-extension://YOUR_EXTENSION_ID', 'User')`
   (the ID is shown on `chrome://extensions`)
2. Reload the extension, open its settings, click **Check local AI**, pick a model, choose the **Local** card and click **Save**.

Local mode needs no API key, never falls back to a cloud provider and can't read pictures.

## Install

**From the Chrome Web Store:** [Text Refiner for WhatsApp Web](https://chromewebstore.google.com/detail/effcjbfobahconhichjelgpikjadppcm). Click **Add to Chrome** (in Edge, first allow extensions from other stores when it asks), then follow steps 4 and 5 below.

**From this folder (for development):**

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and pick this folder.
4. Click the extension's toolbar icon to open settings. Choose **Claude** or **OpenAI**, paste its API key, then click **Test keys**. For a backup, choose the other card, paste its key, then switch back to your main one and click **Save**.
5. Open (or reload) https://web.whatsapp.com.

## Privacy

In Local mode, everything described here goes only to Ollama on your own computer (except **Test keys**, which also tests any cloud keys you entered). Otherwise, your draft is sent to your main provider (`api.anthropic.com` or `api.openai.com`) only when you click ✨ or press Alt+R. Unless you untick "Use chat context when refining" in settings, the last 12 messages of the open chat (text only) are sent with it so the rewrite fits the conversation. When you click 💬, the text in the message box (if any) and the open chat's recently loaded messages (up to about 25 around the chosen one, plus up to 15 of your older messages there as style examples), with the senders' names and times, are sent too. That includes the other person's messages, any quoted text, and up to 4 pictures from the message you're replying to (so the AI can read screenshots). When you click 💡, the same nearby messages and up to 4 pictures of that message are sent (no style examples). When you click 📝, the messages of the open chat since your last catch-up of that chat (all loaded messages after Shift+click), up to the last 60 (text, names and times), are sent. Your "About me" note, if set, is sent with every request. The chat's 🗒 note, if set, is sent with ✨ and 💬 in that chat, and a custom tone's instruction is sent with ✨ when you pick that tone. **📋 Copy for AI** and **📋 Copy** only put text on your clipboard; if you paste it into another AI tool, that tool receives a summary of other people's messages. If both keys are set and the main provider fails (network error, bad key, out of credit, rate limit or outage), the same request is sent to the other provider; it is not resent when the AI declines a request. The API keys, settings, custom tones, translate languages and chat notes are kept in the browser's local extension storage, along with a short hash per chat for 📝 (not the message text). There is no analytics or other network traffic.

## Troubleshooting

- **No ✨ button:** reload WhatsApp Web after installing or updating the extension. WhatsApp sometimes changes its page layout; the selectors are in `findEditor()` in `content.js`.
- **"Extension was reloaded":** refresh the WhatsApp tab. It can also show when a request takes longer than about 30 seconds (Chrome stops the extension's background worker), for example 📝 on a long chat with Sonnet or Opus: try again, or pick a faster model in settings.
- **"Could not reach Ollama":** open the Ollama app. **"Ollama refused the extension":** check `OLLAMA_ORIGINS` (see Local AI above), then restart Ollama.
- **"Network error: could not reach …":** no connection, or the AI did not answer within 90 seconds. If both keys are set, the backup provider is tried automatically.
- **No 💬 / 💡 / ✨ in some box:** WhatsApp may have changed its layout. Check the extension's **Errors** page in `chrome://extensions` for a `[WhatsApp Refiner]` warning. The layout warnings list only the page structure needed to fix the selectors, never message text (the "insert failed" warning does include your draft).

## Tests

```bash
node --test test/background.test.js
node --test test/shared.test.js
```

## Publishing

See [STORE.md](STORE.md) for the Chrome Web Store upload zip command, listing text and privacy answers.
