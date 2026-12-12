// packages/shared/src/roles.js

/** Workspace roles, from most to least access. */
export const WORKSPACE_ROLES = Object.freeze(['owner', 'admin', 'member', 'guest']);

/** True if `role` has at least the access of `required`. */
export function hasRole(role, required) {
  const have = WORKSPACE_ROLES.indexOf(role);
  const need = WORKSPACE_ROLES.indexOf(required);
  return have !== -1 && need !== -1 && have <= need;
}
