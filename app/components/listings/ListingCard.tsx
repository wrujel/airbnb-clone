"use client";

import Link from "next/link";
import { useCallback, useMemo, useRef, ViewTransition } from "react";
import { format } from "date-fns";

import useCountries from "@/app/hooks/useCountries";
import useOpenedPhoto from "@/app/hooks/useOpenedPhoto";
import { Listing, Reservation, User } from "@prisma/client";

import HeartButton from "../HeartButton";
import Button from "../Button";
import Photo from "../Photo";
import { listingPhotoName } from "./ListingPhoto";

// Follows the column counts of the grids these cards are laid out in.
const CARD_SIZES =
  "(min-width: 1536px) 16vw, (min-width: 1280px) 19vw, (min-width: 1024px) 24vw, (min-width: 768px) 32vw, (min-width: 640px) 48vw, 100vw";

interface ListingCardProps {
  data: Listing;
  reservation?: Reservation;
  onAction?: (id: string) => void;
  disabled?: boolean;
  actionLabel?: string;
  actionId?: string;
  currentUser?: User | null;
  /** Load the photo straight away, for cards visible without scrolling. */
  eager?: boolean;
}

const ListingCard: React.FC<ListingCardProps> = ({
  data,
  reservation,
  onAction,
  disabled,
  actionLabel,
  actionId = "",
  currentUser,
  eager,
}) => {
  const { getByValue } = useCountries();
  const photoRef = useRef<HTMLImageElement>(null);
  const openedCardId = useOpenedPhoto((state) => state.photo?.cardId);
  const openPhoto = useOpenedPhoto((state) => state.open);

  const location = getByValue(data.locationValue);

  // Names must be unique on the page, and a listing booked twice has two cards
  // in the trips grid, so only the card that was clicked takes the name.
  const cardId = reservation?.id ?? data.id;
  const isOpened = openedCardId === cardId;

  const handleOpen = useCallback(() => {
    const shown = photoRef.current;

    openPhoto({
      cardId,
      listingId: data.id,
      imageSrc: data.imageSrc,
      preview: shown?.complete ? shown.currentSrc : undefined,
    });
  }, [openPhoto, cardId, data.id, data.imageSrc]);

  const handleCancel = useCallback(() => {
    if (disabled) {
      return;
    }

    onAction?.(actionId);
  }, [disabled, onAction, actionId]);

  const price = useMemo(() => {
    if (reservation) {
      return reservation.totalPrice;
    }

    return data.price;
  }, [reservation, data.price]);

  const reservationDate = useMemo(() => {
    if (!reservation) {
      return null;
    }

    const start = new Date(reservation.startDate);
    const end = new Date(reservation.endDate);

    return `${format(start, "PP")} - ${format(end, "PP")}`;
  }, [reservation]);

  return (
    // Lets the cards glide to their new places whenever the grid around them
    // changes: filtering, searching, or one of them being removed.
    <ViewTransition
      enter="card-enter"
      exit="card-exit"
      update="card-move"
      default="none"
    >
      <div className="col-span-1 group relative">
        <div className="flex flex-col gap-2 w-full">
          <div className="relative">
            <ViewTransition
              name={isOpened ? listingPhotoName(data.id) : undefined}
              share="listing-photo"
              default="none"
            >
              <div
                className="
                  aspect-square
                  w-full
                  relative
                  overflow-hidden
                  rounded-xl
                "
              >
                <Photo
                  ref={photoRef}
                  src={data.imageSrc}
                  alt="Listing"
                  sizes={CARD_SIZES}
                  eager={eager}
                  className="group-hover:scale-110"
                />
              </div>
            </ViewTransition>
            <div
              className="
                absolute
                top-3
                right-3
                z-1
              "
            >
              <HeartButton listingId={data.id} currentUser={currentUser} />
            </div>
          </div>
          {/* The link's ::after covers the card, which makes all of it clickable
              while the heart and the action stay outside of the anchor. */}
          <Link
            href={`/listings/${data.id}`}
            onClick={handleOpen}
            className="font-semibold text-lg after:absolute after:inset-0"
          >
            {location?.region}, {location?.label}
          </Link>
          <div className="font-light text-neutral-500">
            {reservationDate || data.category}
          </div>
          <div className="flex flex-row items-center gap-1">
            <div className="font-semibold">$ {price}</div>
            {!reservation && <div className="font-light">night</div>}
          </div>
          {onAction && actionLabel && (
            <div className="relative z-1">
              <Button
                disabled={disabled}
                small
                label={actionLabel}
                onClick={handleCancel}
              />
            </div>
          )}
        </div>
      </div>
    </ViewTransition>
  );
};

export default ListingCard;
