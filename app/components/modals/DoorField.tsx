"use client";

import { FieldErrors, FieldValues, UseFormRegister } from "react-hook-form";

import styles from "./FrontDoor.module.css";

interface DoorFieldProps {
  id: string;
  label: string;
  type?: "text" | "email" | "password";
  autoComplete: string;
  disabled?: boolean;
  register: UseFormRegister<FieldValues>;
  errors: FieldErrors;
}

/** A plate screwed onto the door; the password one is the lock. */
const DoorField: React.FC<DoorFieldProps> = ({
  id,
  label,
  type = "text",
  autoComplete,
  disabled,
  register,
  errors,
}) => {
  const isLock = type === "password";
  const hasError = Boolean(errors[id]);
  const errorId = `${id}-error`;

  return (
    <div className={`${styles.plate} ${isLock ? styles.lock : ""}`}>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <label htmlFor={id} className={styles.plateLabel}>
          {label}
        </label>
        <span id={errorId} aria-live="polite" className={styles.plateError}>
          {hasError && "Required"}
        </span>
      </div>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        disabled={disabled}
        aria-invalid={hasError}
        aria-describedby={errorId}
        {...register(id, { required: true })}
        className={styles.plateInput}
      />
    </div>
  );
};

export default DoorField;
