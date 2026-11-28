// The roles.json document of the acceptance of the agent roles must match the format that the hosts of core read
// (core docs/spec/agent-roles.md#role-definitions): format 3, and each definition holds text, ko and the files list.
import assert from "node:assert/strict";
import test from "node:test";

import { rolesDocument } from "../acceptance/roles-file.mjs";

test("the acceptance writes roles.json in format 3, whose definitions hold text, ko and an empty files list", { timeout: 1000 }, () => {
  const document = rolesDocument("acceptance-role", "Text.", "번역.");
  assert.equal(document.format, 3);
  assert.deepEqual(Object.keys(document), ["format", "roles"]);
  assert.deepEqual(document.roles["acceptance-role"], { text: "Text.", ko: "번역.", files: [] });
});
