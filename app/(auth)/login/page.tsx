import { redirect } from "next/navigation";

import { LoginForm } from "@/features/auth/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/lib/components/ui/card";
import { getSessionCookie } from "@/lib/server/session";
import { getFirstAccessibleHref } from "@/lib/utils/permissions";

export default async function LoginPage() {
  const session = await getSessionCookie();
  const destination = session ? getFirstAccessibleHref(session) : null;

  if (destination) {
    redirect(destination);
  }

  return (
    <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="hidden rounded-[2rem] border border-border/80 bg-surface p-8 shadow-panel lg:flex lg:flex-col lg:justify-between">
        <div className="space-y-4">
          <p className="text-sm font-medium text-accent">Rogo partner platform</p>
          <h1 className="max-w-md text-4xl font-semibold tracking-tight text-foreground">
            Operational clarity for every partner workspace.
          </h1>
          <p className="max-w-lg text-base leading-7 text-muted-foreground">
            A clean reference dashboard shell for managing organizations, projects, products, users, and permissions with the existing cookie-backed session model.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="bg-surface-subtle/70 shadow-none">
            <CardHeader className="px-5 pb-2 pt-5">
              <CardTitle className="text-base">Permission-aware navigation</CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5 text-sm leading-6 text-muted-foreground">
              Sidebar sections automatically reflect the action strings already present in the partner session.
            </CardContent>
          </Card>
          <Card className="bg-surface-subtle/70 shadow-none">
            <CardHeader className="px-5 pb-2 pt-5">
              <CardTitle className="text-base">API-ready shells</CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5 text-sm leading-6 text-muted-foreground">
              Route wrappers and table scaffolding are in place so feature logic can land without layout churn.
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex items-center justify-center">
        <LoginForm />
      </div>
    </div>
  );
}
