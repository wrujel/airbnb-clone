"use client";

import { ViewTransition } from "react";

import useOpenedPhoto from "@/app/hooks/useOpenedPhoto";

import Photo from "../Photo";

/**
 * Names must be unique on a page, and a listing booked twice has two cards in the
 * trips grid, so photos are named after their card rather than their listing.
 */
export const listingPhotoName = (cardId: string) => `listing-photo-${cardId}`;

interface ListingPhotoProps {
  listingId: string;
  /** Left out while the listing is loading. */
  imageSrc?: string;
  children?: React.ReactNode;
}

/** The large photo on the details page, which its card grows into and back. */
const ListingPhoto: React.FC<ListingPhotoProps> = ({
  listingId,
  imageSrc,
  children,
}) => {
  const openedPhoto = useOpenedPhoto((state) => state.photo);
  const opened =
    openedPhoto?.listingId === listingId ? openedPhoto : undefined;

  return (
    <div className="relative">
      <ViewTransition
        name={listingPhotoName(opened?.cardId ?? listingId)}
        share="listing-photo"
        default="none"
      >
        <div
          className="
            w-full
            h-[60vh]
            overflow-hidden
            rounded-xl
            relative
          "
        >
          <Photo
            src={imageSrc ?? opened?.imageSrc}
            preview={opened?.preview}
            alt="Image"
            sizes="(min-width: 1104px) 1024px, 100vw"
            eager
          />
        </div>
      </ViewTransition>
      {children}
    </div>
  );
};

export default ListingPhoto;
