import Link from "next/link";
import { UsersRound, ListTodo, CloudSun } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { GroupActions } from "@/components/groups/group-dialog";
import { GroupCard } from "@/components/groups/group-card";
import {
  DashboardCard,
  EmptyState,
  StatusBadge,
} from "@/components/ui/surfaces";
import { TaskDetails } from "@/components/board/task-details";
import { Button } from "@/components/ui/button";
import { listProjectGroups } from "@/lib/projects/server";
import { getCurrentUser } from "@/lib/auth";
import { todayLabel, formatDate } from "@/lib/dates";
export async function Dashboard() {
  const [contexts, user] = await Promise.all([
    listProjectGroups(),
    getCurrentUser(),
  ]);
  const myTasks = contexts.flatMap((c) =>
    c.tasks
      .filter((t) => t.ownerId === user.id && t.status !== "Done")
      .map((task) => ({ task, context: c })),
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
          <span>{contexts.length} active groups</span>
          <span>{myTasks.length} tasks on your radar</span>
        </div>
      </div>
      <div className="dashboard-grid">
        <DashboardCard title="My groups" icon={UsersRound} href="/groups">
          <div className="dashboard-groups">
            {contexts.map((c) => (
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
        <DashboardCard title="My tasks" icon={ListTodo}>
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
        </DashboardCard>
      </div>
      {contexts[0] && (
        <section className="weekly-card mt-6">
          <div>
            <h2>Share the work, thoughtfully.</h2>
            <p>
              Use your team’s skills and availability to plan the next step.
            </p>
          </div>
          <Button asChild>
            <Link href={`/groups/${contexts[0].group.id}/allocation`}>
              Plan task assignments
            </Link>
          </Button>
        </section>
      )}
    </>
  );
}
