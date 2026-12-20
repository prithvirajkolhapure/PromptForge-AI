# PromptForge AI

A private web workspace for turning everyday requests into editable prompts. Start with a sentence, pick a target AI and a style, then choose **Optimize prompt**. Turn on **Clarify first** for optional follow-up questions. The sliders open the tone, response language and additional context fields.

For example, enter “I want to learn Java for placement”, choose Beginner and 30 days in the clarification dialog, then try the Quick and Detailed styles. Select the score for a breakdown of the wording checks. Use the bookmark to save a result. Editing a previously stored result and bookmarking again creates a separate version.

## What runs where

- React, TypeScript and Vinext provide the editor, template browser and API routes. A Cloudflare Worker serves the production application.
- Local processing uses intent rules followed by a small TF-IDF classifier over topic descriptions. Each topic has a set of questions, a suggested response structure and constraints. The local engine can work without a language model. It assembles instructions in English and preserves the request, with the selected response language included as a direction for the target AI. Classification and sensitive-data detection can miss context. Check important details yourself.
- A compatible browser with the LanguageModel API can run generative rewriting and comparison on the device. Settings offers an explicit download button when the browser reports a downloadable model. Availability depends on the browser, hardware, available storage and supported languages. There is no automatic model download.
- The optional server generation route uses a server-side OPENAI_API_KEY and optional OPENAI_MODEL. It stays inactive when the key is missing. No credentials are included. Selecting a target such as Claude or ChatGPT only adapts the text. The selected optimization engine handles the rewrite. When a generative engine is active, **Test** requests two responses separately from that engine. The local optimizer offers a text comparison.
- A score is an estimate based on 20 visible lexical and structural checks. This metric cannot establish answer correctness or model performance.
- The private hosted version uses the site account for access. History and bookmarks are stored in Cloudflare D1 under each signed-in user's identifier. The workspace fetches up to 250 records, putting saved items first. Disable automatic history in Settings to keep only explicit bookmarks for future prompts. Existing entries can be individually deleted. The preview without an account uses browser storage. Settings stay in the browser.

## Development

Use Node.js 24 and the included npm lockfile. From the project root run the following commands.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_curious_joseph.sql
npm run dev
```

Apply the SQL migration once for a new local database. The dev server prints its URL. Production relies on the hosting platform's trusted authentication headers. When porting the backend to a different host, replace that identity adapter with server-verified authentication before enabling account storage or paid model access.

## Verification

```sh
node --experimental-strip-types --test tests/forge.test.mjs
npx tsc --noEmit
npm run build
```

The tests cover the 20 starter prompts, style and target combinations, request constraints, clarification fields, multilingual samples, the scoring formula, redaction and database record isolation. They run without credentials.

## Project guide

| File | Responsibility |
| --- | --- |
| `app/page.tsx` | Workspace navigation, editing, dialogs and result comparison |
| `app/use-workspace.ts` | Model discovery, optimization, storage and version management |
| `app/ui.tsx` | Reusable controls and score inspection |
| `lib/forge.ts` | Classification, prompt construction, scoring and sensitive text masking |
| `lib/validation.ts` | Validation for server requests |
| `app/api/prompts/route.ts` | Private history, bookmarking and deletion |
| `app/api/generate/route.ts` | Optional authenticated model calls |
| `db/schema.ts` | Drizzle table definitions |

The locally hosted Inter font is distributed with its license in `public/Inter-OFL.txt`.

