import { Prisma } from "@prisma/client";

import prisma from "@/app/libs/prismadb";

export interface IListingParams {
  userId?: string;
  guestCount?: number;
  roomCount?: number;
  bathroomCount?: number;
  startDate?: string;
  endDate?: string;
  locationValue?: string;
  category?: string;
}

export default async function getListings(params: IListingParams) {
  const {
    userId,
    guestCount,
    roomCount,
    bathroomCount,
    startDate,
    endDate,
    locationValue,
    category,
  } = params;

  const query: Prisma.ListingWhereInput = {};

  if (userId) {
    query.userId = userId;
  }

  if (category) {
    query.category = category;
  }

  if (locationValue) {
    query.locationValue = locationValue;
  }

  if (guestCount) {
    query.guestCount = { gte: +guestCount };
  }

  if (roomCount) {
    query.roomCount = { gte: +roomCount };
  }

  if (bathroomCount) {
    query.bathroomCount = { gte: +bathroomCount };
  }

  if (startDate && endDate) {
    query.NOT = {
      reservations: {
        some: {
          OR: [
            {
              endDate: { gte: startDate },
              startDate: { lte: startDate },
            },
            {
              startDate: { lte: endDate },
              endDate: { gte: endDate },
            },
          ],
        },
      },
    };
  }

  const listings = await prisma.listing.findMany({
    where: query,
    // Listings imported together share a timestamp, and MongoDB orders such ties
    // differently per query, so the id keeps cards from trading places when a
    // filter changes.
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  return listings;
}
