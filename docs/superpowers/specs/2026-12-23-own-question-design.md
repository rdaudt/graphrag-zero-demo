# Ask your own question (web version): design

> **Status: parked on 2026-12-23. Not being implemented.** No code was changed, and the Hugging Face endpoint and Vercel route were never tested.

**Intent:** visitors can type a question instead of only picking one of the 7.

**Constraints:** no new Vercel functions (Hobby limit reached); no model download in the browser, ever;
Hugging Face receives only the question, never the chunks.

**Approaches**
- Model in the browser: no backend, but a download. Rejected.
- Vercel function: rejected, no room.
- Hugging Face scores question against 100 sentences per request: simplest, but heavy use that may get flagged. Rejected.
- **Chosen:** a `vercel.json` route forwards `/api/embed` to Hugging Face, adding the token. It returns the question's
  embedding only; the page compares it with 100 stored vectors. Same model, so graph and preset results do not change.

**Scope:** web version only. The local demo and `graph_demo.py` are unchanged.

**Accepted:** needs paid Hugging Face credits (or PRO); anyone can call `/api/embed` (mitigated by one Vercel
rate-limit rule, an inference-only token and a small balance); the prototype does not scale.
