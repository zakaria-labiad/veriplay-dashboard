"use client";

import { Combobox } from "@/components/ui/combobox";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslations } from "@/providers/i18n-provider";
import type { User } from "@/types/users.types";

export type MatchFilterState = {
  date_from?: string;
  date_to?: string;
  manager_id?: number | null;
  min_players?: number | null;
  max_players?: number | null;
};

export function MatchFilters({
  value,
  managers,
  includeDate = false,
  includeManager = false,
  onChange
}: {
  value: MatchFilterState;
  managers?: User[];
  includeDate?: boolean;
  includeManager?: boolean;
  onChange: (value: MatchFilterState) => void;
}) {
  const tMatches = useTranslations("matches");

  return (
    <div className="grid gap-3">
      {includeManager ? (
        <Field label={tMatches("manager")}>
          <Combobox
            value={
              value.manager_id === null || value.manager_id === undefined
                ? "all"
                : String(value.manager_id)
            }
            options={[
              { value: "all", label: tMatches("allManagers") },
              ...(managers ?? []).map((manager) => ({
                value: String(manager.id),
                label: manager.full_name,
                keywords: [manager.email]
              }))
            ]}
            placeholder={tMatches("allManagers")}
            searchPlaceholder={tMatches("searchManagers")}
            emptyText={tMatches("noManagerFound")}
            onValueChange={(managerId) =>
              onChange({
                ...value,
                manager_id: managerId === "all" ? null : Number(managerId)
              })
            }
          />
        </Field>
      ) : null}
      {includeDate ? (
        <div className="grid grid-cols-2 gap-2">
          <Field label={tMatches("fromDate")}>
            <DatePicker
              allowClear
              ariaLabel={tMatches("fromDate")}
              value={value.date_from ?? ""}
              onChange={(date_from) => onChange({ ...value, date_from })}
            />
          </Field>
          <Field label={tMatches("toDate")}>
            <DatePicker
              allowClear
              ariaLabel={tMatches("toDate")}
              value={value.date_to ?? ""}
              onChange={(date_to) => onChange({ ...value, date_to })}
            />
          </Field>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <Field label={tMatches("minPlayers")}>
          <NumberInput
            value={value.min_players}
            onChange={(min_players) => onChange({ ...value, min_players })}
          />
        </Field>
        <Field label={tMatches("maxPlayers")}>
          <NumberInput
            value={value.max_players}
            onChange={(max_players) => onChange({ ...value, max_players })}
          />
        </Field>
      </div>
    </div>
  );
}

function NumberInput({
  value,
  onChange
}: {
  value?: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <Input
      type="number"
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
    />
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
