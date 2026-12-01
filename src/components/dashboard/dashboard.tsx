import Link from "next/link";
import {
  UsersRound,
  ListTodo,
  CloudSun,
  CalendarDays,
  ChartNoAxesCombined,
  CircleCheck,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { GroupActions } from "@/components/groups/group-dialog";
import { GroupCard } from "@/components/groups/group-card";
import { WorkloadBar } from "@/components/groups/workload-bar";
import {
  DashboardCard,
  EmptyState,
  StatusBadge,
} from "@/components/ui/surfaces";
import { TaskDetails } from "@/components/board/task-details";
import { Button } from "@/components/ui/button";
import { listProjectGroups } from "@/lib/projects/server";
import { getCurrentUser } from "@/lib/auth";
import { getAssignmentMilestones } from "@/lib/assignment/server";
import { MilestoneCard } from "@/components/groups/milestone-card";
import { todayLabel, formatDate } from "@/lib/dates";
export async function Dashboard() {
  const [contexts, user] = await Promise.all([
    listProjectGroups(),
    getCurrentUser(),
  ]);
  const milestones = (
    await Promise.all(contexts.map((c) => getAssignmentMilestones(c.group.id)))
  )
    .flat()
    .filter((m) => !m.complete)
    .sort((a, b) => a.date.localeCompare(b.date));
  const myTasks = contexts.flatMap((c) =>
    c.tasks
      .filter((t) => t.ownerId === user.id && t.status !== "Done")
      .map((task) => ({ task, context: c })),
  );
  const first = contexts[0];
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => dateParts.find((p) => p.type === type)!.value;
  const today = `${part("year")}-${part("month")}-${part("day")}`;
  const monday = new Date(`${today}T12:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
  const deadlines = contexts
    .filter((c) => c.group.deadline)
    .sort((a, b) => a.group.deadline!.localeCompare(b.group.deadline!));
  const completed = contexts.reduce(
    (n, c) =>
      n +
      c.tasks.filter((t) => t.ownerId === user.id && t.status === "Done")
        .length,
    0,
  );
  return (
    <>
      <PageHeader
        eyebrow={todayLabel()}
        title={`A little more together, ${user.name.split(" ")[0]}.`}
        description="Your projects, your people, and a clear path to what’s next."
        actions={<GroupActions />}
      />
      <div className="dashboard-overview">
        <span>
          <CloudSun size={20} />
          Room to focus. Space to grow.
        </span>
        <div>
          <span>
            <UsersRound size={15} />
            {contexts.length} active groups
          </span>
          <span>
            <ListTodo size={15} />
            {myTasks.length} tasks on your radar
          </span>
        </div>
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-left">
          <DashboardCard title="My groups" icon={UsersRound} href="/groups">
            <div
              className="dashboard-groups"
              style={
                contexts.length === 1
                  ? { gridTemplateColumns: "1fr" }
                  : undefined
              }
            >
              {contexts.slice(0, 2).map((c) => (
                <GroupCard
                  key={c.group.id}
                  group={c.group}
                  members={c.members}
                  progress={c.progress}
                  compact
                />
              ))}
            </div>
            {!contexts.length && (
              <EmptyState
                title="A fresh start"
                description="Your groups will appear here once you join a project."
              />
            )}
          </DashboardCard>
          <DashboardCard
            title="My tasks"
            icon={ListTodo}
            href={first ? `/groups/${first.group.id}/board` : "/groups"}
            linkLabel="Open board"
          >
            <div className="task-list-heading">
              <span>One step at a time.</span>
              <span>{myTasks.length} open</span>
            </div>
            {myTasks.map(({ task, context }) => (
              <TaskDetails
                key={task.id}
                task={task}
                members={context.members}
                className="dashboard-task"
              >
                <span className="task-check" />
                <div className="dashboard-task-name">
                  <h3>{task.title}</h3>
                  <span>{context.group.name}</span>
                </div>
                <div className="dashboard-task-meta">
                  <StatusBadge>{task.priority}</StatusBadge>
                  <span>
                    {task.dueDate ? formatDate(task.dueDate) : "No due date"}
                  </span>
                </div>
              </TaskDetails>
            ))}
            {!myTasks.length && (
              <EmptyState
                title="Room to breathe"
                description="Tasks assigned to you will appear here."
              />
            )}
            <div className="card-footnote">
              <CircleCheck size={15} />
              {completed} tasks completed so far. Keep finding your rhythm.
            </div>
          </DashboardCard>
          {first && (
            <section className="weekly-card">
              <span className="weekly-icon">
                <CircleCheck size={27} />
              </span>
              <div>
                <h2>A moment to check in.</h2>
                <p>You’ve made progress. Share a little with your team.</p>
                <span className="weekly-summary">
                  {completed} completed · {myTasks.length} on your radar
                </span>
              </div>
              <Button asChild size="sm">
                <Link href={`/groups/${first.group.id}/check-ins`}>
                  View check-ins
                </Link>
              </Button>
            </section>
          )}
        </div>
        <div className="dashboard-right">
          <DashboardCard title="Coming up" icon={CalendarDays}>
            <div className="calendar-month">
              <strong>
                {formatDate(today, { month: "long", year: "numeric" })}
              </strong>
              <span>This week</span>
            </div>
            <div className="week-calendar" aria-label="Current week">
              {days.map((day, i) => (
                <div
                  key={day}
                  className={`calendar-day ${day === today ? "selected" : ""}`}
                >
                  <span>{["M", "T", "W", "T", "F", "S", "S"][i]}</span>
                  <strong>{Number(day.slice(-2))}</strong>
                  <span
                    className={
                      deadlines.some((c) => c.group.deadline === day)
                        ? "calendar-event"
                        : "calendar-no-event"
                    }
                  />
                </div>
              ))}
            </div>
            <div className="milestone-list">
              {milestones.slice(0, 3).map((m) => (
                <Link key={m.id} href={`/groups/${m.groupId}/assignment`}>
                  <MilestoneCard milestone={m} />
                </Link>
              ))}
              {deadlines.slice(0, 3).map((c) => (
                <Link
                  key={c.group.id}
                  href={`/groups/${c.group.id}`}
                  className="milestone-row"
                >
                  <span className="milestone-date">
                    <small>
                      {formatDate(c.group.deadline!, { month: "short" })}
                    </small>
                    <strong>
                      {formatDate(c.group.deadline!, { day: "numeric" })}
                    </strong>
                  </span>
                  <div>
                    <h3>{c.group.name}</h3>
                    <p>Project deadline · {c.group.course}</p>
                  </div>
                </Link>
              ))}
            </div>
            {!deadlines.length && (
              <p className="calendar-note">No project deadlines set yet.</p>
            )}
          </DashboardCard>
          {first && (
            <DashboardCard
              title="Team workload"
              icon={ChartNoAxesCombined}
              href={`/groups/${first.group.id}/allocation`}
              linkLabel="Plan together"
            >
              <div className="workload-subtitle">
                <span>{first.group.name}</span>
                <StatusBadge>Through {formatDate(days[6])}</StatusBadge>
              </div>
              <div className="workload-list">
                {first.members.map((member) => {
                  const open = first.tasks.filter(
                    (t) =>
                      t.ownerId === member.id &&
                      t.status !== "Done" &&
                      t.dueDate !== null &&
                      t.dueDate <= days[6],
                  );
                  return (
                    <WorkloadBar
                      key={member.id}
                      user={member}
                      hours={open.reduce((n, t) => n + (t.effort ?? 0), 0)}
                      capacity={member.availabilityHours}
                      currentUserId={user.id}
                      unknownCount={
                        open.filter((t) => t.effort === null).length
                      }
                    />
                  );
                })}
              </div>
              <div className="card-footnote">
                This week and overdue work. “+” means an estimate is still
                missing.
              </div>
            </DashboardCard>
          )}
          <div className="dashboard-quote">
            <Sparkles size={16} />
            <p>
              Great projects start with a little clarity.
              <br />
              <strong>And a team that has your back.</strong>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
