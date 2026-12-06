import {
    createActor,
    type AnyActorLogic,
    type EventObject,
} from "xstate";
import * as Y from "yjs";
import hydrate from "./yjs.hydrate.js";

function logicId(logic: AnyActorLogic): string {
    const id = (logic as { id?: unknown }).id;
    return typeof id === "string" && id.length > 0 ? id : "actor";
}

const map = new Map<string, ReturnType<typeof createActorFromYjs>>();

export function yjsActor(logic: AnyActorLogic, doc?: Y.Doc | string, input?: any) {
    const id = logicId(logic);
    const ydoc: Y.Doc =
        typeof doc === "string" || !doc
            ? new Y.Doc({
                guid: doc || `@actor.${id}`,
                meta: { collection: `@actor.${id}` },
            })
            : doc;

    async function start() {
        if (!map.has(ydoc.guid)) {
            if (ydoc.shouldLoad) {
                // user.whenLoaded with timeout of 1s
                await Promise.race([ydoc.whenLoaded, new Promise((resolve) => setTimeout(resolve, 1000))]);
            }
            map.set(ydoc.guid, createActorFromYjs(logic, ydoc, input));
        }

        return map.get(ydoc.guid)!;
    }

    async function send(event: EventObject) {
        const actor = await start();
        actor.send(event);
    }

    return {
        send,
        start,
        doc: ydoc,
    };
}

function createActorFromYjs(logic: AnyActorLogic, doc: Y.Doc, input?: any) {
    const { persist, restoreFromEvents, restore, inspect } = hydrate(doc);
    const resroredState = restore();
    console.info("restored state", resroredState);
    const runtime = createActor(logic, {
        id: doc.guid,
        input: input,
        snapshot: resroredState,
        inspect,
    });
    runtime.start();
    persist(runtime);
    return runtime;
}

export default yjsActor;