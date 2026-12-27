"use client";

import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import { FieldValues, SubmitHandler, useForm } from "react-hook-form";
import toast from "react-hot-toast";

import useLoginModal from "@/app/hooks/useLoginModal";
import useRegisterModal from "@/app/hooks/useRegisterModal";

import DoorField from "./DoorField";
import FrontDoor, { type DoorStatus } from "./FrontDoor";

const RegisterModal = () => {
  const { isOpen, onClose } = useRegisterModal();
  const openLogin = useLoginModal((state) => state.onOpen);
  const [status, setStatus] = useState<DoorStatus>("closed");

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<FieldValues>({
    defaultValues: {
      email: "",
      password: "",
      name: "",
    },
  });

  useEffect(() => {
    // The fields are disabled while waiting, which drops the focus.
    if (status === "refused") {
      setFocus("email");
    }
  }, [status, setFocus]);

  const close = useCallback(() => {
    setStatus("closed");
    onClose();
  }, [onClose]);

  const toggle = useCallback(() => {
    close();
    openLogin();
  }, [close, openLogin]);

  const onSubmit: SubmitHandler<FieldValues> = async (data) => {
    setStatus("knocking");

    try {
      await axios.post("/api/register", data);
    } catch {
      setStatus("refused");
      toast.error("Something went wrong, please try again later");
      return;
    }

    toast.success("Account created successfully");
    toggle();
  };

  const isBusy = status === "knocking";

  return (
    <FrontDoor
      isOpen={isOpen}
      onClose={close}
      status={status}
      color="teal"
      title="Welcome to Airbnb"
      subtitle="Create your account and come on in."
      actionLabel="Create account"
      busyLabel="Creating account…"
      onSubmit={handleSubmit(onSubmit)}
      matQuestion="Already have an account?"
      matLabel="Log in"
      onMatClick={toggle}
    >
      <DoorField
        id="name"
        label="Name"
        autoComplete="name"
        disabled={isBusy}
        register={register}
        errors={errors}
      />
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
        autoComplete="new-password"
        disabled={isBusy}
        register={register}
        errors={errors}
      />
    </FrontDoor>
  );
};

export default RegisterModal;
