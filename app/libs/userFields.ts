import type { Prisma } from "@prisma/client";

// Whatever a page hands to a client component can be read in the browser, shown
// or not, so users are only ever loaded with the fields the interface needs.

/** What someone's own browser gets to know about them. */
export const currentUserFields = {
  id: true,
  name: true,
  email: true,
  image: true,
  favoriteIds: true,
} satisfies Prisma.UserSelect;

export type CurrentUser = Prisma.UserGetPayload<{
  select: typeof currentUserFields;
}>;

/** What every visitor gets to know about a host. */
export const hostFields = {
  name: true,
  image: true,
} satisfies Prisma.UserSelect;

export type Host = Prisma.UserGetPayload<{ select: typeof hostFields }>;
