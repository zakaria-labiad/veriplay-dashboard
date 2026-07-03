import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useTranslations } from "@/providers/i18n-provider";

export function UserFilters({
  value,
  onChange
}: {
  value: boolean | null;
  onChange: (value: boolean | null) => void;
}) {
  const tCommon = useTranslations("common");

  return (
    <div className="space-y-1.5">
      <Label>{tCommon("status")}</Label>
      <Select
        value={value === null ? "all" : String(value)}
        onValueChange={(nextValue) => onChange(nextValue === "all" ? null : nextValue === "true")}
      >
        <SelectTrigger>
          <SelectValue placeholder={tCommon("allStatuses")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{tCommon("allStatuses")}</SelectItem>
          <SelectItem value="true">{tCommon("active")}</SelectItem>
          <SelectItem value="false">{tCommon("inactive")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
