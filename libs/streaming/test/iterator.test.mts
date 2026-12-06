import assert from "node:assert/strict";
import test from "node:test";
import { filterAsync, mapAsync } from "../src/iterator/monads.js";

async function* numbers(): AsyncGenerator<number> {
    yield 1;
    yield 2;
    yield 3;
}

test("mapAsync maps each value from the library iterator", async () => {
    const doubled: number[] = [];
    for await (const value of mapAsync(numbers(), (n) => n * 2)) {
        doubled.push(value);
    }
    assert.deepEqual(doubled, [2, 4, 6]);
});

test("filterAsync keeps values the predicate accepts", async () => {
    const kept: number[] = [];
    for await (const value of filterAsync(numbers(), (n): n is number => n > 1)) {
        kept.push(value);
    }
    assert.deepEqual(kept, [2, 3]);
});
