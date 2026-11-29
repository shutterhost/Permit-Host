# Project guidance for Claude

PermitHost: search a location in Australia, New Zealand or Antarctica and get
the drone rules first, then the photography rules, the land manager and a link
to the official source. Part of the Shutter Host family. See `docs/PLAN.md` for
the product and `docs/DATA.md` for the data.

## Permit data is the product

- Never invent rules, fees or lead times. Every stated field cites an official
  source (government, land manager, regulator) that was actually read: fetched,
  pasted from the page, or supplied as the file. A search snippet or an AI
  summary is not a source.
- If no official source states something, mark the field `not-stated` with who
  to ask. Never fill the gap from memory.
- When two official pages disagree, record both in `conflicts`.
- Summaries in our own words, never copied from the source.
- `npm run validate` must pass, and `npm test` too.

## Security

- All permit content is free and public. Account features (saved locations and
  rule change alerts, on a free Shutter Host account) will use the Hub's
  sign-in, enforced on the server, never only by hiding things in the UI.
- Do not add an external service, analytics or a remote font without a clear
  reason, and send no personal data to a service that does not need it.

## Writing style

Never use em dashes or en dashes in code, comments, docs, data, commit messages
or user-facing copy. Use a colon, a comma, parentheses or two sentences instead.
A plain ASCII hyphen is fine for ranges and empty-value placeholders. The
validator rejects dashes in data files.

Never use emojis in user-facing or marketing copy, docs or commit messages. Use
plain words and labels instead.
