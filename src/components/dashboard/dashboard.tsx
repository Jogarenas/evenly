import Link from "next/link";
import {
  UsersRound,
  ListTodo,
  CalendarDays,
  ChartNoAxesCombined,
  CircleCheck,
  Sparkles,
  Check,
  Clock3,
  Flag,
  CloudSun,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { GroupActions } from "@/components/groups/group-dialog";
import { GroupCard } from "@/components/groups/group-card";
import { WorkloadBar } from "@/components/groups/workload-bar";
import { MilestoneCard } from "@/components/groups/milestone-card";
import { DashboardCard, StatusBadge } from "@/components/ui/surfaces";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { TaskDetails } from "@/components/board/task-details";
import {
  groups,
  tasks,
  milestones,
  currentUser,
  getUser,
  getWorkload,
} from "@/mocks/data";
import { todayLabel, formatDate } from "@/lib/dates";
export function Dashboard() {
  const myTasks = tasks.filter(
    (task) => task.ownerId === currentUser.id && task.status !== "Done",
  );
  const upcoming = milestones
    .filter((m) => !m.complete)
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <>
      <PageHeader
        eyebrow={todayLabel()}
        title="A little more together, Alex."
        description="Your projects, your people, and a clear path to what’s next."
        actions={<GroupActions />}
      />
      <div className="dashboard-overview">
        <span>
          <span className="tiny-sun">
            <CloudSun size={20} />
          </span>
          Room to focus. Space to grow.
        </span>
        <div>
          <span>
            <UsersRound size={15} />
            <strong>3</strong> active groups
          </span>
          <span>
            <ListTodo size={15} />
            <strong>{myTasks.length}</strong> tasks on your radar
          </span>
        </div>
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-left">
          <DashboardCard title="My groups" icon={UsersRound} href="/groups">
            <div className="dashboard-groups">
              {groups.slice(0, 2).map((group) => (
                <GroupCard key={group.id} group={group} compact />
              ))}
            </div>
          </DashboardCard>
          <DashboardCard
            title="My tasks"
            icon={ListTodo}
            href={`/groups/${groups[0].id}/board`}
            linkLabel="Open board"
          >
            <div className="task-list-heading">
              <span>One step at a time.</span>
              <span>{myTasks.length} to do</span>
            </div>
            <div className="dashboard-task-list">
              {myTasks.map((task) => (
                <TaskDetails
                  key={task.id}
                  task={task}
                  className="dashboard-task"
                >
                  <span className="task-check" aria-hidden="true" />
                  <div className="dashboard-task-name">
                    <h3>{task.title}</h3>
                    <span>
                      {groups.find((g) => g.id === task.groupId)!.name}
                    </span>
                  </div>
                  <div className="dashboard-task-meta">
                    <StatusBadge
                      tone={task.priority === "High" ? "peach" : "blue"}
                    >
                      {task.priority}
                    </StatusBadge>
                    <span>{formatDate(task.dueDate)}</span>
                  </div>
                  <Avatar user={getUser(task.ownerId)} size="sm" />
                </TaskDetails>
              ))}
            </div>
            <div className="card-footnote">
              <Check size={15} />
              <span>
                You’ve completed{" "}
                {
                  tasks.filter(
                    (t) => t.ownerId === currentUser.id && t.status === "Done",
                  ).length
                }{" "}
                task so far. Keep finding your rhythm.
              </span>
            </div>
          </DashboardCard>
          <section className="weekly-card">
            <span className="weekly-icon">
              <CircleCheck size={27} strokeWidth={1.5} />
            </span>
            <div>
              <div className="weekly-title">
                <h2>A moment to check in.</h2>
                <span className="weekly-pending">This week</span>
              </div>
              <p>You’ve made progress. Share a little with your team.</p>
              <span className="weekly-summary">
                1 task complete · {myTasks.length} on your radar
              </span>
            </div>
            <Button asChild size="sm">
              <Link href={`/groups/${groups[0].id}/check-ins`}>
                Start check-in
              </Link>
            </Button>
          </section>
        </div>
        <div className="dashboard-right">
          <DashboardCard
            title="Coming up"
            icon={CalendarDays}
            href={`/groups/${groups[0].id}`}
            linkLabel="Milestones"
          >
            <div className="calendar-month">
              <strong>November 2026</strong>
              <span>Week 48</span>
            </div>
            <div
              className="week-calendar"
              aria-label="Week of November 23, 2026"
            >
              {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => (
                <div
                  key={i}
                  className={i === 1 ? "calendar-day selected" : "calendar-day"}
                >
                  <span>{day}</span>
                  <strong>{23 + i}</strong>
                  <span
                    className={
                      i === 3 || i === 4
                        ? "calendar-event"
                        : "calendar-no-event"
                    }
                  />
                </div>
              ))}
            </div>
            <div className="milestone-list">
              {upcoming.slice(0, 3).map((milestone) => (
                <Link key={milestone.id} href={`/groups/${milestone.groupId}`}>
                  <MilestoneCard
                    milestone={milestone}
                    groupName={
                      groups.find((g) => g.id === milestone.groupId)!.name
                    }
                  />
                </Link>
              ))}
            </div>
            <p className="calendar-note">
              <Flag size={14} />A little planning goes a long way.
            </p>
          </DashboardCard>
          <DashboardCard
            title="Team workload"
            icon={ChartNoAxesCombined}
            href={`/groups/${groups[0].id}/allocation`}
            linkLabel="Details"
          >
            <div className="workload-subtitle">
              <span>Campus Commons</span>
              <StatusBadge tone="sage">Looking balanced</StatusBadge>
            </div>
            <div className="workload-list">
              {groups[0].memberIds.map((id) => (
                <WorkloadBar
                  key={id}
                  user={getUser(id)}
                  hours={getWorkload(id, groups[0].id)}
                />
              ))}
            </div>
            <div className="card-footnote">
              <Clock3 size={14} />
              <span>Estimated effort for open tasks</span>
            </div>
          </DashboardCard>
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
