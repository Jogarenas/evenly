import type { Metadata } from "next";
import { UsersRound } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { GroupCard } from "@/components/groups/group-card";
import { GroupActions, GroupDialog } from "@/components/groups/group-dialog";
import { groups } from "@/mocks/data";
export const metadata: Metadata = { title: "My groups" };
export default function GroupsPage() {
  return (
    <>
      <PageHeader
        eyebrow="YOUR PEOPLE, YOUR PROJECTS"
        title="Better, together."
        description="A home for every group project on your plate."
        actions={<GroupActions />}
      />
      <div className="section-heading">
        <h2>
          My groups <span className="count-label">{groups.length}</span>
        </h2>
        <span>Fall semester 2026</span>
      </div>
      <div className="groups-grid">
        {groups.map((group) => (
          <GroupCard key={group.id} group={group} />
        ))}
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
