import type { Locale, Messages } from "@/i18n/config";

type Loader = () => Promise<{ default: Record<string, unknown> }>;
type MessageLoaders = Record<Locale, Record<string, Record<string, Loader>>>;

const messageLoaders = {
  fr: {
    common: {
      actions: () => import("./messages/fr/common/actions.json"),
      status: () => import("./messages/fr/common/status.json"),
      errors: () => import("./messages/fr/common/errors.json"),
      navigation: () => import("./messages/fr/common/navigation.json"),
      validation: () => import("./messages/fr/common/validation.json"),
    },
    auth: {
      login: () => import("./messages/fr/auth/login.json"),
      form: () => import("./messages/fr/auth/form.json"),
    },
    shell: {
      navigation: () => import("./messages/fr/shell/navigation.json"),
    },
    navigation: {
      page: () => import("./messages/fr/navigation/page.json"),
    },
    dashboard: {
      page: () => import("./messages/fr/dashboard/page.json"),
      cards: () => import("./messages/fr/dashboard/cards.json"),
      charts: () => import("./messages/fr/dashboard/charts.json"),
    },
    settings: {
      page: () => import("./messages/fr/settings/page.json"),
      users: () => import("./messages/fr/settings/users.json"),
      profile: () => import("./messages/fr/settings/profile.json"),
      preferences: () => import("./messages/fr/settings/preferences.json"),
    },
    table: {
      table: () => import("./messages/fr/table/table.json"),
    },
    importPage: {
      page: () => import("./messages/fr/importPage/page.json"),
    },
    users: {
      page: () => import("./messages/fr/users/page.json"),
      table: () => import("./messages/fr/users/table.json"),
      form: () => import("./messages/fr/users/form.json"),
      filters: () => import("./messages/fr/users/filters.json"),
      modals: () => import("./messages/fr/users/modals.json"),
      details: () => import("./messages/fr/users/details.json"),
    },
    matches: {
      page: () => import("./messages/fr/matches/page.json"),
      table: () => import("./messages/fr/matches/table.json"),
      form: () => import("./messages/fr/matches/form.json"),
      filters: () => import("./messages/fr/matches/filters.json"),
      modals: () => import("./messages/fr/matches/modals.json"),
      details: () => import("./messages/fr/matches/details.json"),
      attendance: () => import("./messages/fr/matches/attendance.json"),
      timeline: () => import("./messages/fr/matches/timeline.json"),
    },
    attendance: {
      page: () => import("./messages/fr/attendance/page.json"),
      confirm: () => import("./messages/fr/attendance/confirm.json"),
      qr: () => import("./messages/fr/attendance/qr.json"),
      status: () => import("./messages/fr/attendance/status.json"),
      modals: () => import("./messages/fr/attendance/modals.json"),
    },
    alerts: {
      page: () => import("./messages/fr/alerts/page.json"),
    },
    api: {
      validation: () => import("./messages/fr/api/validation.json"),
    },
  },
  en: {
    common: {
      actions: () => import("./messages/en/common/actions.json"),
      status: () => import("./messages/en/common/status.json"),
      errors: () => import("./messages/en/common/errors.json"),
      navigation: () => import("./messages/en/common/navigation.json"),
      validation: () => import("./messages/en/common/validation.json"),
    },
    auth: {
      login: () => import("./messages/en/auth/login.json"),
      form: () => import("./messages/en/auth/form.json"),
    },
    shell: {
      navigation: () => import("./messages/en/shell/navigation.json"),
    },
    navigation: {
      page: () => import("./messages/en/navigation/page.json"),
    },
    dashboard: {
      page: () => import("./messages/en/dashboard/page.json"),
      cards: () => import("./messages/en/dashboard/cards.json"),
      charts: () => import("./messages/en/dashboard/charts.json"),
    },
    settings: {
      page: () => import("./messages/en/settings/page.json"),
      users: () => import("./messages/en/settings/users.json"),
      profile: () => import("./messages/en/settings/profile.json"),
      preferences: () => import("./messages/en/settings/preferences.json"),
    },
    table: {
      table: () => import("./messages/en/table/table.json"),
    },
    importPage: {
      page: () => import("./messages/en/importPage/page.json"),
    },
    users: {
      page: () => import("./messages/en/users/page.json"),
      table: () => import("./messages/en/users/table.json"),
      form: () => import("./messages/en/users/form.json"),
      filters: () => import("./messages/en/users/filters.json"),
      modals: () => import("./messages/en/users/modals.json"),
      details: () => import("./messages/en/users/details.json"),
    },
    matches: {
      page: () => import("./messages/en/matches/page.json"),
      table: () => import("./messages/en/matches/table.json"),
      form: () => import("./messages/en/matches/form.json"),
      filters: () => import("./messages/en/matches/filters.json"),
      modals: () => import("./messages/en/matches/modals.json"),
      details: () => import("./messages/en/matches/details.json"),
      attendance: () => import("./messages/en/matches/attendance.json"),
      timeline: () => import("./messages/en/matches/timeline.json"),
    },
    attendance: {
      page: () => import("./messages/en/attendance/page.json"),
      confirm: () => import("./messages/en/attendance/confirm.json"),
      qr: () => import("./messages/en/attendance/qr.json"),
      status: () => import("./messages/en/attendance/status.json"),
      modals: () => import("./messages/en/attendance/modals.json"),
    },
    alerts: {
      page: () => import("./messages/en/alerts/page.json"),
    },
    api: {
      validation: () => import("./messages/en/api/validation.json"),
    },
  },
  ar: {
    common: {
      actions: () => import("./messages/ar/common/actions.json"),
      status: () => import("./messages/ar/common/status.json"),
      errors: () => import("./messages/ar/common/errors.json"),
      navigation: () => import("./messages/ar/common/navigation.json"),
      validation: () => import("./messages/ar/common/validation.json"),
    },
    auth: {
      login: () => import("./messages/ar/auth/login.json"),
      form: () => import("./messages/ar/auth/form.json"),
    },
    shell: {
      navigation: () => import("./messages/ar/shell/navigation.json"),
    },
    navigation: {
      page: () => import("./messages/ar/navigation/page.json"),
    },
    dashboard: {
      page: () => import("./messages/ar/dashboard/page.json"),
      cards: () => import("./messages/ar/dashboard/cards.json"),
      charts: () => import("./messages/ar/dashboard/charts.json"),
    },
    settings: {
      page: () => import("./messages/ar/settings/page.json"),
      users: () => import("./messages/ar/settings/users.json"),
      profile: () => import("./messages/ar/settings/profile.json"),
      preferences: () => import("./messages/ar/settings/preferences.json"),
    },
    table: {
      table: () => import("./messages/ar/table/table.json"),
    },
    importPage: {
      page: () => import("./messages/ar/importPage/page.json"),
    },
    users: {
      page: () => import("./messages/ar/users/page.json"),
      table: () => import("./messages/ar/users/table.json"),
      form: () => import("./messages/ar/users/form.json"),
      filters: () => import("./messages/ar/users/filters.json"),
      modals: () => import("./messages/ar/users/modals.json"),
      details: () => import("./messages/ar/users/details.json"),
    },
    matches: {
      page: () => import("./messages/ar/matches/page.json"),
      table: () => import("./messages/ar/matches/table.json"),
      form: () => import("./messages/ar/matches/form.json"),
      filters: () => import("./messages/ar/matches/filters.json"),
      modals: () => import("./messages/ar/matches/modals.json"),
      details: () => import("./messages/ar/matches/details.json"),
      attendance: () => import("./messages/ar/matches/attendance.json"),
      timeline: () => import("./messages/ar/matches/timeline.json"),
    },
    attendance: {
      page: () => import("./messages/ar/attendance/page.json"),
      confirm: () => import("./messages/ar/attendance/confirm.json"),
      qr: () => import("./messages/ar/attendance/qr.json"),
      status: () => import("./messages/ar/attendance/status.json"),
      modals: () => import("./messages/ar/attendance/modals.json"),
    },
    alerts: {
      page: () => import("./messages/ar/alerts/page.json"),
    },
    api: {
      validation: () => import("./messages/ar/api/validation.json"),
    },
  },
} satisfies MessageLoaders;

export async function loadMessages(locale: Locale): Promise<Messages> {
  const result: Messages = {};
  const localeLoaders: Record<string, Record<string, Loader>> = messageLoaders[locale];

  for (const [namespace, files] of Object.entries(localeLoaders)) {
    result[namespace] = {};

    for (const [fileName, loader] of Object.entries(files)) {
      const loadedMessages = await loader();
      (result[namespace] as Record<string, unknown>)[fileName] = loadedMessages.default;
    }
  }

  return result;
}

export { messageLoaders };
