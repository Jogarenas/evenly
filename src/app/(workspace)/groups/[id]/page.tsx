import { getAssignmentMilestones } from "@/lib/assignment/server";
import { MilestoneCard } from "@/components/groups/milestone-card";
import Link from "next/link";
import {
  CalendarDays,
  CircleCheck,
  UsersRound,
  FileText,
  Columns3,
  NotebookPen,
} from "lucide-react";
import { getGroupOr404 } from "@/lib/groups";
import { requireGroupContext } from "@/lib/projects/server";
import {
  DashboardCard,
  GlassCard,
  ProgressBar,
} from "@/components/ui/surfaces";
import { Avatar } from "@/components/ui/avatar";
import { FeatureHeading } from "@/components/features/feature-heading";
export default async function GroupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getGroupOr404(id);
  const { group, tasks, members } = await requireGroupContext(id);
  const milestones = await getAssignmentMilestones(id);
  const done = tasks.filter((t) => t.status === "Done").length;
  return (
    <>
      <FeatureHeading
        title="The big picture."
        description="Your team’s saved work, all in one place."
      />
      <div className="feature-grid">
        <div className="feature-stack">
          <DashboardCard title="About this project" icon={FileText}>
            <p className="project-description">{group.description}</p>
            <div className="project-stats">
              <div>
                <span>Project deadline</span>
                <strong>{group.deadline ?? "Not set"}</strong>
              </div>
              <div>
                <span>Tasks completed</span>
                <strong>
                  {done} <small>of {tasks.length}</small>
                </strong>
              </div>
            </div>
            <ProgressBar
              value={tasks.length ? Math.round((done / tasks.length) * 100) : 0}
              label="Project progress"
            />
          </DashboardCard>
          <DashboardCard title="Project milestones" icon={CalendarDays}>
            {milestones.map((m) => (
              <MilestoneCard key={m.id} milestone={m} />
            ))}
            {!milestones.length && (
              <p className="form-hint">
                Confirm an assignment breakdown to add milestones.
              </p>
            )}
          </DashboardCard>
          <DashboardCard title="Completed work" icon={CircleCheck}>
            {tasks
              .filter((t) => t.status === "Done")
              .map((t) => (
                <div className="milestone-row" key={t.id}>
                  <CircleCheck size={18} />
                  <div>
                    <h3>{t.title}</h3>
                    <p>
                      {members.find((m) => m.id === t.ownerId)?.name ??
                        "Unassigned"}
                    </p>
                  </div>
                </div>
              ))}
            {!done && (
              <p className="form-hint">
                Completed tasks will appear here as your team makes progress.
              </p>
            )}
          </DashboardCard>
          <GlassCard>
            <div className="quick-links">
              {[
                {
                  route: "assignment",
                  name: "Assignment & milestones",
                  icon: FileText,
                },
                { route: "board", name: "Task board", icon: Columns3 },
                { route: "meetings", name: "Meeting notes", icon: NotebookPen },
              ].map((item) => (
                <Link key={item.route} href={`/groups/${id}/${item.route}`}>
                  <item.icon size={19} />
                  <strong>{item.name}</strong>
                </Link>
              ))}
            </div>
          </GlassCard>
        </div>
        <DashboardCard title="Your team" icon={UsersRound}>
          {members.map((member) => (
            <div className="member-row" key={member.id}>
              <Avatar user={member} />
              <div>
                <h3>{member.name}</h3>
                <p>{member.skills.join(" · ") || "Skills not shared yet"}</p>
              </div>
            </div>
          ))}
        </DashboardCard>
      </div>
    </>
  );
}
