import { create } from "zustand";

interface OpenedPhoto {
  /** The card that was clicked. A listing can have several, one per trip. */
  cardId: string;
  listingId: string;
  imageSrc: string;
  /** The file the card had on screen, which the browser already holds. */
  preview?: string;
}

interface OpenedPhotoState {
  photo?: OpenedPhoto;
  open: (photo: OpenedPhoto) => void;
}

/**
 * The photo of the last listing opened from a card. The details page shows it
 * while the listing itself is still on its way, and the card and the page use it
 * to agree on which photo grows into which.
 */
const useOpenedPhoto = create<OpenedPhotoState>((set) => ({
  photo: undefined,
  open: (photo) => set({ photo }),
}));

export default useOpenedPhoto;
