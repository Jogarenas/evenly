import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { previewGroups, previewUser, previewMilestones } from "@/mocks/preview";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Temporary dashboard preview",
  robots: { index: false, follow: false },
};

export default function PreviewPage() {
  return (
    <AppShell
      user={previewUser}
      groups={previewGroups.map((c) => ({
        id: c.group.id,
        name: c.group.name,
      }))}
      preview
    >
      <p className="form-hint mb-5" role="note">
        Temporary development preview · Sample data only. This shortcut will be
        removed later.{" "}
        <Link href="/login" className="text-link">
          Sign in to your workspace
        </Link>
      </p>
      <DashboardView
        contexts={previewGroups}
        user={previewUser}
        milestones={previewMilestones}
      />
    </AppShell>
  );
}
