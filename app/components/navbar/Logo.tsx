"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

const Logo = () => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Image
      onClick={() => startTransition(() => router.push("/"))}
      alt="logo"
      // The page stays as it is until home is ready, so the logo takes the click.
      className={`
        hidden
        md:block
        cursor-pointer
        h-auto
        w-auto
        ${isPending ? "animate-pulse" : ""}
      `}
      height={100}
      width={100}
      priority
      src="/images/logo.png"
    />
  );
};

export default Logo;
