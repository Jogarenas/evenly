import { getGroupOr404 } from "@/lib/groups";
import { requireGroupContext } from "@/lib/projects/server";
import { listMeetings } from "@/lib/meetings/server";
import { FeatureHeading } from "@/components/features/feature-heading";
import { MeetingWorkspace } from "@/components/meetings/meeting-workspace";
export default async function MeetingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getGroupOr404(id);
  const context = await requireGroupContext(id);
  const { meetings } = await listMeetings(id);
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return (
    <>
      <FeatureHeading
        title="Good conversations, clear next steps."
        description="Keep the important bits. Give every action a little direction."
      />
      <MeetingWorkspace
        context={context}
        initialMeetings={meetings}
        today={today}
      />
    </>
  );
}
