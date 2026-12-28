import { test } from "node:test";
import assert from "node:assert/strict";
import { ordinaryNoFitKey, p2pNoFitKey } from "@/lib/ai-no-fit";

const buckets = [
  { name: "Groceries", aiInstructions: null },
  { name: "Fuel", aiInstructions: "gas stations" },
];
const charge = { merchant: "Hardware Store", amountCents: 4200 };

test("the same question keeps the same key, whatever order the buckets load in", () => {
  assert.equal(ordinaryNoFitKey(charge, buckets), ordinaryNoFitKey({ ...charge }, [...buckets].reverse()));
});

test("an empty bucket hint is the same as none", () => {
  assert.equal(
    ordinaryNoFitKey(charge, [{ name: "Fuel", aiInstructions: "" }]),
    ordinaryNoFitKey(charge, [{ name: "Fuel", aiInstructions: null }]),
  );
});

test("a new, renamed or re-hinted bucket asks again", () => {
  const key = ordinaryNoFitKey(charge, buckets);
  assert.notEqual(key, ordinaryNoFitKey(charge, [...buckets, { name: "Home" }]));
  assert.notEqual(key, ordinaryNoFitKey(charge, [{ name: "Home" }, buckets[1]]));
  assert.notEqual(key, ordinaryNoFitKey(charge, [{ name: "Groceries", aiInstructions: "and hardware" }, buckets[1]]));
});

test("a different merchant (a matched receipt named it) or amount asks again", () => {
  const key = ordinaryNoFitKey(charge, buckets);
  assert.notEqual(key, ordinaryNoFitKey({ ...charge, merchant: "Blue Bottle Coffee" }, buckets));
  assert.notEqual(key, ordinaryNoFitKey({ ...charge, amountCents: 4300 }, buckets));
});

const payment = {
  party: null,
  receiptNote: null,
  amountCents: 2500,
  occurredOn: new Date("2026-12-01T00:00:00Z"),
  label: null,
  notes: null,
};
const categories = [{ name: "Dance" }, { name: "Gifts" }];
const past = { ...payment, amountCents: 3000, bucketName: "Groceries", categoryName: null };

test("P2P: unchanged question keeps its key; new details, options or precedent ask again", () => {
  const key = p2pNoFitKey(payment, buckets, categories, [past]);
  assert.equal(key, p2pNoFitKey({ ...payment }, [...buckets].reverse(), [...categories].reverse(), [past]));
  assert.notEqual(key, p2pNoFitKey({ ...payment, label: "dance class" }, buckets, categories, [past]));
  assert.notEqual(key, p2pNoFitKey({ ...payment, receiptNote: "thanks!" }, buckets, categories, [past]));
  assert.notEqual(key, p2pNoFitKey(payment, buckets, [...categories, { name: "Pets" }], [past]));
  assert.notEqual(key, p2pNoFitKey(payment, buckets, categories, [past, { ...past, amountCents: 2500 }]));
});
