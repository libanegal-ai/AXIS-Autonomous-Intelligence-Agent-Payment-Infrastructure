export type MembershipRole = "OWNER" | "ADMIN" | "OPERATOR" | "VIEWER";

const ROLE_RANK: Record<MembershipRole, number> = {
  OWNER: 4,
  ADMIN: 3,
  OPERATOR: 2,
  VIEWER: 1,
};

export function hasMinimumRole(actual: MembershipRole, minimum: MembershipRole): boolean {
  return ROLE_RANK[actual] >= ROLE_RANK[minimum];
}
