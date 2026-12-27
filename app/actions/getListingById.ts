import prisma from "@/app/libs/prismadb";
import { hostFields } from "@/app/libs/userFields";

interface IGetListingById {
  listingId?: string;
}

export default async function getListingById(params: IGetListingById) {
  const { listingId } = params;

  const listing = await prisma.listing.findUnique({
    where: {
      id: listingId,
    },
    include: {
      user: { select: hostFields },
    },
  });

  if (!listing) {
    return null;
  }

  return {
    ...listing,
    user: {
      ...listing.user,
    },
  };
}
