"use client";

import { DetailPageHeader } from "@/components/shared/DetailPageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslations } from "@/providers/i18n-provider";

export function MatchDetailsPageSkeleton() {
  const tCommon = useTranslations("common");
  const tMatches = useTranslations("matches");

  return (
    <div className="space-y-3" role="status" aria-label={tMatches("details.loading")}>
      <DetailPageHeader
        title={tMatches("details.loadingMatch")}
        facts={[
          { label: tCommon("date"), value: <Skeleton className="h-4 w-20" /> },
          { label: tMatches("time"), value: <Skeleton className="h-4 w-28" /> },
          { label: tMatches("players"), value: <Skeleton className="h-4 w-8" /> }
        ]}
        actions={<Skeleton className="h-9 w-9 rounded-md" />}
      />
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-24 rounded-md" />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index}>
              <CardHeader>
                <CardTitle>
                  <Skeleton className="h-4 w-24" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Skeleton className="h-7 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <span className="sr-only">{tMatches("details.loading")}</span>
    </div>
  );
}
