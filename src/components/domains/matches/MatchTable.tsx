"use client";

import Link from "next/link";
import { CalendarX, Eye, MoreVertical, Pencil, Trash2, type LucideIcon } from "lucide-react";

import { matchesApi } from "@/api/matches/matches.api";
import { MatchStatusBadge } from "@/components/domains/matches/MatchStatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { SortableHeader, type SortState } from "@/components/shared/SortableHeader";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { useCurrentMinute } from "@/hooks/useCurrentMinute";
import { Table, Td, Th } from "@/components/ui/table";
import { useTranslations } from "@/providers/i18n-provider";
import type { Match, MatchSortField } from "@/types/matches.types";
import { formatDate, formatMatchTime } from "@/utils/date";
import { getMatchStatus } from "@/utils/matchStatus";

export function MatchTable({
  matches,
  basePath,
  emptyTitle,
  emptyDescription,
  emptyAction,
  emptyIcon = CalendarX,
  onEdit,
  onDeleted,
  sort,
  onSortChange
}: {
  matches: Match[];
  basePath: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: { label: string; onClick: () => void };
  emptyIcon?: LucideIcon;
  onEdit?: (match: Match) => void;
  onDeleted?: () => void;
  sort?: SortState<MatchSortField>;
  onSortChange?: (sort: SortState<MatchSortField>) => void;
}) {
  const now = useCurrentMinute();
  const tCommon = useTranslations("common");
  const tMatches = useTranslations("matches");
  const resolvedEmptyTitle = emptyTitle ?? tMatches("noneFound");

  if (matches.length === 0) {
    return (
      <EmptyState
        title={resolvedEmptyTitle}
        description={emptyDescription}
        action={emptyAction}
        icon={emptyIcon}
      />
    );
  }

  const hasMultipleActions = Boolean(onEdit || onDeleted);

  return (
    <Table className="table-fixed">
      <colgroup>
        <col className="w-[22%]" />
        <col className="w-[25%]" />
        <col className="w-[23%]" />
        <col className="w-[10%]" />
        <col className="w-[14%]" />
        <col className="w-12" />
      </colgroup>
      <thead>
        <tr>
          <SortableHeader
            label={tMatches("opponent")}
            field="opponent"
            sort={sort ?? null}
            onSortChange={onSortChange}
          />
          <SortableHeader
            label={tMatches("dateAndTime")}
            field="date"
            sort={sort ?? null}
            onSortChange={onSortChange}
          />
          <SortableHeader
            label={tMatches("manager")}
            field="manager"
            sort={sort ?? null}
            onSortChange={onSortChange}
          />
          <SortableHeader
            label={tMatches("players")}
            field="players"
            sort={sort ?? null}
            onSortChange={onSortChange}
          />
          <SortableHeader
            label={tMatches("status")}
            field="status"
            sort={sort ?? null}
            onSortChange={onSortChange}
          />
          <Th></Th>
        </tr>
      </thead>
      <tbody>
        {matches.map((match) => {
          const status = getMatchStatus(match, now);
          const isPlayed = status === "Played";

          return (
            <tr key={match.id}>
              <Td className="truncate font-medium">{match.opponent}</Td>
              <Td className="truncate">
                {formatDate(match.date)} {formatMatchTime(match.start_time)} -{" "}
                {formatMatchTime(match.end_time)}
              </Td>
              <Td className="truncate">{match.manager?.full_name ?? tCommon("unassigned")}</Td>
              <Td className="truncate">{match.players.length}</Td>
              <Td>
                <MatchStatusBadge status={status} />
              </Td>
              <Td className="w-12 px-2 text-right">
                {hasMultipleActions ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-neutral-500 hover:text-primary-700"
                        aria-label={tMatches("openActions")}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-40">
                      <DropdownMenuItem asChild>
                        <Link href={`${basePath}/${match.id}`}>
                          <Eye className="h-4 w-4" />
                          {tCommon("details")}
                        </Link>
                      </DropdownMenuItem>
                      {onEdit ? (
                        <DropdownMenuItem disabled={isPlayed} onSelect={() => onEdit(match)}>
                          <Pencil className="h-4 w-4" />
                          {tCommon("edit")}
                        </DropdownMenuItem>
                      ) : null}
                      {onDeleted ? (
                        <DropdownMenuItem
                          className="text-danger-700 focus:bg-danger-50 focus:text-danger-700"
                          disabled={isPlayed}
                          onSelect={() => {
                            void (async () => {
                              await matchesApi.delete(match.id);
                              onDeleted();
                            })();
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                          {tCommon("delete")}
                        </DropdownMenuItem>
                      ) : null}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Button asChild size="icon" variant="ghost" aria-label={tMatches("viewDetails")}>
                    <Link href={`${basePath}/${match.id}`}>
                      <Eye className="h-4 w-4" />
                    </Link>
                  </Button>
                )}
              </Td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
