import assert from "node:assert/strict";
import test from "node:test";
import { hasMinimumRole, MembershipRole } from "./role-policy";

test("organization role hierarchy grants only equal or higher roles", () => {
  const roles: MembershipRole[] = ["OWNER", "ADMIN", "OPERATOR", "VIEWER"];
  for (let minimumIndex = 0; minimumIndex < roles.length; minimumIndex += 1) {
    for (let actualIndex = 0; actualIndex < roles.length; actualIndex += 1) {
      assert.equal(
        hasMinimumRole(roles[actualIndex]!, roles[minimumIndex]!),
        actualIndex <= minimumIndex,
        actualIndex + " against minimum " + roles[minimumIndex],
      );
    }
  }
});
