import { AppShell } from "@/components/app-shell";
import { getAdmin } from "@/lib/dal";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getAdmin();

  return <AppShell admin={admin}>{children}</AppShell>;
}
