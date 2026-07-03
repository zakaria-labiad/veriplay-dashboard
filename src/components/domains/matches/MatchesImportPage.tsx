"use client";

import { useCallback, useMemo } from "react";

import { matchesApi } from "@/api/matches/matches.api";
import { usersApi } from "@/api/users/users.api";
import { ImportDataPage, type ImportField } from "@/components/shared/ImportDataPage";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingView } from "@/components/shared/LoadingView";
import { useAsyncData } from "@/hooks/useAsyncData";
import { routes } from "@/constants/routes";
import { useTranslations } from "@/providers/i18n-provider";
import type { User } from "@/types/users.types";
import type { ImportRow } from "@/utils/importFile";
import { toApiDate } from "@/utils/date";

function toNumber(value: string, fieldLabel: string) {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`${fieldLabel}: ${value}`);
  }
  return parsed;
}

function managerId(value: string, managers: User[]) {
  if (!value) {
    return null;
  }
  const normalizedValue = value.trim().toLowerCase();
  return (
    managers.find((manager) => manager.full_name.trim().toLowerCase() === normalizedValue)?.id ??
    null
  );
}

export function MatchesImportPage() {
  const tCommon = useTranslations("common");
  const tMatches = useTranslations("matches");
  const managers = useAsyncData(useCallback(() => usersApi.list({ role_name: "Manager" }), []));
  const managerRows = useMemo(() => managers.data ?? [], [managers.data]);
  const matchFields: ImportField[] = [
    { key: "opponent", label: tMatches("opponent"), required: true },
    { key: "date", label: `${tMatches("date")} (DD/MM/YYYY)`, required: true, aliases: ["match date"] },
    { key: "start_time", label: tMatches("startTime"), required: true, aliases: ["start"] },
    { key: "end_time", label: tMatches("endTime"), required: true, aliases: ["end"] },
    { key: "latitude", label: "Latitude", required: true, aliases: ["lat"] },
    { key: "longitude", label: "Longitude", required: true, aliases: ["lng", "lon"] },
    { key: "manager", label: tMatches("manager"), aliases: ["manager name"] }
  ];

  if (managers.error) {
    return (
      <ErrorState
        title={tMatches("unableToLoadManagers")}
        description={managers.error}
        onRetry={managers.reload}
        className="min-h-[calc(100vh-8rem)]"
      />
    );
  }

  if (managers.loading) {
    return <LoadingView className="min-h-[calc(100vh-8rem)]" />;
  }

  async function createMatch(row: ImportRow, mapping: Record<string, string>) {
    await matchesApi.create({
      opponent: row[mapping.opponent],
      date: toApiDate(row[mapping.date]),
      start_time: row[mapping.start_time],
      end_time: row[mapping.end_time],
      latitude: toNumber(row[mapping.latitude], "Latitude"),
      longitude: toNumber(row[mapping.longitude], "Longitude"),
      manager_id: mapping.manager ? managerId(row[mapping.manager], managerRows) : null
    });
  }

  return (
    <ImportDataPage
      title={`${tCommon("import")} ${tMatches("title")}`}
      storageKey="match-import"
      backPath={routes.matches}
      fields={matchFields}
      onCreate={createMatch}
    />
  );
}
