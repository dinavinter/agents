import assert from "node:assert/strict";
import test from "node:test";
import { createMachine } from "xstate";
import * as Y from "yjs";
import { hydrate } from "../src/xstate/yjs.hydrate.js";

const machine = createMachine({
    id: "toggle",
    initial: "a",
    states: {
        a: { on: { GO: "b" } },
        b: {},
    },
});

test("hydrate restore is empty until a snapshot value is stored", () => {
    const doc = new Y.Doc();
    assert.equal(hydrate(doc).restore(), undefined);
    doc.getMap("@snapshot").set("value", "idle");
    doc.getMap("@snapshot").set("status", "active");
    const restored = hydrate(doc).restore() as { value?: string; status?: string };
    assert.equal(restored.value, "idle");
    assert.equal(restored.status, "active");
});

test("hydrate inspect stores snapshot values and skips snapshots that have none", () => {
    const doc = new Y.Doc();
    const inspect = hydrate(doc).inspect.next;
    assert.equal(typeof inspect, "function");
    inspect!({
        type: "@xstate.snapshot",
        snapshot: { status: "active" },
        actorRef: { sessionId: "missing" },
    } as never);
    assert.equal(doc.getMap("@sessions").has("missing"), false);

    inspect!({
        type: "@xstate.snapshot",
        snapshot: { status: "active", value: "ready" },
        actorRef: { sessionId: "s1" },
    } as never);
    assert.equal(doc.getMap("@sessions").get("s1"), "ready");
});

test("hydrate restoreFromEvents replays stored events onto the machine", () => {
    const doc = new Y.Doc();
    doc.getArray("@events").push([{ type: "GO" }]);
    const restored = hydrate(doc).restoreFromEvents(machine);
    assert.equal(restored.value, "b");
});
