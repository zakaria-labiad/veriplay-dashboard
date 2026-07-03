"use client";

import { FormEvent, useEffect, useState } from "react";
import { Save } from "lucide-react";

import { matchesApi } from "@/api/matches/matches.api";
import { StadiumLocationInput } from "@/components/domains/matches/StadiumLocationInput";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TimePicker } from "@/components/ui/time-picker";
import type { Match, MatchPayload } from "@/types/matches.types";
import type { User } from "@/types/users.types";
import { useTranslations } from "@/providers/i18n-provider";
import { fromApiDate, toApiDate } from "@/utils/date";
import { googleMapsLocationUrl, parseGoogleMapsCoordinates } from "@/utils/googleMaps";

function toPayload(match?: Match): MatchPayload {
  return {
    opponent: match?.opponent ?? "",
    date: match?.date ?? toApiDate(new Date()),
    start_time: match?.start_time ?? "18:00",
    end_time: match?.end_time ?? "20:00",
    latitude: match?.latitude ?? 0,
    longitude: match?.longitude ?? 0,
    manager_id: match?.manager?.id ?? null
  };
}

export function MatchForm({
  managers,
  match,
  onSaved
}: {
  managers: User[];
  match?: Match;
  onSaved: () => void;
}) {
  const tCommon = useTranslations("common");
  const tMatches = useTranslations("matches");
  const [payload, setPayload] = useState<MatchPayload>(toPayload(match));
  const [dateInput, setDateInput] = useState(fromApiDate(payload.date));
  const [mapsLink, setMapsLink] = useState(
    match
      ? googleMapsLocationUrl({
          latitude: match.latitude,
          longitude: match.longitude
        })
      : ""
  );
  const [error, setError] = useState<string | null>(null);
  const isEditing = Boolean(match);

  useEffect(() => {
    setPayload(toPayload(match));
    setDateInput(fromApiDate(match?.date ?? toApiDate(new Date())));
    setMapsLink(
      match
        ? googleMapsLocationUrl({
            latitude: match.latitude,
            longitude: match.longitude
          })
        : ""
    );
    setError(null);
  }, [match]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const coordinates = parseGoogleMapsCoordinates(mapsLink);
    if (!coordinates) {
      setError(tMatches("invalidMapsUrl"));
      return;
    }

    const matchPayload = {
      ...payload,
      date: toApiDate(dateInput),
      latitude: coordinates.latitude,
      longitude: coordinates.longitude
    };

    try {
      if (match) {
        await matchesApi.update(match.id, matchPayload);
      } else {
        await matchesApi.create(matchPayload);
      }
      onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tMatches("unableToSave"));
    }
  }

  return (
    <form className="grid gap-4 md:grid-cols-2" onSubmit={submit}>
      <Field label={tMatches("opponent")}>
        <Input
          required
          value={payload.opponent}
          onChange={(event) => setPayload({ ...payload, opponent: event.target.value })}
        />
      </Field>
      <Field label={tMatches("matchDate")}>
        <DatePicker value={dateInput} onChange={setDateInput} ariaLabel={tMatches("matchDate")} />
      </Field>
      <Field label={tMatches("startTime")}>
        <TimePicker
          value={payload.start_time}
          ariaLabel={tMatches("startTime")}
          onChange={(startTime) => setPayload({ ...payload, start_time: startTime })}
        />
      </Field>
      <Field label={tMatches("endTime")}>
        <TimePicker
          value={payload.end_time}
          ariaLabel={tMatches("endTime")}
          onChange={(endTime) => setPayload({ ...payload, end_time: endTime })}
        />
      </Field>
      <Field label={tMatches("manager")}>
        <Combobox
          portalled={false}
          options={[
            { value: "unassigned", label: tCommon("unassigned") },
            ...managers.map((manager) => ({
              value: String(manager.id),
              label: manager.full_name,
              keywords: [manager.email]
            }))
          ]}
          placeholder={tCommon("unassigned")}
          searchPlaceholder={tMatches("searchManagers")}
          emptyText={tMatches("noManagerFound")}
          ariaLabel={tMatches("manager")}
          onValueChange={(managerId) =>
            setPayload({
              ...payload,
              manager_id: managerId === "unassigned" ? null : Number(managerId)
            })
          }
          value={payload.manager_id === null ? "unassigned" : String(payload.manager_id)}
        />
      </Field>
      <Field label={tMatches("stadiumLocation")}>
        <StadiumLocationInput value={mapsLink} onChange={setMapsLink} />
      </Field>
      {error ? <div className="text-sm text-danger-700 md:col-span-2">{error}</div> : null}
      <div className="flex justify-end md:col-span-2">
        <Button>
          <Save className="h-4 w-4" />
          {isEditing ? tMatches("save") : tMatches("create")}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
