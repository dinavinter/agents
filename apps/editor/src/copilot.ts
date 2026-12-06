import {codeiumOtherDocumentsConfig, copilotPlugin, Language, startCompletion} from "@valtown/codemirror-codeium";
import { keymap } from "@codemirror/view";


/** Non-empty key, or null when Codeium must not be mounted. */
export function copilotApiKey(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const key = value.trim();
    return key.length > 0 ? key : null;
}

export function codeiumCopilot() {
    const apiKey = copilotApiKey(import.meta.env.VITE_COPILOT_API_KEY);
    if (!apiKey) return [];

    return [
        codeiumOtherDocumentsConfig.of({
            override: () => [
                {
                    absolutePath: "https://esm.town/v/foo.ts",
                    text: `export const foo = 10;
                            const hiddenValue = "https://macwright.com/"`,
                    language: Language.TYPESCRIPT,
                    editorLanguage: "typescript",
                } 
              
               
                    
            ],
        }),
        copilotPlugin({
            apiKey,
            shouldComplete(context) {
                if (context.tokenBefore(["String"])) {
                    return true;
                }
                const match = context.matchBefore(/(@(?:\w*))(?:[./](\w*))?/);
                return !match;
            },
        }),
        keymap.of([
            {
                key: "Cmd-k",
                run: startCompletion,
            },
        ])
    ];
}

export const copilotStyle = `
.cm-ghostText,
.cm-ghostText * {
  opacity: 0.6;
  filter: grayscale(20%);
  cursor: pointer;
}

.cm-ghostText:hover {
  background: #eee;
}
`;
