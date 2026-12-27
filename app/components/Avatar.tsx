"use client";

import Image from "next/image";

interface AvatarProps {
  src?: string | null | undefined;
  /** Whose initial to show when there is no photo. */
  name?: string | null;
}

const Avatar: React.FC<AvatarProps> = ({ src, name }) => {
  const [initial] = name?.trim() ?? "";

  if (!src && initial) {
    return (
      <span
        role="img"
        aria-label="avatar"
        className="
          flex
          size-[30px]
          items-center
          justify-center
          rounded-full
          bg-rose-600
          text-sm
          font-bold
          text-white
        "
      >
        {initial.toUpperCase()}
      </span>
    );
  }

  return (
    <Image
      className="rounded-full bg-neutral-200"
      height={30}
      width={30}
      alt="avatar"
      src={src || `/images/placeholder.jpg`}
    />
  );
};

export default Avatar;
