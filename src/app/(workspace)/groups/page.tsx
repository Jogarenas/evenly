import type { Metadata } from "next";
import { UsersRound } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { GroupCard } from "@/components/groups/group-card";
import { GroupActions, GroupDialog } from "@/components/groups/group-dialog";
import { listProjectGroups } from "@/lib/projects/server";
import { EmptyState } from "@/components/ui/surfaces";
export const metadata: Metadata = { title: "My groups" };
export default async function GroupsPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  const { invite } = await searchParams;
  const contexts = await listProjectGroups();
  return (
    <>
      <PageHeader
        eyebrow="YOUR PEOPLE, YOUR PROJECTS"
        title="Better, together."
        description="A home for every group project on your plate."
        actions={<GroupActions />}
      />
      {invite && (
        <div className="mb-5">
          <GroupDialog mode="join" initialInvite={invite} />
        </div>
      )}
      <div className="section-heading">
        <h2>
          My groups <span className="count-label">{contexts.length}</span>
        </h2>
        <span>Fall semester 2026</span>
      </div>
      <div className="groups-grid">
        {contexts.map((context) => (
          <GroupCard
            key={context.group.id}
            group={context.group}
            members={context.members}
            progress={context.progress}
          />
        ))}
        {!contexts.length && (
          <EmptyState
            title="Your next project starts here"
            description="You haven’t joined a group yet. Ask a teammate for access, or use the seeded local development group."
          />
        )}
      </div>
      <section className="new-group-banner">
        <span className="feature-icon tone-blue">
          <UsersRound size={26} />
        </span>
        <div>
          <h2>A new project on the horizon?</h2>
          <p>Bring your team together and give your work a little structure.</p>
        </div>
        <GroupDialog mode="create" />
      </section>
    </>
  );
}
