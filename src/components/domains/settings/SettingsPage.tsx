"use client";

import { Fragment } from "react";
import { useTranslations } from "@/providers/i18n-provider";
import Link from "next/link";
import { Users, LucideIcon } from "lucide-react";

import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { Card } from "@/components/ui/card";
import { AppShell } from "@/components/layout/AppShell";
import Title from "@/components/shared/Title";
import { LoadingView } from "@/components/shared/LoadingView";
import { routes } from "@/constants/routes";

type SettingCard = {
  labelKey?: string;
  descriptionKey?: string;
  route: string;
  icon: LucideIcon;
};

type SettingSection = {
  id: string;
  titleKey: string;
  descriptionKey?: string;
  cards: SettingCard[];
};

const settingSections: SettingSection[] = [
  {
    id: "general",
    titleKey: "sections.general",
    cards: [
      {
        labelKey: "cards.users.title",
        descriptionKey: "cards.users.description",
        route: routes.settingsUsers,
        icon: Users
      }
    ]
  }
];

export function SettingsPage() {
  const current = useCurrentUser("Admin");
  const t = useTranslations("settings.root");

  if (current.loading || !current.user) {
    return <LoadingView />;
  }

  return (
    <AppShell role="Admin" user={current.user}>
      <div className="space-y-3">
        <Title title={t("title")} />

        {settingSections.map((section) => (
          <Fragment key={section.id}>
            <section className="space-y-3">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold tracking-tight">{t(section.titleKey)}</h2>
                {section.descriptionKey && (
                  <p className="text-sm text-muted-foreground">{t(section.descriptionKey)}</p>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {section.cards.map((card) => {
                  const IconComponent = card.icon;
                  const label = card.labelKey ? t(card.labelKey) : "";
                  const description = card.descriptionKey ? t(card.descriptionKey) : "";

                  return (
                    <Link key={card.route} href={card.route} className="block h-full group">
                      <Card className="h-full transition-all duration-200 hover:shadow-md hover:border-primary/20 bg-card border-muted-foreground/10 space-y-2 p-3">
                        <div className="flex items-center gap-2">
                          <div className="w-fit rounded-md bg-muted text-muted-foreground group-hover:bg-primary/5 group-hover:text-primary transition-colors">
                            <IconComponent className="size-5" />
                          </div>
                          <h3 className="text-sm font-medium leading-none">{label}</h3>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 px-0.5">
                          {description}
                        </p>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </section>
          </Fragment>
        ))}
      </div>
    </AppShell>
  );
}
