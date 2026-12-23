import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../src/utils/password.js";

test("hashPassword creates an Argon2id hash and verifyPassword accepts it", async () => {
  const password = "A-strong-password-123";
  const hash = await hashPassword(password);

  assert.match(hash, /^\$argon2id\$/);
  assert.notEqual(hash, password);
  assert.equal(await verifyPassword(password, hash), true);
});

test("verifyPassword rejects a wrong password and malformed hashes", async () => {
  const hash = await hashPassword("A-strong-password-123");

  assert.equal(await verifyPassword("A-different-password-456", hash), false);
  assert.equal(
    await verifyPassword("A-strong-password-123", "not-an-argon2-hash"),
    false,
  );
});

test("separate hashes for the same password use independent salt values", async () => {
  const password = "A-strong-password-123";
  const firstHash = await hashPassword(password);
  const secondHash = await hashPassword(password);

  assert.notEqual(firstHash, secondHash);
});

test("hashPassword rejects non-string password values", async () => {
  await assert.rejects(() => hashPassword(undefined), TypeError);
});
