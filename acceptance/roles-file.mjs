// The roles.json document that the acceptance of the agent roles writes (core docs/spec/agent-roles.md#role-definitions). The acceptance
// of the roles is the only writer of this file in the terminal plugin; the hosts of core refuse any other format number.

/** The document of the configuration directory with one role, its text, its Korean translation and no file the agent reads. */
export function rolesDocument(role, text, ko) {
  return { format: 3, roles: { [role]: { text, ko, files: [] } } };
}
