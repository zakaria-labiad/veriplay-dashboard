"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { QrCode, RefreshCw } from "lucide-react";

import { matchesApi } from "@/api/matches/matches.api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { useTranslations } from "@/providers/i18n-provider";
import type { Checkpoint, Match } from "@/types/matches.types";
import { formatTime } from "@/utils/date";

type GeneratedQr = {
  checkpoint: Checkpoint;
  src: string;
  expiresAt: string;
  qrToken: string;
};

export function ManagerMatchQrDialog({ match }: { match: Match }) {
  const t = useTranslations("matches.qr");
  const openRef = useRef(false);
  const suggestedCheckpoint = useMemo(() => getSuggestedCheckpoint(match, new Date()), [match]);
  const [open, setOpen] = useState(false);
  const [checkpoint, setCheckpoint] = useState<Checkpoint>(suggestedCheckpoint);
  const [qr, setQr] = useState<GeneratedQr | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateQr = useCallback(
    async (nextCheckpoint: Checkpoint = checkpoint) => {
      setLoading(true);
      setError(null);

      try {
        const QRCode = await import("qrcode");
        const nextQr = await matchesApi.generateQr(match.id, nextCheckpoint);
        const src = await QRCode.toDataURL(nextQr.qr_token, { margin: 1, width: 360 });
        if (!openRef.current) {
          await matchesApi.revokeQr(match.id, nextQr.qr_token);
          return;
        }
        setQr({
          checkpoint: nextQr.checkpoint,
          src,
          expiresAt: nextQr.expires_at,
          qrToken: nextQr.qr_token
        });
      } catch (generateError) {
        setError(generateError instanceof Error ? generateError.message : t("unableToGenerate"));
      } finally {
        setLoading(false);
      }
    },
    [checkpoint, match.id, t]
  );

  function handleOpenChange(isOpen: boolean) {
    openRef.current = isOpen;
    setOpen(isOpen);
    if (isOpen) {
      setCheckpoint(suggestedCheckpoint);
      void generateQr(suggestedCheckpoint);
    } else {
      if (qr) {
        void matchesApi.revokeQr(match.id, qr.qrToken);
      }
      setQr(null);
      setError(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" size="icon" variant="secondary" aria-label={t("show")}>
          <QrCode className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>

        <div className="mt-5 space-y-4">
          <div className="flex min-h-[392px] flex-col items-center justify-center rounded-lg border border-neutral-200 bg-white-50 p-4 text-center">
            {loading ? (
              <div className="text-sm text-neutral-500">{t("generating")}</div>
            ) : qr ? (
              <>
                <Image
                  src={qr.src}
                  alt={`${qr.checkpoint} ${t("title")}`}
                  width={360}
                  height={360}
                  unoptimized
                  priority
                />
                <div className="text-xs text-neutral-500">
                  {t("expiresAt", { time: formatTime(qr.expiresAt) })}
                </div>
              </>
            ) : (
              <div className="text-sm text-neutral-500">{t("generatePrompt")}</div>
            )}
          </div>

          {error ? (
            <div className="text-sm text-danger-700" role="alert">
              {error}
            </div>
          ) : null}
        </div>

        <DialogFooter className="mt-5">
          <Button variant="secondary" onClick={() => generateQr()} disabled={loading}>
            <RefreshCw className="h-4 w-4" />
            {loading ? t("regenerating") : t("regenerate")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function getSuggestedCheckpoint(match: Match, now: Date): Checkpoint {
  const startAt = parseMatchDateTime(match.date, match.start_time);
  const endAt = parseMatchDateTime(match.date, match.end_time);

  if (!startAt || !endAt) {
    return "Start";
  }

  const nowTime = now.getTime();
  const startWindow = getWindow(startAt, match.windows.start.opens, match.windows.start.closes);
  const middleWindow = getWindow(startAt, match.windows.middle.opens, match.windows.middle.closes);
  const endWindow = getWindow(endAt, match.windows.end.opens, match.windows.end.closes);

  if (nowTime >= startWindow.opensAt && nowTime <= startWindow.closesAt) {
    return "Start";
  }
  if (nowTime >= middleWindow.opensAt && nowTime <= middleWindow.closesAt) {
    return "Middle";
  }
  if (nowTime >= endWindow.opensAt && nowTime <= endWindow.closesAt) {
    return "End";
  }
  if (nowTime < middleWindow.opensAt) {
    return "Start";
  }
  if (nowTime < endWindow.opensAt) {
    return "Middle";
  }
  return "End";
}

function getWindow(baseDate: Date, opens: number, closes: number) {
  const minute = 60_000;
  return {
    opensAt: baseDate.getTime() + opens * minute,
    closesAt: baseDate.getTime() + closes * minute
  };
}

function parseMatchDateTime(dateValue: string, timeValue: string): Date | null {
  const [yearValue, monthValue, dayValue] = dateValue.slice(0, 10).split("-");
  const [hourValue = "0", minuteValue = "0", secondValue = "0"] = timeValue.split(":");
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  const hour = Number(hourValue);
  const minute = Number(minuteValue);
  const second = Number(secondValue);

  if ([year, month, day, hour, minute, second].some(Number.isNaN)) {
    return null;
  }

  return new Date(year, month - 1, day, hour, minute, second);
}
