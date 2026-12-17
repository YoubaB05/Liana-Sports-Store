import assert from "node:assert/strict";
import { test } from "node:test";
import type { Request, Response } from "express";
import { requireAdminAuth } from "./admin-auth";

test("unauthorized admin requests are rejected before reaching the route", () => {
  const previousToken = process.env.ADMIN_TOKEN;
  process.env.ADMIN_TOKEN = "test-only-admin-token";

  let statusCode: number | undefined;
  let responseBody: unknown;
  let nextCalled = false;
  const response = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(body: unknown) {
      responseBody = body;
      return this;
    },
  } as unknown as Response;

  try {
    requireAdminAuth(
      { header: () => null } as unknown as Request,
      response,
      () => {
        nextCalled = true;
      },
    );
    assert.equal(statusCode, 401);
    assert.deepEqual(responseBody, { error: "Admin authentication required" });
    assert.equal(nextCalled, false);
  } finally {
    if (previousToken === undefined) delete process.env.ADMIN_TOKEN;
    else process.env.ADMIN_TOKEN = previousToken;
  }
});
