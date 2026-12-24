// Runs in the page's own world (manifest "world": "MAIN") so it can read WhatsApp's React data.
// Private WhatsApp internals: if they move, the reply is drafted without a tag.
// content.js asks by dispatching `wr-sender` on a message; the sender's id lands in data-wr-sender.
document.addEventListener(
  "wr-sender",
  (e) => {
    try {
      const el = e.target;
      const key = Object.keys(el).find((k) => k.startsWith("__reactFiber"));
      let p = key ? el[key] : null;
      for (let i = 0; p && i < 15; i++, p = p.return) {
        const msg = p.memoizedProps?.msg;
        const id = (msg?.__x_id || msg?.id)?.participant?._serialized;
        if (typeof id === "string" && /^\d+@(lid|c\.us)$/.test(id)) {
          el.setAttribute("data-wr-sender", id);
          return;
        }
      }
    } catch (err) {}
  },
  true
);
