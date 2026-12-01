import { requireGroupContext } from "@/lib/projects/server";
import { createClient } from "@/lib/supabase/server";

import {
  Download,
  FileDown,
  Activity,
  CircleCheck,
  CalendarDays,
  ListChecks,
} from "lucide-react";

import { FeatureHeading } from "@/components/features/feature-heading";
import {
  GlassCard,
  DashboardCard,
  StatusBadge,
  EmptyState,
} from "@/components/ui/surfaces";
import { Avatar } from "@/components/ui/avatar";
import { PreviewAction } from "@/components/ui/preview-action";
import { TaskDetails } from "@/components/board/task-details";
import { formatDate } from "@/lib/dates";
export default async function ContributionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await requireGroupContext(id);
  const group = {
    ...project.group,
    memberIds: project.members.map((m) => m.id),
  };
  const getUser = (uid: string) =>
    project.members.find((m) => m.id === uid) ?? {
      id: uid,
      name: "Former teammate",
      initials: "?",
      color: "blue",
      email: "",
      skills: [],
      availability: 0,
    };
  const client = await createClient();
  const { data: records } = await client
    .from("contribution_log")
    .select("*")
    .eq("group_id", id)
    .eq("event_type", "completed");
  const contributions = (records ?? []).map((row) => ({
    id: row.id,
    groupId: row.group_id,
    userId: row.user_id,
    taskId: row.task_id,
    date: row.created_at.slice(0, 10),
    detail: `Completed “${project.tasks.find((t) => t.id === row.task_id)?.title ?? "a task"}”`,
  }));
  const tasks = project.tasks;
  const completed = tasks.filter((t) => t.status === "Done");
  const activity = contributions
    .filter((c) => c.groupId === id)
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <FeatureHeading
        title="Make the work visible."
        description="A shared record of the care, effort, and progress behind your project."
        actions={
          <>
            <PreviewAction variant="outline" size="sm">
              <FileDown size={15} />
              Export PDF
            </PreviewAction>
            <PreviewAction variant="outline" size="sm">
              <Download size={15} />
              Export CSV
            </PreviewAction>
          </>
        }
      />
      <div className="contribution-summary">
        <GlassCard>
          <span className="feature-icon tone-sage">
            <CircleCheck />
          </span>
          <div>
            <strong>{completed.length}</strong>
            <p>Tasks completed</p>
          </div>
        </GlassCard>
        <GlassCard>
          <span className="feature-icon tone-blue">
            <ListChecks />
          </span>
          <div>
            <strong>{tasks.length - completed.length}</strong>
            <p>Tasks in motion</p>
          </div>
        </GlassCard>
        <GlassCard>
          <span className="feature-icon tone-lavender">
            <Activity />
          </span>
          <div>
            <strong>{group.memberIds.length}</strong>
            <p>People moving it forward</p>
          </div>
        </GlassCard>
      </div>
      <div className="feature-grid">
        <GlassCard>
          <div className="card-heading">
            <h2>Every teammate, every contribution</h2>
          </div>
          <p className="section-description">
            Completed tasks tell part of the story. This record doesn’t rank or
            score your team.
          </p>
          {group.memberIds.map((uid) => {
            const user = getUser(uid);
            const done = completed.filter((t) => t.ownerId === uid);
            return (
              <div className="contributor" key={uid}>
                <div className="contributor-heading">
                  <Avatar user={user} />
                  <div>
                    <h3>{user.name}</h3>
                    <p>{user.skills.join(" · ")}</p>
                  </div>
                  <StatusBadge tone={done.length ? "sage" : "neutral"}>
                    {done.length} completed
                  </StatusBadge>
                </div>
                <div className="contributor-tasks">
                  {done.length ? (
                    done.map((task) => (
                      <TaskDetails
                        key={task.id}
                        task={task}
                        members={project.members}
                        className="completed-task"
                      >
                        <CircleCheck size={16} />
                        <span>{task.title}</span>
                        <time>
                          {task.dueDate
                            ? formatDate(task.dueDate)
                            : "No due date"}
                        </time>
                      </TaskDetails>
                    ))
                  ) : (
                    <p className="form-hint">
                      Work is in progress. Completed tasks will appear here.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </GlassCard>
        <DashboardCard title="The progress timeline" icon={Activity}>
          {activity.length ? (
            <div className="timeline">
              {activity.map((item) => (
                <div className="timeline-item" key={item.id}>
                  <span className="timeline-dot" />
                  <time>
                    <CalendarDays size={13} />
                    {formatDate(item.date, { month: "long", day: "numeric" })}
                  </time>
                  <div className="timeline-person">
                    <Avatar user={getUser(item.userId)} size="sm" />
                    <strong>{getUser(item.userId).name}</strong>
                  </div>
                  <p>{item.detail}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Your story starts here"
              description="Completed tasks will build your team’s contribution record."
            />
          )}
          <p className="form-hint mt-5">
            Sample completion history. Future records will capture work as it
            happens.
          </p>
        </DashboardCard>
      </div>
    </>
  );
}
