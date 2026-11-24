import { getGroupOr404 } from "@/lib/groups";
import {
  Download,
  FileDown,
  Activity,
  CircleCheck,
  CalendarDays,
  ListChecks,
} from "lucide-react";
import { getUser, getGroupTasks, contributions } from "@/mocks/data";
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
  const group = getGroupOr404(id);
  const tasks = getGroupTasks(id);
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
                        className="completed-task"
                      >
                        <CircleCheck size={16} />
                        <span>{task.title}</span>
                        <time>{formatDate(task.dueDate)}</time>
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
