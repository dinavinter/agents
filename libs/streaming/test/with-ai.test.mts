import assert from "node:assert/strict";
import test from "node:test";
import { createMachine } from "xstate";
import { withAi } from "../src/ai/with_ai.js";

test("withAi returns the machine with actor logic and does not start it", () => {
    const machine = createMachine({
        id: "chat",
        initial: "idle",
        states: { idle: {} },
    });
    const next = withAi(machine);
    assert.equal(next.id, "chat");
    assert.ok(next.states.idle);

    const actors = next.implementations.actors as Record<string, { getInitialSnapshot?: unknown }>;
    for (const name of ["stream", "batch", "aiElementStream", "aiStream", "aiCallback", "aiPipe"]) {
        assert.equal(typeof actors[name]?.getInitialSnapshot, "function", name);
    }
});
