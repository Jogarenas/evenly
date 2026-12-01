import { requireGroupContext } from "@/lib/projects/server";
import { createClient } from "@/lib/supabase/server";
import { CircleCheck, History, Clock3, MessageCircle } from "lucide-react";

import { FeatureHeading } from "@/components/features/feature-heading";
import {
  GlassCard,
  DashboardCard,
  StatusBadge,
} from "@/components/ui/surfaces";
import { Avatar } from "@/components/ui/avatar";
import { CheckInForm } from "@/components/groups/check-in-form";
import { currentWeekStart } from "@/lib/projects/mutations";

import { formatDate } from "@/lib/dates";
export default async function CheckInsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await requireGroupContext(id);
  const currentUser = context.members.find((m) => m.id === context.userId)!;
  const getUser = (uid: string) => context.members.find((m) => m.id === uid)!;
  const getGroupTasks = () => context.tasks;
  const db = await createClient();
  const { data: rows } = await db
    .from("check_ins")
    .select("*")
    .eq("group_id", id)
    .order("week_start", { ascending: false });
  const checkIns = (rows ?? []).map((row) => ({
    id: row.id,
    groupId: row.group_id,
    userId: row.user_id,
    date: row.week_start,
    completed: row.done ?? "",
    next: row.next ?? "",
    blockers: row.blocked ?? "",
  }));
  const previous = checkIns.filter((c) => c.groupId === id);
  const weekStart = currentWeekStart();
  const currentCheckIn = previous.find(
    (c) => c.userId === context.userId && c.date === weekStart,
  );
  const stalled = getGroupTasks().find((t) => t.status === "In Progress");
  return (
    <>
      <FeatureHeading
        title="A small pause. A clearer path."
        description="Share where you are, what’s next, and where a teammate could help."
      />
      <div className="feature-grid">
        <GlassCard>
          <div className="card-heading">
            <h2>
              <CircleCheck size={18} />
              Your weekly check-in
            </h2>
            <StatusBadge tone={currentCheckIn ? "sage" : "peach"}>
              {currentCheckIn ? "Shared this week" : "Not submitted"}
            </StatusBadge>
          </div>
          <div className="check-in-intro">
            <Avatar user={currentUser} />
            <div>
              <strong>A few words is all it takes, Alex.</strong>
              <p>Week of {weekStart} · About 2 minutes</p>
            </div>
          </div>
          <CheckInForm groupId={id} initial={currentCheckIn} />
        </GlassCard>
        <div className="feature-stack">
          {stalled && (
            <GlassCard className="gentle-nudge">
              <div className="card-heading">
                <h2>
                  <Clock3 size={18} />A gentle heads-up
                </h2>
                <StatusBadge tone="neutral">Sample</StatusBadge>
              </div>
              <h3>{stalled.title}</h3>
              <p>
                This task hasn’t had an update in a few days. A quick note could
                help everyone stay in sync.
              </p>
              <span className="form-hint">
                Preview of a future stalled-task reminder.
              </span>
            </GlassCard>
          )}
          <DashboardCard title="Around the team" icon={History}>
            {previous.map((checkin) => (
              <article className="check-in-history" key={checkin.id}>
                <div>
                  <Avatar user={getUser(checkin.userId)} size="sm" />
                  <span>
                    <strong>{getUser(checkin.userId).name}</strong>
                    <small>
                      {formatDate(checkin.date, {
                        month: "long",
                        day: "numeric",
                      })}
                    </small>
                  </span>
                  <MessageCircle size={16} />
                </div>
                <dl>
                  <dt>Done</dt>
                  <dd>{checkin.completed}</dd>
                  <dt>Next</dt>
                  <dd>{checkin.next}</dd>
                  <dt>Blocked</dt>
                  <dd>{checkin.blockers}</dd>
                </dl>
              </article>
            ))}
          </DashboardCard>
        </div>
      </div>
    </>
  );
}
