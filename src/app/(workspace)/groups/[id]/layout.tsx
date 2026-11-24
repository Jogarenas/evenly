import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, UserRoundPlus } from "lucide-react";
import { groups, getCourse, getUser } from "@/mocks/data";
import { AvatarGroup } from "@/components/ui/avatar";
import { GroupIcon } from "@/components/groups/group-card";
import { GroupNav } from "@/components/groups/group-nav";
import { PreviewAction } from "@/components/ui/preview-action";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const group = groups.find((g) => g.id === id);
  return { title: group?.name ?? "Group not found" };
}
export default async function GroupLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const group = groups.find((g) => g.id === id);
  if (!group) notFound();
  const course = getCourse(group);
  return (
    <>
      <div className="breadcrumbs">
        <Link href="/groups">My groups</Link>
        <ChevronRight size={13} />
        <span>{group.name}</span>
      </div>
      <header className="group-page-header">
        <GroupIcon group={group} />
        <div>
          <h1>{group.name}</h1>
          <p>
            {course.code} <span>·</span> {course.name}
          </p>
        </div>
        <div className="group-header-members">
          <AvatarGroup users={group.memberIds.map(getUser)} />
          <PreviewAction variant="outline" size="sm">
            <UserRoundPlus size={16} />
            Invite
          </PreviewAction>
        </div>
      </header>
      <GroupNav id={id} />
      {children}
    </>
  );
}
