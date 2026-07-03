"use client";

import { MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTranslations } from "@/providers/i18n-provider";
import { googleMapsStadiumSearchUrl, parseGoogleMapsCoordinates } from "@/utils/googleMaps";

export function StadiumLocationInput({
  value,
  onChange
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const tMatches = useTranslations("matches");
  const hasInvalidLink = Boolean(value) && !parseGoogleMapsCoordinates(value);

  return (
    <div className="flex gap-2">
      <Input
        required
        type="url"
        value={value}
        placeholder={tMatches("pasteGoogleMapsUrl")}
        aria-invalid={hasInvalidLink}
        onChange={(event) => onChange(event.target.value)}
      />
      <Button
        asChild
        size="input"
        variant="secondary"
        aria-label={tMatches("openGoogleMaps")}
        title={tMatches("openGoogleMaps")}
      >
        <a href={googleMapsStadiumSearchUrl} target="_blank" rel="noreferrer">
          <MapPin className="h-4 w-4" />
        </a>
      </Button>
    </div>
  );
}
