# Architecture rules
- Digital receptions use a transactional authenticated RPC, an independent sequence and a unique request ID; this prevents partial saves and duplicate receipts on retries.
- A reception links to the existing ficha as its machine/repair record; physical repairs remain standalone fichas to avoid duplicated machine data and mandatory digital receipts.
- Thermal reception HTML is separate from existing ficha PDF/label generation; this preserves current documents and allows variable-height receipt printing.- WhatsApp "ready" notices are queued by a database trigger on ficha state change (one per ficha) and sent by the local `bot/` program, which signs in as an app user; the web app only displays/retries the queue, so sending works without the app open.
