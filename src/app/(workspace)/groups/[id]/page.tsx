import { getGroupOr404 } from "@/lib/groups";
import Link from "next/link";
import {
  CalendarDays,
  Flag,
  Activity,
  UsersRound,
  FileText,
  Columns3,
  CircleCheck,
  NotebookPen,
} from "lucide-react";
import {
  getGroupTasks,
  getProgress,
  getUser,
  milestones,
  contributions,
} from "@/mocks/data";
import {
  GlassCard,
  DashboardCard,
  ProgressBar,
  StatusBadge,
  EmptyState,
} from "@/components/ui/surfaces";
import { Avatar } from "@/components/ui/avatar";
import { MilestoneCard } from "@/components/groups/milestone-card";
import { formatDate } from "@/lib/dates";
export default async function GroupOverview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const group = getGroupOr404(id);
  const tasks = getGroupTasks(id);
  const activity = contributions
    .filter((c) => c.groupId === id)
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <div className="feature-heading">
        <div>
          <h2>The big picture.</h2>
          <p>A shared view of where you are and where you’re headed.</p>
        </div>
        <StatusBadge tone="sage">In motion</StatusBadge>
      </div>
      <div className="feature-grid">
        <div className="feature-stack">
          <GlassCard>
            <div className="card-heading">
              <h2>
                <FileText size={18} />
                About this project
              </h2>
              <span className="course-code">FALL 2026</span>
            </div>
            <p className="project-description">{group.description}</p>
            <div className="project-stats">
              <div>
                <span>
                  <CalendarDays size={15} />
                  Project deadline
                </span>
                <strong>
                  {formatDate(group.deadline, {
                    month: "long",
                    day: "numeric",
                  })}
                </strong>
              </div>
              <div>
                <span>
                  <CircleCheck size={15} />
                  Tasks completed
                </span>
                <strong>
                  {tasks.filter((t) => t.status === "Done").length}{" "}
                  <small>of {tasks.length}</small>
                </strong>
              </div>
            </div>
            <div className="progress-label">
              <span>Overall progress</span>
              <strong>{getProgress(id)}%</strong>
            </div>
            <ProgressBar
              value={getProgress(id)}
              label="Overall project progress"
              tone={group.color}
            />
          </GlassCard>
          <DashboardCard title="Upcoming milestones" icon={Flag}>
            {milestones
              .filter((m) => m.groupId === id)
              .map((m) => (
                <MilestoneCard key={m.id} milestone={m} />
              ))}
          </DashboardCard>
          <DashboardCard title="Recent activity" icon={Activity}>
            {activity.length ? (
              activity.map((item) => (
                <div className="activity-row" key={item.id}>
                  <Avatar user={getUser(item.userId)} size="sm" />
                  <div>
                    <h3>{getUser(item.userId).name}</h3>
                    <p>{item.detail}</p>
                  </div>
                  <time>{formatDate(item.date)}</time>
                </div>
              ))
            ) : (
              <EmptyState
                title="A fresh start"
                description="Completed work will appear here."
              />
            )}
          </DashboardCard>
        </div>
        <div className="feature-stack">
          <DashboardCard title="Your team" icon={UsersRound}>
            {group.memberIds.map((id) => {
              const user = getUser(id);
              return (
                <div className="member-row" key={id}>
                  <Avatar user={user} />
                  <div>
                    <h3>
                      {user.name}
                      {id === "alex" && <small> (you)</small>}
                    </h3>
                    <p>{user.skills.join(" · ")}</p>
                  </div>
                </div>
              );
            })}
          </DashboardCard>
          <GlassCard>
            <div className="card-heading">
              <h2>Pick up where you left off</h2>
            </div>
            <div className="quick-links">
              {[
                {
                  name: "Assignment & rubric",
                  route: "assignment",
                  icon: FileText,
                  description: "Start with a clear plan",
                },
                {
                  name: "Task board",
                  route: "board",
                  icon: Columns3,
                  description: "One step at a time",
                },
                {
                  name: "Meeting notes",
                  route: "meetings",
                  icon: NotebookPen,
                  description: "Keep everyone in the loop",
                },
              ].map((item) => (
                <Link
                  key={item.route}
                  href={`/groups/${group.id}/${item.route}`}
                >
                  <span className="feature-icon tone-blue">
                    <item.icon size={19} />
                  </span>
                  <span>
                    <strong>{item.name}</strong>
                    <small>{item.description}</small>
                  </span>
                </Link>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>
    </>
  );
}
