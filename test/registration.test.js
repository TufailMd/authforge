import test, { before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import app from "../src/app.js";
import userModel from "../src/models/user.model.js";
import { verifyPassword } from "../src/utils/password.js";
import {
  normalizeEmail,
  normalizeUsername,
  validateRegistrationInput,
} from "../src/utils/registration.js";

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer?.stop();
});

afterEach(async () => {
  await userModel.deleteMany({});
});

test("normalizes and validates registration input", () => {
  assert.equal(normalizeEmail("  USER@Example.COM "), "user@example.com");
  assert.equal(normalizeUsername("  Alice_1  "), "alice_1");

  const normalized = validateRegistrationInput({
    username: "  Alice_1  ",
    email: "  USER@Example.COM ",
    password: "A-strong-password-123",
  });

  assert.deepEqual(normalized, {
    username: "alice_1",
    email: "user@example.com",
    password: "A-strong-password-123",
  });
});

test("rejects missing and non-object registration bodies", async () => {
  const missingBody = await request(app)
    .post("/api/auth/register")
    .send({})
    .expect(400);
  assert.ok(missingBody.body.details.username);
  assert.ok(missingBody.body.details.email);
  assert.ok(missingBody.body.details.password);

  await request(app).post("/api/auth/register").send([]).expect(400);
});

test("rejects malformed JSON with a controlled 400 response", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .set("Content-Type", "application/json")
    .send("{")
    .expect(400);

  assert.equal(typeof response.body.message, "string");
  assert.ok(response.body.message.length > 0);
  assert.equal("password" in response.body, false);
});

test("rejects invalid registration input with field details", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      username: "a",
      email: "not-an-email",
      password: "short",
    })
    .expect(400);

  assert.equal(response.body.message, "Invalid registration input");
  assert.ok(response.body.details.username);
  assert.ok(response.body.details.email);
  assert.ok(response.body.details.password);
  assert.equal("password" in response.body, false);
});

test("registers a normalized user with an Argon2id hash and safe response", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      username: "  Alice_1  ",
      email: "  USER@Example.COM ",
      password: "A-strong-password-123",
    })
    .expect(201);

  assert.equal(response.body.user.username, "alice_1");
  assert.equal(response.body.user.email, "user@example.com");
  assert.equal("password" in response.body.user, false);
  assert.equal("password" in response.body, false);
  assert.equal(
    JSON.stringify(response.body).includes("A-strong-password-123"),
    false,
  );

  const storedUser = await userModel
    .findOne({ email: "user@example.com" })
    .select("+password");
  assert.ok(storedUser);
  assert.match(storedUser.password, /^\$argon2id\$/);
  assert.equal(
    await verifyPassword("A-strong-password-123", storedUser.password),
    true,
  );
  assert.notEqual(storedUser.password, "A-strong-password-123");
  assert.equal("password" in storedUser.toJSON(), false);
  assert.equal("password" in storedUser.toObject(), false);
});

test("returns 409 for duplicate normalized email and duplicate username", async () => {
  await request(app)
    .post("/api/auth/register")
    .send({
      username: "Alice_1",
      email: "alice@example.com",
      password: "A-strong-password-123",
    })
    .expect(201);

  const duplicateEmail = await request(app)
    .post("/api/auth/register")
    .send({
      username: "Bob_2",
      email: "  ALICE@EXAMPLE.COM ",
      password: "Another-strong-password-456",
    })
    .expect(409);

  assert.equal(duplicateEmail.body.message, "Username or email already exists");
  assert.equal("password" in duplicateEmail.body, false);

  const duplicateUsername = await request(app)
    .post("/api/auth/register")
    .send({
      username: "  ALICE_1 ",
      email: "bob@example.com",
      password: "Another-strong-password-456",
    })
    .expect(409);

  assert.equal(
    duplicateUsername.body.message,
    "Username or email already exists",
  );
});

test("handles concurrent duplicate registration safely", async () => {
  const registration = {
    username: "Race_User",
    email: "race@example.com",
    password: "A-strong-password-123",
  };

  const responses = await Promise.all([
    request(app).post("/api/auth/register").send(registration),
    request(app).post("/api/auth/register").send(registration),
  ]);

  assert.deepEqual(
    responses.map((response) => response.status).sort(),
    [201, 409],
  );
  assert.equal(
    await userModel.countDocuments({ email: "race@example.com" }),
    1,
  );
});
