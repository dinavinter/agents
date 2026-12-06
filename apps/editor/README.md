# @cxai/ide

`@cxai/ide` **1.0.13** is this workspace's TypeScript editor. Importing it registers the custom element `<ts-editor>`.

The package published on npm as `@cxai/ide` **1.0.23** is a different package. This copy stays at 1.0.13 and does not depend on the registry build.

`<ts-editor>` is a browser element. `customElements.define` runs at import time. CodeMirror 6 edits JavaScript and JSX. TypeScript autocomplete, lint, hover, and go-to-definition come from `@valtown/codemirror-ts`. The language service runs in a worker (`src/worker.ts`) on `@typescript/vfs`, with automatic type acquisition from `@cxai/ata`.

## Usage

```html
<script type="module">
  import "@cxai/ide";
</script>

<ts-editor
  value="import { createMachine } from 'xstate';"
  url="ws://localhost:1234"
  room="demo"
  component="codemirror"
></ts-editor>
```

Omit `url` (and leave `YJS_URL` unset) for a local editor with no collaboration socket.

### Attributes

| Attribute | Meaning |
| --- | --- |
| `value` | Document text. Applied when the element connects, and again if the attribute changes. |
| `url` | Hocuspocus WebSocket URL. Collaboration starts only when this is a real URL, or when `YJS_URL` is set. An empty value or the unsubstituted placeholder `%YJS_URL%` does not connect. `ws://localhost:1234` is used only after that opt-in, when neither the attribute nor `YJS_URL` is a concrete URL. |
| `room` | Yjs room name. Defaults to `default`. The placeholder `%YJS_ROOM%` is ignored. |
| `component` | `Y.Text` name shared with peers. Defaults to `codemirror`. |

`element.value` also gets and sets the current CodeMirror document.

## Collaboration

Hocuspocus (`@hocuspocus/provider`, `y-codemirror.next`) is optional. The provider is not constructed, and nothing dials a socket, when `YJS_URL` is unset and `url` is empty or still `%YJS_URL%`.

The demo `index.html` writes `url="%YJS_URL%"` and `room="%YJS_ROOM%"`. Vite replaces those from the environment (`envPrefix` includes `YJS_`). When the variables are unset, the placeholders stay in the page, the editor still renders, and those placeholders are not used as a WebSocket URL.

## Codeium

Ghost text comes from `@valtown/codemirror-codeium`. The plugin is mounted only when `VITE_COPILOT_API_KEY` is a non-empty string. Cmd-K calls `startCompletion`. A missing or empty key does not send `Authorization: Basic`.

## Environment

Copy `.env.example` to `.env` (gitignored at the repo root):

- `VITE_COPILOT_API_KEY`
- `YJS_URL`
- `YJS_ROOM`

## Scripts

- `npm run dev` — Vite dev server for `index.html`
- `npm run build` — `tsc && vite build`, emitting `dist/ide.js`, `dist/ide.cjs`, `dist/ide.iife.js`, and `dist/ide.umd.cjs`

`@cxai/ata` is a dependency because `src/worker.ts` imports it, so a production install can typecheck the source. The Vite library build still bundles it.

This package has no test script.
