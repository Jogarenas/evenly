import { requireGroupContext } from "@/lib/projects/server";
import { getGroupOr404 } from "@/lib/groups";
import { Board } from "@/components/board/board";
import { FeatureHeading } from "@/components/features/feature-heading";
export default async function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getGroupOr404(id);
  const context = await requireGroupContext(id);
  return (
    <>
      <FeatureHeading
        title="Small steps. Shared progress."
        description="Reviewed tasks from your team’s assignments and meetings appear here."
      />
      <Board groupId={id} tasks={context.tasks} members={context.members} />
    </>
  );
}
