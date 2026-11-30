import { getGroupOr404 } from "@/lib/groups";
import { requireGroupContext } from "@/lib/projects/server";
import { getAllocationState } from "@/lib/allocation/server";
import { AllocationWorkspace } from "@/components/allocation/allocation-workspace";
export default async function AllocationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getGroupOr404(id);
  const [context, state] = await Promise.all([
    requireGroupContext(id),
    getAllocationState(id),
  ]);
  return (
    <AllocationWorkspace
      groupId={id}
      userId={context.userId}
      members={context.members}
      initialState={state}
    />
  );
}
