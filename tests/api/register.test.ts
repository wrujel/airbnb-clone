// @vitest-environment node
import bcrypt from "bcrypt";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/register/route";
import { makeUser } from "../helpers/factories";
import { answerWith, prismaMock } from "../helpers/prisma";

vi.mock("bcrypt", () => ({
  default: { hash: vi.fn(), compare: vi.fn() },
}));

vi.mock("@/app/libs/prismadb", async () => ({
  default: (await import("../helpers/prisma")).prismaMock,
}));

const mockedBcrypt = vi.mocked(bcrypt);

const post = (body: string) =>
  POST(new Request("http://localhost/api/register", { method: "POST", body }));

beforeEach(() => {
  prismaMock.user.findUnique.mockReset();
  prismaMock.user.create.mockReset();
  mockedBcrypt.hash.mockReset();
});

describe("POST /api/register", () => {
  it("normalizes the email, hashes the password and stores the user", async () => {
    const user = makeUser();
    prismaMock.user.findUnique.mockResolvedValue(null);
    mockedBcrypt.hash.mockImplementation((() =>
      Promise.resolve("hashed-pw")) as unknown as typeof bcrypt.hash);
    prismaMock.user.create.mockImplementation(answerWith(user));

    const response = await post(
      JSON.stringify({
        email: "  Ada@Example.COM ",
        password: "secret",
        name: "Ada Lovelace",
      }),
    );

    // The lookup and the write both use the normalized address.
    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
      where: { email: "ada@example.com" },
      select: { id: true },
    });
    expect(mockedBcrypt.hash).toHaveBeenCalledWith("secret", 12);
    expect(prismaMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          email: "ada@example.com",
          hashedPassword: "hashed-pw",
          name: "Ada Lovelace",
        },
      }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ id: user.id });
  });

  it("answers 400 when the body is not valid JSON", async () => {
    const response = await post("not json");

    expect(response.status).toBe(400);
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("answers 400 when the password is missing", async () => {
    const response = await post(JSON.stringify({ email: "ada@example.com" }));

    expect(response.status).toBe(400);
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });

  it("answers 400 when the email is malformed", async () => {
    const response = await post(
      JSON.stringify({ email: "not-an-email", password: "secret" }),
    );

    expect(response.status).toBe(400);
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });

  it("answers 422 when the email is already registered", async () => {
    prismaMock.user.findUnique.mockResolvedValue(makeUser());

    const response = await post(
      JSON.stringify({ email: "ada@example.com", password: "secret" }),
    );

    expect(response.status).toBe(422);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });
});
