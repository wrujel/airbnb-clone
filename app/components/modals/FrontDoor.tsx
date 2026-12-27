"use client";

import { signIn } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { AiFillGithub } from "react-icons/ai";
import { FcGoogle } from "react-icons/fc";
import { IoMdClose } from "react-icons/io";

import useDialogDismissal from "@/app/hooks/useDialogDismissal";
import prefersReducedMotion from "@/app/libs/prefersReducedMotion";

import styles from "./FrontDoor.module.css";

/**
 * - `knocking`: the answer is on its way, a light moves behind the glass
 * - `refused`: the door rattles and stays shut
 * - `open`: the door swings open and the visitor walks in
 */
export type DoorStatus = "closed" | "knocking" | "refused" | "open";

// The door swinging open plus the walk through it; see the module's keyframes.
const ENTER_MS = 1050;

const DOORBELLS = [
  { provider: "google", name: "Google", icon: FcGoogle },
  { provider: "github", name: "GitHub", icon: AiFillGithub },
];

interface FrontDoorProps {
  isOpen: boolean;
  onClose: () => void;
  status: DoorStatus;
  /** Called once the visitor is through an `open` door. */
  onEntered?: () => void;
  color: "rose" | "teal";
  title: string;
  subtitle: string;
  actionLabel: string;
  /** Shown with a spinner instead of `actionLabel` while waiting. */
  busyLabel: string;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  /** The fields mounted on the door. */
  children: React.ReactNode;
  matQuestion: string;
  matLabel: string;
  onMatClick: () => void;
}

const FrontDoor: React.FC<FrontDoorProps> = ({
  isOpen,
  onClose,
  status,
  onEntered,
  color,
  title,
  subtitle,
  actionLabel,
  busyLabel,
  onSubmit,
  children,
  matQuestion,
  matLabel,
  onMatClick,
}) => {
  // The provider whose page is on its way.
  const [ringing, setRinging] = useState<string | null>(null);
  const isAnswering = status === "knocking" || status === "open";
  const isBusy = isAnswering || ringing !== null;
  const panelRef = useRef<HTMLDivElement>(null);
  const { isShown, dismiss, handleBackdropMouseDown } = useDialogDismissal({
    isOpen,
    disabled: isBusy,
    onClose,
  });

  useEffect(() => {
    if (isOpen) {
      // On a small phone the house is taller than the screen, and scrolling to
      // it would push the title and the close button out of view.
      panelRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen]);

  useEffect(() => {
    if (status !== "open") {
      return;
    }

    const timer = setTimeout(
      () => onEntered?.(),
      prefersReducedMotion() ? 0 : ENTER_MS
    );

    return () => clearTimeout(timer);
  }, [status, onEntered]);

  useEffect(() => {
    // Coming back from the provider can bring this page back just as it was left.
    const stopRinging = () => setRinging(null);

    window.addEventListener("pageshow", stopRinging);
    return () => window.removeEventListener("pageshow", stopRinging);
  }, []);

  const ring = async (provider: string) => {
    setRinging(provider);

    try {
      // Resolves while the browser is still leaving, so the bell keeps ringing.
      await signIn(provider);
    } catch {
      setRinging(null);
      toast.error("Something went wrong, please try again later");
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onMouseDown={handleBackdropMouseDown}
      style={{ viewTransitionName: "dialog" }}
      className={`${styles.backdrop} ${isShown ? "" : styles.leaving}`}
      data-status={status}
      data-color={color}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="front-door-title"
        tabIndex={-1}
        className={styles.house}
      >
        <button
          type="button"
          aria-label="Close"
          disabled={isBusy}
          onClick={dismiss}
          className={styles.close}
        >
          <IoMdClose size={20} />
        </button>

        <div className={styles.facade}>
          <div className={styles.greeting}>
            <h2 id="front-door-title" className="text-3xl font-bold">
              {title}
            </h2>
            <p className="mt-2">{subtitle}</p>
          </div>

          <div className={styles.doorway}>
            <Room />
            <form
              noValidate
              onSubmit={onSubmit}
              aria-busy={isBusy}
              className={styles.door}
            >
              <div className={styles.glass} aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              {children}
              <button
                type="submit"
                disabled={isBusy}
                className={styles.handle}
              >
                {isAnswering ? (
                  <>
                    <span className={styles.spinner} aria-hidden="true" />
                    {busyLabel}
                  </>
                ) : (
                  actionLabel
                )}
              </button>
            </form>
          </div>

          <div className={styles.doorbells}>
            <p>Or ring the bell</p>
            {DOORBELLS.map(({ provider, name, icon: Icon }) => (
              <button
                key={provider}
                type="button"
                aria-label={`Continue with ${name}`}
                disabled={isBusy}
                aria-busy={ringing === provider}
                onClick={() => ring(provider)}
                className={styles.doorbell}
              >
                {ringing === provider ? (
                  <span className={styles.spinner} aria-hidden="true" />
                ) : (
                  <Icon size={22} />
                )}
                {name}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.ground}>
          <div className={styles.mat}>
            {matQuestion}{" "}
            <button type="button" disabled={isBusy} onClick={onMatClick}>
              {matLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/** What the door opens onto. */
const Room = () => (
  <svg
    viewBox="0 0 300 420"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
    className={styles.room}
  >
    <rect width="300" height="420" fill="#ffe2a6" />
    <rect y="322" width="300" height="98" fill="#d9a066" />
    <rect x="158" y="84" width="104" height="112" rx="4" fill="#fff" />
    <rect x="166" y="92" width="88" height="96" fill="#9fd3e6" />
    <path d="M166 188v-22l32-34 24 24 14-14 18 20v26z" fill="#4c8c6b" />
    <path d="M64 322V176" stroke="#5b4636" strokeWidth="5" />
    <path d="m36 178 14-46h28l14 46z" fill="#fff" />
    <rect x="128" y="250" width="150" height="66" rx="14" fill="#0f6e56" />
    <rect x="116" y="280" width="174" height="44" rx="12" fill="#1d9e75" />
    <rect x="146" y="262" width="40" height="34" rx="6" fill="#ff637e" />
    <ellipse cx="150" cy="378" rx="116" ry="20" fill="#f0997b" />
  </svg>
);

export default FrontDoor;
