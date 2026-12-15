---
title: Public learning search
description: Find w3Develops public learning pages and guides through a small read-only API.
---

The anonymous public search returns up to eight links and short descriptions from a curated list. It does not search member profiles, private groups, notes, or live membership and schedule data. The search does not call a model or a database.

For A2A clients, the [Agent Card](/.well-known/agent-card.json) describes the same public search over A2A 1.0 JSON-RPC. Send one plain-text message with short topic keywords. The service returns one message immediately and does not require an account.

- Send a GET request to [/.well-known/search?q=study%20groups](/.well-known/search?q=study%20groups).
- Supply one `q` parameter with 1 to 160 characters. Use short topic names or keywords.
- A successful response is Markdown. No matches is a valid outcome. Check the linked site page for the current details rather than relying on a search excerpt.
- Do not send credentials or personal data in a query.

The [public resource directory](/api/v1/resources) also provides curated links as JSON. See the [public API contract](/openapi.json) for its schema. Anyone can use the directory and public search without an account or API key.

For personal projects that need the approved study-group directory, sign in and [request developer API access](/developer/access). Describe your use case without including personal data or credentials. A maintainer reviews the request. Approved developers use the w3Develops CLI and consent in their browser before it receives a short-lived read-only token.

See the site's [current content-use policy](/robots.txt) for its preferences on search, AI input, and AI training.
