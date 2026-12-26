// Makes STAFF_PASSWORD_HASH and SESSION_SECRET. Needs Node 22.18 or newer.
//   node src/server/hash-password.mjs
import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hashPassword } from "./password.ts";

const MIN = 12;

async function readPassword() {
  if (process.stdin.isTTY) process.stderr.write(`Staff password (${MIN} characters or more, not shown): `);
  // The password is never echoed, and never taken as an argument, where it would stay in the shell history.
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const lines = createInterface({ input: process.stdin, output: silent, terminal: Boolean(process.stdin.isTTY) });
  const password = await new Promise((done) => {
    lines.once("line", done);
    lines.once("close", () => done(""));
  });
  lines.close();
  process.stderr.write("\n");
  return password;
}

const password = await readPassword();
if (password.length < MIN || password.length > 200) {
  console.error(`Use between ${MIN} and 200 characters.`);
  process.exit(1);
}
console.log(`STAFF_PASSWORD_HASH=${await hashPassword(password)}`);
console.log(`SESSION_SECRET=${randomBytes(32).toString("base64url")}`);
