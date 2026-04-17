import { redirect } from "next/navigation";

import { Card, CardBody } from "@/components/ui/card";
import { getSession } from "@/lib/session";

import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const session = await getSession();
  if (session?.adminId) {
    redirect("/dashboard");
  }

  return (
    <Card className="w-full max-w-md">
      <CardBody className="flex flex-col gap-8 px-10 py-12">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-[var(--color-foreground-muted)]">
            <span
              aria-hidden
              className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--color-accent)]"
            />
            <span className="font-display text-lg tracking-tight text-[var(--color-foreground)]">
              SubTrack
            </span>
          </div>
          <h1 className="font-display text-3xl leading-tight tracking-tight">
            Welcome back.
          </h1>
          <p className="text-sm text-[var(--color-foreground-muted)]">
            Sign in to manage client subscriptions and payments.
          </p>
        </div>

        <LoginForm />
      </CardBody>
    </Card>
  );
}
