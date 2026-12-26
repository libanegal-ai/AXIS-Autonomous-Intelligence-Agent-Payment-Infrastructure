import assert from "node:assert/strict";
import test from "node:test";
import { calculateAuditHash, canonicalizeAuditPayload } from "./audit.service";

test("audit payload canonicalization is independent of object key order", () => {
  assert.equal(
    canonicalizeAuditPayload({ z: 1, a: { y: 2, x: 3 } }),
    canonicalizeAuditPayload({ a: { x: 3, y: 2 }, z: 1 }),
  );
});

test("audit hash changes when the canonical event payload changes", () => {
  const original = calculateAuditHash("GENESIS\n" + canonicalizeAuditPayload({ action: "AUTH_LOGIN" }));
  const changed = calculateAuditHash("GENESIS\n" + canonicalizeAuditPayload({ action: "AUTH_LOGOUT" }));
  assert.notEqual(original, changed);
});
