"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { startTransition, useCallback, useEffect, useState } from "react";
import { FieldValues, SubmitHandler, useForm } from "react-hook-form";
import toast from "react-hot-toast";

import useLoginModal from "@/app/hooks/useLoginModal";
import useRegisterModal from "@/app/hooks/useRegisterModal";

import DoorField from "./DoorField";
import FrontDoor, { type DoorStatus } from "./FrontDoor";

const LoginModal = () => {
  const router = useRouter();
  const { isOpen, onClose } = useLoginModal();
  const openRegister = useRegisterModal((state) => state.onOpen);
  const [status, setStatus] = useState<DoorStatus>("closed");

  const {
    register,
    handleSubmit,
    setFocus,
    reset,
    formState: { errors },
  } = useForm<FieldValues>({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit: SubmitHandler<FieldValues> = async (data) => {
    setStatus("knocking");

    const response = await signIn("credentials", {
      ...data,
      redirect: false,
    }).catch(() => undefined);

    if (!response?.ok) {
      setStatus("refused");
      toast.error(
        response?.error ?? "Something went wrong, please try again later"
      );
      return;
    }

    // Both land together, so the page behind the door already knows the visitor.
    startTransition(() => {
      router.refresh();
      setStatus("open");
    });
  };

  useEffect(() => {
    // The fields are disabled while waiting, which drops the focus.
    if (status === "refused") {
      setFocus("password");
    }

    if (status === "open") {
      toast.success("Logged in successfully");
    }
  }, [status, setFocus]);

  const close = useCallback(() => {
    setStatus("closed");
    onClose();
  }, [onClose]);

  const enter = useCallback(() => {
    close();
    reset();
  }, [close, reset]);

  const toggle = useCallback(() => {
    close();
    openRegister();
  }, [close, openRegister]);

  const isBusy = status === "knocking" || status === "open";

  return (
    <FrontDoor
      isOpen={isOpen}
      onClose={close}
      status={status}
      onEntered={enter}
      color="rose"
      title="Welcome back"
      subtitle="Your place is just behind this door."
      actionLabel="Log in"
      busyLabel="Logging in…"
      onSubmit={handleSubmit(onSubmit)}
      matQuestion="First time using Airbnb?"
      matLabel="Create an account"
      onMatClick={toggle}
    >
      <DoorField
        id="email"
        label="Email address"
        type="email"
        autoComplete="email"
        disabled={isBusy}
        register={register}
        errors={errors}
      />
      <DoorField
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        disabled={isBusy}
        register={register}
        errors={errors}
      />
    </FrontDoor>
  );
};

export default LoginModal;
