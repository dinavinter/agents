import assert from "node:assert/strict";
import test from "node:test";
import * as Y from "yjs";
import { yMapIterate } from "../src/yjs/map.js";

test("yMapIterate yields the current value as newValue", async () => {
    const map = new Y.Doc().getMap<string>("items");
    map.set("a", "one");
    const iter = yMapIterate<string>(map);
    const first = await iter.next();
    assert.equal(first.done, false);
    assert.equal(first.value[0], "a");
    assert.equal(first.value[1].action, "add");
    assert.equal(first.value[1].oldValue, undefined);
    assert.equal(first.value[1].newValue, "one");
    await iter.return(undefined);
});

test("yMapIterate reports updates with oldValue and newValue", async () => {
    const map = new Y.Doc().getMap<string>("items");
    map.set("a", "one");
    const iter = yMapIterate<string>(map);
    await iter.next();
    const pending = iter.next();
    map.set("a", "two");
    const update = await pending;
    assert.equal(update.done, false);
    assert.equal(update.value[0], "a");
    assert.equal(update.value[1].action, "update");
    assert.equal(update.value[1].oldValue, "one");
    assert.equal(update.value[1].newValue, "two");
    await iter.return(undefined);
});

test("yMapIterate uses the removed value as newValue on delete", async () => {
    const map = new Y.Doc().getMap<string>("items");
    map.set("a", "one");
    const iter = yMapIterate<string>(map);
    await iter.next();
    const pending = iter.next();
    map.delete("a");
    const removed = await pending;
    assert.equal(removed.done, false);
    assert.equal(removed.value[0], "a");
    assert.equal(removed.value[1].action, "delete");
    assert.equal(removed.value[1].oldValue, "one");
    assert.equal(removed.value[1].newValue, "one");
    await iter.return(undefined);
});
