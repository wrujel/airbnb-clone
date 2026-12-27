"use client";

import { useParams } from "next/navigation";

import Container from "@/app/components/Container";
import ListingPhoto from "@/app/components/listings/ListingPhoto";

/**
 * Mirrors the layout of the details page, so that the photo is already in its
 * final place when the rest of the listing arrives around it.
 */
const ListingLoading = () => {
  const params = useParams<{ listingId: string }>();

  return (
    <Container>
      <div className="max-w-screen-lg mx-auto" aria-busy="true">
        <div className="flex flex-col gap-6">
          <div>
            <div className="shimmer h-8 w-64 max-w-full rounded-md" />
            <div className="shimmer h-6 w-40 mt-2 rounded-md" />
          </div>
          <ListingPhoto listingId={params?.listingId ?? ""} />
          <div className="grid grid-cols-1 md:grid-cols-7 md:gap-10 gap-6">
            <div className="col-span-4 flex flex-col gap-8">
              <div className="flex flex-col gap-2">
                <div className="shimmer h-7 w-56 max-w-full rounded-md" />
                <div className="shimmer h-6 w-72 max-w-full rounded-md" />
              </div>
              <hr />
              <div className="shimmer h-24 w-full rounded-md" />
            </div>
            <div
              className="
                shimmer
                col-span-4
                order-first
                mb-10
                h-96
                rounded-xl
                md:order-last
                md:col-span-3
              "
            />
          </div>
        </div>
      </div>
    </Container>
  );
};

export default ListingLoading;
