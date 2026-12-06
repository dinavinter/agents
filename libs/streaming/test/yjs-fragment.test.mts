import assert from "node:assert/strict";
import test from "node:test";
import * as Y from "yjs";
import { iterateYFragment, toFragment } from "../src/yjs/fragment.js";

test("toFragment writes the element name, attributes, and children", () => {
    const doc = new Y.Doc();
    const element = toFragment({
        type: "main",
        props: { class: "wrap" },
        children: [
            { type: "header", props: { title: "The Wiser" }, children: [] },
        ],
    } as never);
    doc.getXmlFragment("root").insert(0, [element]);
    assert.equal(element.nodeName, "main");
    assert.equal(element.getAttribute("class"), "wrap");
    const child = element.get(0);
    assert.ok(child instanceof Y.XmlElement);
    assert.equal(child.nodeName, "header");
    assert.equal(child.getAttribute("title"), "The Wiser");
});

test("iterateYFragment walks deep events without treating keys as a non-iterable", async () => {
    const doc = new Y.Doc();
    const fragment = doc.getXmlFragment("root");
    const result = await iterateYFragment(fragment).next();
    assert.equal(result.done, true);

    const item = new Y.XmlElement("item");
    doc.transact(() => {
        fragment.insert(0, [item]);
        item.setAttribute("id", "1");
    });
    assert.equal(item.getAttribute("id"), "1");
    assert.equal(fragment.length, 1);
});
