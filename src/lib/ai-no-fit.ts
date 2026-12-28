import { createHash } from "node:crypto";

// Fingerprints of the question asked about one transaction, stored on
// Transaction.aiNoFitKey when the AI answered that nothing fits. The sync
// skips a transaction while its fingerprint is unchanged — without this, a
// "no fit" answer left no trace and the same transactions were sent again on
// every sync, forever. Anything that could change the answer is part of the
// fingerprint, so adding a bucket or writing a hint asks once more.

function fingerprint(parts: unknown): string {
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 32);
}

// Queries don't guarantee an order, and order doesn't change the question.
const sorted = (lines: string[]) => [...lines].sort();

export function ordinaryNoFitKey(
  t: { merchant: string; amountCents: number },
  buckets: { name: string; aiInstructions?: string | null }[],
): string {
  return fingerprint([
    "ordinary",
    t.merchant,
    t.amountCents,
    sorted(buckets.map((b) => JSON.stringify([b.name, b.aiInstructions || null]))),
  ]);
}

export type P2PNoFitDetails = {
  party?: string | null;
  receiptNote?: string | null;
  amountCents: number;
  occurredOn: Date;
  label: string | null;
  notes: string | null;
};

// `history` is the household's confirmed P2P payments, which the prompt uses
// as precedent — confirming another one is a reason to ask again.
export function p2pNoFitKey(
  t: P2PNoFitDetails,
  buckets: { name: string }[],
  categories: { name: string }[],
  history: (P2PNoFitDetails & { bucketName: string | null; categoryName: string | null })[],
): string {
  const describe = (p: P2PNoFitDetails) => [
    p.party ?? null,
    p.receiptNote ?? null,
    p.amountCents,
    p.occurredOn.toISOString().slice(0, 10),
    p.label,
    p.notes,
  ];
  return fingerprint([
    "p2p",
    describe(t),
    sorted(buckets.map((b) => b.name)),
    sorted(categories.map((c) => c.name)),
    sorted(history.map((h) => JSON.stringify([describe(h), h.bucketName, h.categoryName]))),
  ]);
}
