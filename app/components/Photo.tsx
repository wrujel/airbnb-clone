"use client";

import Image from "next/image";
import { useState } from "react";

const FALLBACK_SRC = "/placeholder-image.jpg";

/**
 * Photos already shown at a given size, which the browser still holds: coming
 * back to a page should not make them fade in a second time.
 */
const shownPhotos = new Set<string>();

interface PhotoProps {
  /** Leave undefined while the photo is still unknown; empty means it has none. */
  src?: string;
  alt: string;
  sizes: string;
  /** An already downloaded, smaller copy to show until `src` arrives. */
  preview?: string;
  eager?: boolean;
  className?: string;
  ref?: React.Ref<HTMLImageElement>;
}

/**
 * Fills its (positioned) parent with a photo, holding the space with a shimmer,
 * or with `preview` when there is one, until the file has loaded.
 */
const Photo: React.FC<PhotoProps> = ({
  src,
  alt,
  sizes,
  preview,
  eager = false,
  className = "",
  ref,
}) => {
  // Both remember which file they are about rather than a plain flag, so that a
  // new `src` starts over from the placeholder by itself.
  const [loadedSrc, setLoadedSrc] = useState(() =>
    shownPhotos.has(`${sizes} ${src}`) ? src : undefined
  );
  const [failedSrc, setFailedSrc] = useState<string>();

  const usableSrc = src && src !== failedSrc ? src : FALLBACK_SRC;
  const shownSrc = src === undefined ? undefined : usableSrc;
  const isLoaded = shownSrc !== undefined && shownSrc === loadedSrc;

  return (
    <>
      {preview ? (
        // Already in the browser's cache under this exact URL, so the optimizer
        // has nothing to add and `sync` paints it in the very first frame.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt=""
          decoding="sync"
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div
          data-testid="photo-placeholder"
          className={`absolute inset-0 ${isLoaded ? "bg-neutral-200" : "shimmer"}`}
        />
      )}
      {shownSrc !== undefined && (
        <Image
          ref={ref}
          fill
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          src={shownSrc}
          alt={alt}
          onLoad={() => {
            shownPhotos.add(`${sizes} ${shownSrc}`);
            setLoadedSrc(shownSrc);
          }}
          onError={() => setFailedSrc(src)}
          className={`
            object-cover
            transition
            duration-300
            ${isLoaded ? "opacity-100" : "opacity-0"}
            ${className}
          `}
        />
      )}
    </>
  );
};

export default Photo;
