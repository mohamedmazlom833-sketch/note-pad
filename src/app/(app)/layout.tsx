import { getCurrentUser } from "@/lib/local-user";
import { getSettings } from "@/lib/data/settings";
import { UserProvider } from "@/components/providers/UserProvider";
import { AppShell } from "@/components/layout/AppShell";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  const settings = getSettings(user.id);

  return (
    <UserProvider initialUser={user} initialSettings={settings}>
      <AppShell>{children}</AppShell>
    </UserProvider>
  );
}
