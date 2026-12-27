import { useCallback, useEffect, useState } from "react";

const EXIT_MS = 300;

interface IUseDialogDismissal {
  isOpen?: boolean;
  disabled?: boolean;
  onClose: () => void;
}

/**
 * Closes a dialog from its close button, Escape or a press on the backdrop, and
 * lets it animate out before `onClose` takes it off the page.
 */
const useDialogDismissal = ({
  isOpen,
  disabled,
  onClose,
}: IUseDialogDismissal) => {
  const [isShown, setIsShown] = useState(isOpen);

  useEffect(() => {
    // Drives the open/close transition: the dialog renders in its "closed"
    // position first, then animates once this state catches up with the prop.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsShown(isOpen);
  }, [isOpen]);

  const dismiss = useCallback(() => {
    if (disabled) {
      return;
    }

    setIsShown(false);
    setTimeout(() => {
      onClose();
    }, EXIT_MS);
  }, [disabled, onClose]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }

      dismiss();
    };

    document.addEventListener("keydown", closeOnEscape);

    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [dismiss, isOpen]);

  const handleBackdropMouseDown = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      // Only a press landing on the backdrop itself dismisses the dialog.
      // Listening on mousedown rather than click keeps a text selection that
      // starts inside the panel and ends on the backdrop from closing it.
      if (event.target !== event.currentTarget) {
        return;
      }

      dismiss();
    },
    [dismiss]
  );

  return { isShown, dismiss, handleBackdropMouseDown };
};

export default useDialogDismissal;
