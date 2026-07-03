"use client";

import { DragEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Camera, ImagePlus, LoaderCircle, Upload } from "lucide-react";

import { usersApi } from "@/api/users/users.api";
import { UserAvatar } from "@/components/domains/users/UserAvatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle
} from "@/components/ui/dialog";
import { useTranslations } from "@/providers/i18n-provider";
import type { User } from "@/types/users.types";
import { cn } from "@/utils/cn";

const ACCEPTED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ACCEPTED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
const FILE_INPUT_ACCEPT = [
  ...ACCEPTED_EXTENSIONS,
  "image/jpeg",
  "image/png",
  "image/webp"
].join(",");
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function PlayerPhotoEditor({
  user,
  onUpdated
}: {
  user: User;
  onUpdated: () => void;
}) {
  const tUsers = useTranslations("users");
  const tCommon = useTranslations("common");
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  function close(force = false) {
    if (uploading && !force) {
      return;
    }
    setOpen(false);
    setSelectedFile(null);
    setError(null);
    setDragging(false);
    setUploading(false);
  }

  function selectFile(file: File | undefined) {
    if (!file) {
      return;
    }
    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (
      (file.type.length > 0 && !ACCEPTED_MIME_TYPES.has(file.type)) ||
      !ACCEPTED_EXTENSIONS.includes(extension)
    ) {
      setSelectedFile(null);
      setError(tUsers("details.photo.invalidType"));
      return;
    }
    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      setSelectedFile(null);
      setError(tUsers("details.photo.invalidSize"));
      return;
    }
    setError(null);
    setSelectedFile(file);
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    selectFile(event.dataTransfer.files[0]);
  }

  async function upload() {
    if (!selectedFile) {
      return;
    }
    setUploading(true);
    setError(null);
    try {
      await usersApi.replacePhoto(user.id, selectedFile);
      close(true);
      onUpdated();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : tUsers("details.photo.uploadFailed")
      );
      setUploading(false);
    }
  }

  return (
    <>
      <div className="group relative h-20 w-20">
        <UserAvatar user={user} className="h-20 w-20" sizes="80px" />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={tUsers("details.photo.change")}
          className="absolute inset-0 flex items-center justify-center rounded-full bg-neutral-950/60 text-white-50 opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 group-hover:opacity-100"
        >
          <Camera className="h-5 w-5" />
        </button>
      </div>
      <Dialog open={open} onOpenChange={(isOpen) => (isOpen ? setOpen(true) : close())}>
        <DialogContent>
          <DialogTitle>{tUsers("details.photo.title")}</DialogTitle>
          <DialogDescription className="sr-only">
            {tUsers("details.photo.dropOrSelect")}. {tUsers("details.photo.formats")}
          </DialogDescription>
          <div className="mt-4 space-y-4">
            <input
              ref={inputRef}
              type="file"
              aria-label={tUsers("details.photo.select")}
              accept={FILE_INPUT_ACCEPT}
              className="sr-only"
              onChange={(event) => {
                selectFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragEnter={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setDragging(false);
                }
              }}
              onDrop={drop}
              className={cn(
                "flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 p-6 text-center outline-none transition-colors hover:border-primary-400 hover:bg-primary-50/40 focus-visible:ring-2 focus-visible:ring-primary-500",
                dragging && "border-primary-500 bg-primary-50"
              )}
            >
              {previewUrl ? (
                <span className="relative h-32 w-32 overflow-hidden rounded-full ring-1 ring-neutral-200">
                  <Image
                    fill
                    unoptimized
                    src={previewUrl}
                    alt={tUsers("details.photo.preview")}
                    sizes="128px"
                    className="object-cover"
                  />
                </span>
              ) : (
                <span className="rounded-full bg-primary-100 p-3 text-primary-700">
                  <ImagePlus className="h-7 w-7" />
                </span>
              )}
              <div>
                <p className="font-medium text-neutral-900">
                  {tUsers("details.photo.dropOrSelect")}
                </p>
                <p className="mt-1 text-sm text-neutral-500">
                  {tUsers("details.photo.formats")}
                </p>
              </div>
            </div>
            {error ? <p className="text-sm text-danger-700">{error}</p> : null}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={uploading}
                onClick={() => close()}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="button" disabled={!selectedFile || uploading} onClick={upload}>
                {uploading ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {uploading ? tUsers("details.photo.uploading") : tUsers("details.photo.save")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
