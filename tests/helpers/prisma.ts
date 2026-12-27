import { vi } from "vitest";

/**
 * Stand-in for the Prisma singleton exported by `app/libs/prismadb`.
 * Test files wire it up with:
 *
 *   vi.mock("@/app/libs/prismadb", async () => ({
 *     default: (await import("../helpers/prisma")).prismaMock,
 *   }));
 */
export const prismaMock = {
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  listing: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    deleteMany: vi.fn(),
  },
  reservation: {
    findMany: vi.fn(),
    deleteMany: vi.fn(),
  },
};

type Fields = Record<string, unknown>;
type Query = { select?: Fields; include?: Fields };

const shape = (record: Fields, { select, include }: Query): Fields => {
  const relation = ([key, query]: [string, unknown]) => [
    key,
    query === true ? record[key] : shape(record[key] as Fields, query as Query),
  ];

  return select
    ? Object.fromEntries(Object.entries(select).map(relation))
    : { ...record, ...Object.fromEntries(Object.entries(include ?? {}).map(relation)) };
};

/**
 * Answers a query the way Prisma would: with everything in the record, unless
 * the query says which fields it wants. Use it to check what a query lets out.
 */
export const answerWith =
  (record: object) =>
  async (query: unknown = {}) =>
    shape(record as Fields, query as Query);
