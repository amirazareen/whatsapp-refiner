# Chrome Web Store submission kit

Copy-paste answers for the Developer Dashboard (https://chrome.google.com/webstore/devconsole). Keep this file in sync with `PRIVACY.md` and the code.

## 1. Package

Commit everything first, then from this folder run:

```bash
git archive --format=zip -o text-refiner.zip HEAD manifest.json background.js shared.js page.js content.js content.css options.html options.js icons
```

Upload `text-refiner.zip`. Only committed files go in, without tests or docs. Raise `version` in `manifest.json` before every new upload.

## 2. Store listing tab

**Name** (from the manifest): Text Refiner for WhatsApp Web

**Summary** (from the manifest description, max 132 characters):
AI writing help for WhatsApp Web: refine drafts, draft replies, explain messages, catch up on chats. Not affiliated with WhatsApp.

**Category:** Productivity → Communication. Any Productivity sub-category is fine.

**Description:**

```
Write better WhatsApp Web messages with AI, using your own Anthropic (Claude) or OpenAI API key, or a local model with Ollama.

• ✨ Refine: polish your draft next to the send button. Pick a tone (Polished, Friendly, Concise, Formal, Fix grammar only, → English, → Bahasa Melayu) and choose from 3 versions. Add your own tones and translate languages in settings. Alt+R refines straight away. Works in the message box, the "Edit message" box and photo/video captions. @mentions are kept.
• 💬 Draft reply: hover over a message and get a reply written in your own style, learned from your messages in that chat. Type what you want to say first and the reply says it.
• 💡 Explain: get a private explanation of a message or screenshot, with a Copy button.
• 📝 Catch me up: summarise what is new since your last catch-up of a chat (Shift+click for everything loaded) and see what is waiting for your answer. "Copy for AI" turns the summary into a ready prompt for any AI tool.
• Each chat remembers its tone and an optional note (🗒). An optional "About me" note makes results sound like you.
• Set both keys to use one provider as an automatic backup for the other.
• Local mode: run the AI on your own computer with Ollama, with no API key and no cloud backup (it cannot read pictures).

Nothing is ever sent for you: every result goes into the message box or a private panel for you to review. Data is sent only when you click, and only to the AI provider you chose (in Local mode, Ollama on your own computer). There are no analytics and no developer server.

For Claude or OpenAI you need your own API key from console.anthropic.com or platform.openai.com; that provider bills the usage. Local mode needs Ollama installed instead.

Not affiliated with, endorsed by or sponsored by WhatsApp or Meta. WhatsApp is a trademark of WhatsApp LLC.
```

**Icon:** `icons/icon128.png`

**Screenshots** (at least one, 1280×800 or 640×400, PNG or JPEG). Use a test chat or blur names and photos, so no private conversation is shown:
0. Optional: the settings page (with API keys empty)
1. The ✨▾ pill next to the send button, with the 3-version picker open
2. 💬 or 💡 on hover, with the drafted reply or explanation panel
3. The 📝 catch-up panel with the "Copy for AI" button

**Small promo tile** (440×280): optional for Unlisted, recommended for Public.

**Language:** English

## 3. Privacy practices tab

**Single purpose:**
AI writing help inside WhatsApp Web: it refines the user's drafts and, on request, drafts replies, explains messages and summarises chats, using the AI provider key the user supplies.

**Permission justification.** The dashboard has two boxes:

*storage justification* (233 characters):

```
Saves the user's settings locally: API keys, chosen models and provider, default tone, "About me" note, chat-context switch, custom tones and translate languages, and per chat the remembered tone, the user's note and a catch-up mark.
```

*Host permission justification* covers every host in the manifest in one box (810/1,000 characters):

```
This extension needs these hosts, each used only for its single purpose (AI writing help in WhatsApp Web):

- https://web.whatsapp.com/* (content script): adds the ✨ refine, 💬 draft-reply, 💡 explain and 📝 catch-up buttons to WhatsApp Web. When the user clicks one, it reads only the draft or the chat messages needed for that action, and puts the result in the message box or a private panel. It never sends WhatsApp messages on the user's behalf.
- https://api.anthropic.com/* and https://api.openai.com/*: send that one request to the AI provider whose API key the user entered (Claude or OpenAI). If both keys are set, the second provider is used only as a backup when the first fails.
- http://127.0.0.1:11434/*: send that request to Ollama on the user's own computer, only when they choose Local as the main provider.

Requests are made only when the user clicks a button or presses Alt+R. There is no developer server and no analytics.
```

The yellow "may require an in-depth review" warning appears for any extension with host permissions. It only means the review can take longer; nothing needs changing.

**Are you using remote code?** Pick *No, I am not using remote code*. The Justification box below it then stays greyed out; leave it empty.

**Data usage.** Tick these four. It is safer to declare too much than too little, because under-declaring is a common reason for rejection:
- **Personally identifiable information:** senders' names in the messages sent, and anything the user writes in "About me" or in chat notes
- **Personal communications:** the messages and pictures the user chooses to refine, reply to, explain or summarise
- **Authentication information:** the user's own API keys, stored locally and sent only to their provider
- **Website content:** the WhatsApp Web text and pictures the extension reads when the user clicks

Leave the rest unticked: health, financial and payment, location, web history, and user activity (no clicks, keystrokes or browsing are tracked). If the dashboard's category list differs from this one, use these four as the guide.

**Certifications.** Tick all three:
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

Sending the data to Anthropic or OpenAI counts as an approved use: it is needed for the feature the user asked for, and it goes to the provider the user chose.

**Privacy policy URL:**
https://github.com/amirazareen/whatsapp-refiner/blob/main/PRIVACY.md

## 4. Distribution tab

- **Visibility:** *Unlisted* (only people with the link) or *Public*
- **Regions:** All regions
- **Pricing:** Free

## 5. Notes for the reviewer (optional field)

```
To test: install, open the extension options, choose Claude or OpenAI, enter its API key, click "Test keys", then open web.whatsapp.com and any chat. Type a draft and click ✨ next to the send button. Hover over a message for 💬 and 💡; click 📝 in the chat header, and 🗒 to add a chat note. The extension never sends WhatsApp messages; results go into the message box or a private panel.
```
