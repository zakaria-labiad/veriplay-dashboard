"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LogIn } from "lucide-react";

import { authApi } from "@/api/auth/auth.api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { roleHomeRoutes } from "@/constants/routes";
import { notifyAlert } from "@/lib/alerts";
import { reportMonitoringError } from "@/lib/monitoring";
import { useTranslations } from "@/providers/i18n-provider";

export function LoginPage() {
  const router = useRouter();
  const t = useTranslations("auth");
  const [email, setEmail] = useState("admin@veriplay.ma");
  const [password, setPassword] = useState("Admin12345!");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await authApi.login(email, password);
      const user = await authApi.me();
      router.push(roleHomeRoutes[user.role.name]);
    } catch (loginError) {
      const message = loginError instanceof Error ? loginError.message : t("loginFailed");
      setError(message);
      notifyAlert({ title: t("loginFailed"), description: message, variant: "error" });
      reportMonitoringError(loginError, { source: "login" });
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-neutral-50 p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <p className="mt-1 text-sm text-neutral-600">{t("subtitle")}</p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={submit}>
            <div className="space-y-2">
              <Label htmlFor="email">{t("email")}</Label>
              <Input id="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t("password")}</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            {error ? <div className="text-sm text-danger-700">{error}</div> : null}
            <Button className="w-full" disabled={submitting}>
              {submitting ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              {submitting ? t("signingIn") : t("signIn")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
