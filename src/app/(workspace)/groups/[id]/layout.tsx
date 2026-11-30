import Link from "next/link";
import { ChevronRight, UserRoundPlus } from "lucide-react";
import { getGroupOr404 } from "@/lib/groups";
import { requireGroupContext } from "@/lib/projects/server";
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
  const group = await getGroupOr404(id);
  return { title: group.name };
}
export default async function GroupLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const group = await getGroupOr404(id);
  const { members } = await requireGroupContext(id);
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
          <p>{group.course}</p>
        </div>
        <div className="group-header-members">
          <AvatarGroup users={members} />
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
