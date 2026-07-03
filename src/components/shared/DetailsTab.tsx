import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";

export type DetailItem = {
  label: string;
  value: ReactNode;
};

export function DetailsTab({ details }: { details: DetailItem[] }) {
  return (
    <Card>
      <CardContent className="p-4">
        <dl className="grid gap-3 text-[13px] md:grid-cols-2">
          {details.map((detail) => (
            <div key={detail.label}>
              <dt className="text-neutral-600">{detail.label}</dt>
              <dd className="font-medium">{detail.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
