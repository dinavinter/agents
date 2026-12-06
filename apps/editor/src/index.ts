import { autocompletion } from '@codemirror/autocomplete';
import { javascript } from '@codemirror/lang-javascript';
import {
    tsAutocompleteWorker,
    tsFacetWorker,
    tsGotoWorker,
    tsHoverWorker,
    tsLinterWorker,
    tsSyncWorker,
} from '@valtown/codemirror-ts';
import { EditorView, basicSetup } from 'codemirror';
import * as Comlink from 'comlink';
import { containerStyles, editorTheme, tooltipStyles } from './styles';
import { cmCollab, collabComponent, collabRoom, collabTarget, readYjsRoom, readYjsUrl } from "./collab"
import * as ts from "typescript";
import TSWorker from "./worker.ts?worker&inline"
import {codeiumCopilot, copilotStyle} from "./copilot.ts";
// import {classHighlighter} from '@lezer/highlight';
// import {syntaxHighlighting} from '@codemirror/language';
// import {tsxLanguage} from '@codemirror/lang-javascript';

export function renderDisplayParts(dp: ts.SymbolDisplayPart[]) {
    const div = document.createElement('div');
    for (const part of dp) {
        const span = div.appendChild(document.createElement('span'));
        span.className = `quick-info-${part.kind}`;
        span.innerText = part.text;
    }
    return div;
}

export const EDITOR_READY_EVENT = "cm:ts:ready";


export class TypeScriptEditor extends HTMLElement {
    editor: EditorView | null = null;
    private worker: Worker | null = null;
    private stopCollab: (() => void) | null = null;
    private connectGeneration = 0;

    static get observedAttributes() {
        return ['value' , "url", "room" , "component"];
    }
    
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    
    }

    private collabOptions(initialText = '') {
        return cmCollab({
            url: this.getAttribute('url'),
            room: this.getAttribute('room'),
            component: this.getAttribute('component'),
            envUrl: readYjsUrl(),
            envRoom: readYjsRoom(),
            initialText,
        });
    }
    
    get url() {
        return collabTarget(
            this.getAttribute('url'),
            readYjsUrl(),
            this.getAttribute('room'),
            readYjsRoom(),
            this.getAttribute('component'),
        )?.url ?? null;
    }
    
    get room() {
        return collabRoom(this.getAttribute('room'), readYjsRoom());
    }
    
    get component() {
        return collabComponent(this.getAttribute('component'));
    }

    attributeChangedCallback(name: string, previous: string | null, next: string | null) {
        if (name !== 'value' || previous === next || !this.editor) return;
        const text = next ?? '';
        if (text === this.editor.state.doc.toString()) return;
        this.value = text;
    }

    async connectedCallback() {
        // Add styles
        const style = document.createElement('style');
        style.textContent = containerStyles + tooltipStyles +copilotStyle;
        this.shadowRoot?.appendChild(style);

        // Create editor container
        const editorContainer = document.createElement('div');
        editorContainer.id = 'editor';
        this.shadowRoot?.appendChild(editorContainer);
 
        

         const path = 'index.ts';
        // const innerWorker = new Worker(new URL('worker.ts?worker&inline', import.meta.url), {
        //     name: "ts-worker",
        //     type: 'module',
        // });
        const generation = ++this.connectGeneration;
        const innerWorker= new TSWorker({
            name:"na"
        })
        this.worker = innerWorker;
        // const innerWorker= new ComlinkWorker<typeof import("./worker")>(new URL('./worker.ts', import.meta.url), {
        //             type: 'module',
        //         })
        const worker = Comlink.wrap(innerWorker) as any;
        
        await worker.initialize();
        if (generation !== this.connectGeneration) {
            innerWorker.terminate();
            return;
        }

        const initialText = this.getAttribute('value') ?? '';
        const collab = this.collabOptions(initialText);
        this.stopCollab = collab?.destroy ?? null;
        
        // const  worker= new ComlinkWorker<typeof import("./worker")>(new URL('./worker.ts', import.meta.url), {
        //         type: 'module',
        //     })
        this.editor = new EditorView({
            doc: initialText,
            extensions: [
                basicSetup,
                editorTheme,
                javascript({
                    typescript: true,
                    jsx: true,
                }),
                tsFacetWorker.of({ worker, path }),
                // syntaxHighlighting(classHighlighter),
                tsSyncWorker(),
                tsLinterWorker(),
                autocompletion({
                    override: [
                        tsAutocompleteWorker({
                            renderAutocomplete: (raw) => {
                                return () => {
                                    const div = document.createElement('div');
                                    div.classList.add('cm-tooltip');

                                    if (raw.displayParts) {
                                        const signature = div.appendChild(document.createElement('div'));
                                        signature.className = 'quick-info-signature';
                                        signature.appendChild(renderDisplayParts(raw.displayParts));
                                    }

                                    if (raw.documentation) {
                                        const docs = div.appendChild(document.createElement('div'));
                                        docs.className = 'quick-info-documentation';
                                        docs.appendChild(renderDisplayParts(raw.documentation));
                                    }

                                    return { dom: div };
                                };
                            },
                        }),
                    ],
                }),
                tsHoverWorker(),
                tsGotoWorker(),
                ...(collab ? [collab.extension] : []),
                ...codeiumCopilot(),
            ],
            parent: editorContainer,
        });

        // Dispatch ready event
        this.dispatchEvent(new CustomEvent(EDITOR_READY_EVENT, {
            detail:this.editor,
            bubbles: true,
            composed: true
        }));
    }

    disconnectedCallback() {
        this.connectGeneration += 1;
        this.stopCollab?.();
        this.stopCollab = null;
        this.editor?.destroy();
        this.editor = null;
        this.worker?.terminate();
        this.worker = null;
    }

    get value() {
        return this.editor?.state.doc.toString() || '';
    }

    set value(newValue: string) {
        if (this.editor) {
            this.editor.dispatch({
                changes: {
                    from: 0,
                    to: this.editor.state.doc.length,
                    insert: newValue
                }
            });
        }
    }
}

customElements.define('ts-editor', TypeScriptEditor);