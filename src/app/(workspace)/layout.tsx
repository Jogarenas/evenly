import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/lib/auth";
import { listProjectGroups } from "@/lib/projects/server";
export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, groups] = await Promise.all([
    getCurrentUser(),
    listProjectGroups(),
  ]);
  return (
    <AppShell
      user={user}
      groups={groups.map((c) => ({ id: c.group.id, name: c.group.name }))}
    >
      {children}
    </AppShell>
  );
}
