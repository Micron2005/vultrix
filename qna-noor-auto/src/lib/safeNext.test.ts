import assert from "node:assert/strict";
import test from "node:test";
import { safeNext } from "./safeNext";

test("safeNext keeps in-app paths with query and hash", () => {
  assert.equal(safeNext("/repair-orders/abc"), "/repair-orders/abc");
  assert.equal(safeNext("/search?q=civic#top"), "/search?q=civic#top");
});

test("safeNext falls back to / for empty or missing values", () => {
  assert.equal(safeNext(undefined), "/");
  assert.equal(safeNext(null), "/");
  assert.equal(safeNext(""), "/");
});

test("safeNext rejects absolute and protocol-relative URLs", () => {
  for (const bad of [
    "https://evil.com",
    "http://evil.com/login",
    "javascript:alert(1)",
    "//evil.com",
    "//evil.com/path",
    "/\\evil.com",
    "/\\/evil.com",
    "\\\\evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "evil.com",
  ]) {
    assert.equal(safeNext(bad), "/", `expected ${JSON.stringify(bad)} to be rejected`);
  }
});

test("safeNext never sends users back to the login page", () => {
  assert.equal(safeNext("/login"), "/");
  assert.equal(safeNext("/login?next=/x"), "/");
  assert.equal(safeNext("/login/"), "/");
  // A different route that merely starts with "login" is fine.
  assert.equal(safeNext("/login-help"), "/login-help");
});
