"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Camera, MapPin, QrCode, Send } from "lucide-react";

import { attendanceApi } from "@/api/attendance/attendance.api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslations } from "@/providers/i18n-provider";
import type { AttendanceRecord } from "@/types/attendance.types";
import type { AttendanceStepDefinition } from "@/utils/attendanceWindows";

type Coordinates = {
  latitude: number;
  longitude: number;
};

type Barcode = {
  rawValue?: string;
};

type BarcodeDetectorLike = {
  detect(source: CanvasImageSource): Promise<Barcode[]>;
};

type BarcodeDetectorConstructor = new (options: { formats: string[] }) => BarcodeDetectorLike;

type WindowWithBarcodeDetector = Window & {
  BarcodeDetector?: BarcodeDetectorConstructor;
};

export function AttendanceConfirmationForm({
  step,
  canSubmit,
  submittingLabel,
  blockedMessage,
  onConfirmed
}: {
  step: AttendanceStepDefinition;
  canSubmit: boolean;
  submittingLabel: string;
  blockedMessage: string;
  onConfirmed: (record: AttendanceRecord) => void;
}) {
  const t = useTranslations("attendance.confirm");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [qrToken, setQrToken] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [scanning, setScanning] = useState(false);

  const stopQrScan = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setScanning(false);
  }, []);

  useEffect(() => {
    setQrToken("");
    setPhoto(null);
    setCoords(null);
    setMessage(null);
    stopQrScan();
  }, [step.key, stopQrScan]);

  useEffect(() => {
    if (!scanning || !streamRef.current || !videoRef.current) {
      return;
    }

    let cancelled = false;
    const BarcodeDetector = (window as WindowWithBarcodeDetector).BarcodeDetector;
    if (!BarcodeDetector) {
      return;
    }
    const detector = new BarcodeDetector({ formats: ["qr_code"] });
    const video = videoRef.current;
    video.srcObject = streamRef.current;

    async function scan() {
      try {
        await video.play();
        while (!cancelled) {
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            const codes = await detector.detect(video);
            const token = codes.find((code) => code.rawValue)?.rawValue;
            if (token) {
              setQrToken(token);
              setMessage(t("qrCaptured"));
              stopQrScan();
              return;
            }
          }
          await new Promise((resolve) => window.setTimeout(resolve, 250));
        }
      } catch {
        if (!cancelled) {
          setMessage(t("unableToScan"));
          stopQrScan();
        }
      }
    }

    void scan();

    return () => {
      cancelled = true;
    };
  }, [scanning, stopQrScan, t]);

  useEffect(() => stopQrScan, [stopQrScan]);

  function captureLocation() {
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      (position) =>
        setCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        }),
      () => setMessage(t("gpsRequired")),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function startQrScan() {
    setMessage(null);

    const BarcodeDetector = (window as WindowWithBarcodeDetector).BarcodeDetector;
    if (!BarcodeDetector || !navigator.mediaDevices?.getUserMedia) {
      setMessage(t("scanUnsupported"));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } }
      });
      stopQrScan();
      streamRef.current = stream;
      setScanning(true);
    } catch {
      setMessage(t("cameraRequired"));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    if (!canSubmit) {
      setMessage(blockedMessage);
      return;
    }

    if (!qrToken || !photo || !coords) {
      setMessage(t("requiredEvidence"));
      return;
    }

    setSubmitting(true);
    try {
      const record = await attendanceApi.confirm({
        qrToken,
        latitude: coords.latitude,
        longitude: coords.longitude,
        photo
      });
      if (record.checkpoint !== step.checkpoint) {
        setMessage(t("wrongCheckpoint", { recordCheckpoint: record.checkpoint, stepLabel: step.label }));
        return;
      }
      if (record.validation_status === "Rejected") {
        setMessage(record.rejection_reason ?? t("rejected"));
        return;
      }
      onConfirmed(record);
    } catch (confirmError) {
      setMessage(
        confirmError instanceof Error ? confirmError.message : t("unableToConfirm")
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="space-y-2">
        <Label htmlFor={`attendance-qr-${step.key}`}>{t("qrToken", { stepLabel: step.label })}</Label>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <Input
            id={`attendance-qr-${step.key}`}
            required
            value={qrToken}
            onChange={(event) => setQrToken(event.target.value)}
          />
          <Button type="button" variant="secondary" onClick={scanning ? stopQrScan : startQrScan}>
            <QrCode className="h-4 w-4" />
            {scanning ? t("stopScan") : t("scanQr")}
          </Button>
        </div>
      </div>

      {scanning ? (
        <div className="rounded-md border border-neutral-200 bg-black-900 p-2">
          <video
            ref={videoRef}
            muted
            playsInline
            className="aspect-video w-full rounded-sm object-cover"
          />
        </div>
      ) : null}

      <Button type="button" variant="secondary" onClick={captureLocation}>
        <MapPin className="h-4 w-4" />
        {coords ? t("gpsCaptured") : t("captureGps")}
      </Button>

      <div className="space-y-2">
        <Label htmlFor={`attendance-photo-${step.key}`}>{t("cameraPhoto")}</Label>
        <Input
          id={`attendance-photo-${step.key}`}
          type="file"
          accept="image/*"
          capture="environment"
          required
          onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
        />
      </div>

      {message ? (
        <div className="text-sm text-danger-700" role="status">
          {message}
        </div>
      ) : null}

      <div className="flex justify-end">
        <Button disabled={!coords || !photo || !qrToken || submitting || !canSubmit}>
          <Send className="h-4 w-4" />
          {submitting ? t("confirming") : submittingLabel}
        </Button>
      </div>

      <div className="flex items-center gap-2 text-xs text-neutral-500">
        <Camera className="h-4 w-4" />
        {t("cameraHint")}
      </div>
    </form>
  );
}
