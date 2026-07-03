import { Button } from "@/components/ui/button";

export function StateView({
  title,
  description,
  action
}: {
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="h-full p-8 text-center">
      <div className="text-sm font-semibold">{title}</div>
      {description ? <p className="mt-2 text-sm text-neutral-600">{description}</p> : null}
      {action ? (
        <Button className="mt-4" variant="secondary" onClick={action.onClick}>
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}
