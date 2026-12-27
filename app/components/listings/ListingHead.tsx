"use client";

import useCountries from "@/app/hooks/useCountries";
import type { CurrentUser } from "@/app/libs/userFields";
import Heading from "../Heading";
import HeartButton from "../HeartButton";
import ListingPhoto from "./ListingPhoto";

interface IListingHeadProps {
  title: string;
  locationValue: string;
  imageSrc: string;
  id: string;
  currentUser?: CurrentUser | null;
}

const ListingHead: React.FC<IListingHeadProps> = ({
  title,
  locationValue,
  imageSrc,
  id,
  currentUser,
}) => {
  const { getByValue } = useCountries();

  const location = getByValue(locationValue);

  return (
    <>
      <Heading
        title={title}
        subtitle={`${location?.region}, ${location?.label}`}
      />
      <ListingPhoto listingId={id} imageSrc={imageSrc}>
        <div className="absolute top-5 right-5">
          <HeartButton listingId={id} currentUser={currentUser} />
        </div>
      </ListingPhoto>
    </>
  );
};

export default ListingHead;
