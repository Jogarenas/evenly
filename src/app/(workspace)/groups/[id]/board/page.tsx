import { getGroupOr404 } from "@/lib/groups";
import { getGroupTasks, getUser } from "@/mocks/data";
import { Board } from "@/components/board/board";
import { FeatureHeading } from "@/components/features/feature-heading";
export default async function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const group = getGroupOr404(id);
  return (
    <>
      <FeatureHeading
        title="Small steps. Shared progress."
        description="A little clarity on who’s doing what, and what comes next."
      />
      <Board tasks={getGroupTasks(id)} members={group.memberIds.map(getUser)} />
    </>
  );
}
