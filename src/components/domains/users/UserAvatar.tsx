"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";

import { apiBlobRequest } from "@/api/client";
import type { User } from "@/types/users.types";
import { cn } from "@/utils/cn";

export function UserAvatar({
  user,
  className,
  sizes = "40px"
}: {
  user: Pick<User, "full_name" | "photo">;
  className?: string;
  sizes?: string;
}) {
  const [source, setSource] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    const controller = new AbortController();
    setSource(null);

    if (user.photo) {
      void apiBlobRequest(user.photo.url, { signal: controller.signal })
        .then((blob) => {
          objectUrl = URL.createObjectURL(blob);
          setSource(objectUrl);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSource(null);
          }
        });
    }

    return () => {
      controller.abort();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [user.photo]);

  return (
    <span
      className={cn(
        "relative inline-flex h-10 w-10 overflow-hidden rounded-full bg-neutral-100 text-neutral-500 ring-1 ring-inset ring-neutral-200",
        className
      )}
      aria-hidden="true"
    >
      {source ? (
        <Image
          fill
          unoptimized
          src={source}
          alt=""
          sizes={sizes}
          className="object-cover"
        />
      ) : (
        <UserRound className="m-auto h-1/2 w-1/2" />
      )}
    </span>
  );
}
