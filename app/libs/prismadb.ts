import { PrismaClient } from "@prisma/client";

// Queries leave the password hash out unless they ask for it by name, which only
// logging in does.
const createClient = () =>
  new PrismaClient({ omit: { user: { hashedPassword: true } } });

declare global {
  var prisma: ReturnType<typeof createClient> | undefined;
}

const client = globalThis.prisma || createClient();
if (process.env.NODE_ENV !== "production") globalThis.prisma = client;

export default client;
