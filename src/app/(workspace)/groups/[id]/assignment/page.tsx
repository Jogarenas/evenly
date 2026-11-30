import { getGroupOr404 } from "@/lib/groups";
import { requireGroupContext } from "@/lib/projects/server";
import {
  getLatestAssignmentDraft,
  getAssignmentMilestones,
} from "@/lib/assignment/server";
import { FeatureHeading } from "@/components/features/feature-heading";
import { AssignmentIntake } from "@/components/assignment/assignment-intake";
export default async function AssignmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getGroupOr404(id);
  const [context, draft, milestones] = await Promise.all([
    requireGroupContext(id),
    getLatestAssignmentDraft(id),
    getAssignmentMilestones(id),
  ]);
  return (
    <>
      <FeatureHeading
        title="From a big brief to a clear plan."
        description="Bring the assignment. Find a manageable place to start."
      />
      <AssignmentIntake
        context={context}
        initialDraft={draft}
        savedMilestones={milestones}
      />
    </>
  );
}
