import { describe, it, expect, beforeEach, vi } from "vitest";
import bcrypt from "bcryptjs";

const { requestHeaders } = vi.hoisted(() => ({ requestHeaders: { current: new Headers() } }));

vi.mock("next-auth", () => ({
  AuthError: class AuthError extends Error {},
  default: () => ({ auth: vi.fn(), handlers: {}, signIn: vi.fn(), signOut: vi.fn() }),
}));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => requestHeaders.current) }));

// The real limiter and the real `authorizeCredentials`: what is under test is that the two agree.
const { authorizeCredentials } = await import("@/lib/auth");
const { loginAction } = await import("./actions");

const EMAIL = "beth@example.com";
const from = (address: string) => new Headers({ "x-forwarded-for": address });

function form(): FormData {
  const data = new FormData();
  data.set("email", EMAIL);
  data.set("password", "wrong");
  return data;
}

describe("the login form's wait message and the limiter behind it", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_USER_EMAIL", EMAIL);
    vi.stubEnv("AUTH_USER_PASSWORD_HASH", bcrypt.hashSync("correct-horse-battery", 4));
  });

  it("tells the refused sender to wait, and only that sender", async () => {
    const refused = from("203.0.113.7");
    for (let i = 0; i < 5; i++) {
      await authorizeCredentials({ email: EMAIL, password: "wrong" }, { headers: refused });
    }

    requestHeaders.current = refused;
    expect((await loginAction(undefined, form())).error).toMatch(/^Too many attempts/);

    requestHeaders.current = from("198.51.100.20");
    expect(await loginAction(undefined, form())).toEqual({});
  });
});
