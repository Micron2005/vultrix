import assert from "node:assert/strict";
import test from "node:test";
import { getSessionSecret, isPublicPath, makeToken, tokenNonce } from "./auth";

test("tokenNonce returns the nonce from a valid token", () => {
  const token = makeToken("user-1");

  assert.equal(tokenNonce(token), token.split(".")[2]);
});

test("tokenNonce rejects a tampered signature", () => {
  const token = makeToken("user-1");
  const tampered = `${token.slice(0, -1)}${token.endsWith("0") ? "1" : "0"}`;

  assert.equal(tokenNonce(tampered), null);
});

test("tokenNonce rejects a token with the wrong number of parts", () => {
  const token = makeToken("user-1").split(".").slice(0, 3).join(".");

  assert.equal(tokenNonce(token), null);
});

test("brand assets are public", () => {
  assert.equal(isPublicPath("/brand/vultrix-mark-email.png"), true);
});

test("marketing demo videos are public", () => {
  assert.equal(isPublicPath("/videos/a1-shop-ro-to-paid-phone.mp4"), true);
});

function withEnv(env: Record<string, string | undefined>, fn: () => void) {
  const saved: Record<string, string | undefined> = {};
  for (const key of Object.keys(env)) {
    saved[key] = process.env[key];
    if (env[key] === undefined) delete process.env[key];
    else process.env[key] = env[key];
  }
  try {
    fn();
  } finally {
    for (const key of Object.keys(saved)) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}

test("getSessionSecret prefers SESSION_SECRET, then APP_PASSWORD", () => {
  withEnv({ SESSION_SECRET: "s1", APP_PASSWORD: "p1" }, () => {
    assert.equal(getSessionSecret(), "s1");
  });
  withEnv({ SESSION_SECRET: undefined, APP_PASSWORD: "p1" }, () => {
    assert.equal(getSessionSecret(), "p1");
  });
});

test("getSessionSecret refuses the dev fallback in production", () => {
  withEnv(
    { SESSION_SECRET: undefined, APP_PASSWORD: undefined, NODE_ENV: "production" },
    () => {
      assert.throws(() => getSessionSecret(), /SESSION_SECRET is not set/);
    },
  );
});

test("getSessionSecret allows the dev fallback outside production", () => {
  withEnv(
    { SESSION_SECRET: undefined, APP_PASSWORD: undefined, NODE_ENV: "development" },
    () => {
      assert.equal(typeof getSessionSecret(), "string");
    },
  );
});
