import * as Y from 'yjs';
import { HocuspocusProvider } from '@hocuspocus/provider';
import { yCollab } from 'y-codemirror.next';
import * as awarenessProtocol from 'y-protocols/awareness';
import type { Extension } from '@codemirror/state';

export const YJS_URL_PLACEHOLDER = '%YJS_URL%';
export const YJS_ROOM_PLACEHOLDER = '%YJS_ROOM%';

/** Used only after the page opted in and neither source carried a concrete URL. */
export const DEFAULT_COLLAB_URL = 'ws://localhost:1234';
export const DEFAULT_COLLAB_ROOM = 'default';
export const DEFAULT_COLLAB_COMPONENT = 'codemirror';

export type CollabTarget = {
    url: string;
    room: string;
    component: string;
};

function concrete(value: string | null | undefined, placeholder: string): string | null {
    const trimmed = (value ?? '').trim();
    if (trimmed === '' || trimmed === placeholder) return null;
    return trimmed;
}

export function collabRoom(roomAttr: string | null, envRoom: string | undefined): string {
    return concrete(roomAttr, YJS_ROOM_PLACEHOLDER)
        ?? concrete(envRoom, YJS_ROOM_PLACEHOLDER)
        ?? DEFAULT_COLLAB_ROOM;
}

export function collabComponent(componentAttr: string | null): string {
    const name = (componentAttr ?? '').trim();
    return name || DEFAULT_COLLAB_COMPONENT;
}

/**
 * Collaboration is on only when the url attribute is a real URL, or YJS_URL is
 * set to a real URL. Empty values and unsubstituted %YJS_URL% do not connect,
 * and they do not fall back to ws://localhost:1234.
 */
export function collabTarget(
    urlAttr: string | null,
    envUrl: string | undefined,
    roomAttr: string | null,
    envRoom: string | undefined,
    componentAttr: string | null,
): CollabTarget | null {
    const attrUrl = concrete(urlAttr, YJS_URL_PLACEHOLDER);
    const fromEnv = concrete(envUrl, YJS_URL_PLACEHOLDER);
    if (!attrUrl && !fromEnv) return null;

    const url = attrUrl ?? fromEnv ?? DEFAULT_COLLAB_URL;
    const room = collabRoom(roomAttr, envRoom);
    const component = collabComponent(componentAttr);

    return { url, room, component };
}

export function readYjsUrl(): string | undefined {
    const value = import.meta.env.YJS_URL;
    return typeof value === 'string' ? value : undefined;
}

export function readYjsRoom(): string | undefined {
    const value = import.meta.env.YJS_ROOM;
    return typeof value === 'string' ? value : undefined;
}

export function cmCollab({
    url,
    room,
    component,
    envUrl,
    envRoom,
    initialText,
}: {
    url: string | null;
    room: string | null;
    component: string | null;
    envUrl: string | undefined;
    envRoom: string | undefined;
    initialText: string;
}): { extension: Extension; destroy: () => void } | null {
    const target = collabTarget(url, envUrl, room, envRoom, component);
    if (!target) return null;

    const doc = new Y.Doc({ guid: target.room });
    const text = doc.getText(target.component);
    if (initialText && text.length === 0) {
        text.insert(0, initialText);
    }
    const awareness = new awarenessProtocol.Awareness(doc);
    const provider = new HocuspocusProvider({
        url: target.url,
        name: target.room,
        document: doc,
        awareness,
        connect: true,
    });
    const undoManager = new Y.UndoManager(text);

    return {
        extension: yCollab(text, provider.awareness, { undoManager }),
        destroy: () => {
            provider.destroy();
        },
    };
}
