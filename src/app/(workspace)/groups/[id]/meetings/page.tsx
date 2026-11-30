import { getGroupOr404 } from "@/lib/groups";
import { EmptyState, GlassCard } from "@/components/ui/surfaces";
export default async function FeaturePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getGroupOr404(id);
  return (
    <GlassCard>
      <EmptyState
        title="Meeting action items"
        description="Your group is connected. This feature is being connected to the saved workspace."
      />
    </GlassCard>
  );
}
