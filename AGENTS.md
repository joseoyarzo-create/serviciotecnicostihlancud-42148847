# Architecture rules
- Digital receptions use a transactional authenticated RPC, an independent sequence and a unique request ID; this prevents partial saves and duplicate receipts on retries.
- A reception links to the existing ficha as its machine/repair record; physical repairs remain standalone fichas to avoid duplicated machine data and mandatory digital receipts.
- Thermal reception HTML is separate from existing ficha PDF/label generation; this preserves current documents and allows variable-height receipt printing.
- WhatsApp ready notices are queued on saves of ready fichas with a missing notice, guarded by an eligibility function and unique ficha ID; the local `bot/` worker sends them, so missing notices recover without duplicate messages or requiring the app open.
- Apply the automatic-ready rule in the shared ficha save function, not status-only updates; this covers document saves without changing historical records or manual status controls.
- Install the WhatsApp worker per Windows user with portable Node, DPAPI credentials and a hidden startup supervisor; this avoids manual commands, plaintext passwords and duplicate processes.
- Retain local WhatsApp send receipts and recover interrupted sends as errors, never automatic retries; this avoids duplicates when cloud synchronization or the PC fails.