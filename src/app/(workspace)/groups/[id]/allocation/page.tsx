import { getGroupOr404 } from "@/lib/groups";
import {
  UsersRound,
  Clock3,
  Sparkles,
  ArrowLeftRight,
  Hand,
  Check,
  ChartNoAxesCombined,
} from "lucide-react";
import { getUser, getGroupTasks, getWorkload, currentUser } from "@/mocks/data";
import { FeatureHeading } from "@/components/features/feature-heading";
import {
  GlassCard,
  DashboardCard,
  StatusBadge,
} from "@/components/ui/surfaces";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { WorkloadBar } from "@/components/groups/workload-bar";
import { PreviewAction } from "@/components/ui/preview-action";
export default async function AllocationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const group = getGroupOr404(id);
  const openTasks = getGroupTasks(id).filter((t) => t.status !== "Done");
  return (
    <>
      <FeatureHeading
        title="Find everyone’s sweet spot."
        description="Make space for different strengths, schedules, and ways of working."
        actions={
          <PreviewAction variant="outline">
            <Sparkles size={16} />
            Refresh suggestions
          </PreviewAction>
        }
      />
      <div className="allocation-members">
        {group.memberIds.map((uid) => {
          const user = getUser(uid);
          return (
            <GlassCard className="availability-card" key={uid}>
              <Avatar user={user} size="lg" />
              <h3>{user.name}</h3>
              <p>{uid === currentUser.id ? "You" : "Team member"}</p>
              <div className="skill-tags">
                {user.skills.map((skill) => (
                  <StatusBadge tone="neutral" key={skill}>
                    {skill}
                  </StatusBadge>
                ))}
              </div>
              <div className="availability-line">
                <Clock3 size={15} />
                <strong>{user.availability} hrs</strong>
                <span>available / week</span>
              </div>
            </GlassCard>
          );
        })}
      </div>
      <div className="feature-grid">
        <GlassCard>
          <div className="card-heading">
            <h2>
              <Sparkles size={18} />
              Suggested assignments
            </h2>
            <StatusBadge>Sample preview</StatusBadge>
          </div>
          <p className="section-description">
            A starting point based on skills and availability. Make it work for
            your team.
          </p>
          {openTasks.map((task) => (
            <div key={task.id} className="allocation-task">
              <div className="allocation-task-title">
                <h3>{task.title}</h3>
                <span>{task.effort} hrs</span>
              </div>
              <div className="allocation-task-owner">
                <Avatar user={getUser(task.ownerId)} size="sm" />
                <span>
                  {getUser(task.ownerId).name}
                  <small>
                    {getUser(task.ownerId).skills[0]} ·{" "}
                    {getUser(task.ownerId).availability} hrs available
                  </small>
                </span>
              </div>
              <div className="allocation-controls">
                <PreviewAction variant="outline" size="sm">
                  <ArrowLeftRight size={14} />
                  Swap
                </PreviewAction>
                <PreviewAction variant="ghost" size="sm">
                  <Hand size={14} />
                  Claim
                </PreviewAction>
                <PreviewAction size="sm">
                  <Check size={14} />
                  Accept
                </PreviewAction>
              </div>
            </div>
          ))}
        </GlassCard>
        <div className="feature-stack">
          <DashboardCard
            title="A shared view of the work"
            icon={ChartNoAxesCombined}
          >
            <p className="section-description">
              Open task estimates against weekly availability.
            </p>
            <div className="workload-list">
              {group.memberIds.map((uid) => (
                <WorkloadBar
                  key={uid}
                  user={getUser(uid)}
                  hours={getWorkload(uid, id)}
                />
              ))}
            </div>
            <div className="card-footnote">
              <UsersRound size={15} />
              {openTasks.reduce((sum, t) => sum + t.effort, 0)} hours of open
              work across {group.memberIds.length} teammates
            </div>
          </DashboardCard>
          <GlassCard>
            <div className="card-heading">
              <h2>
                <Clock3 size={18} />
                Your availability
              </h2>
            </div>
            <div className="form-stack">
              <label>
                Hours you can give this week
                <Input
                  type="number"
                  min="0"
                  max="80"
                  defaultValue={currentUser.availability}
                />
              </label>
              <label>
                Your strengths
                <Input defaultValue={currentUser.skills.join(", ")} />
              </label>
              <PreviewAction variant="outline">
                Update availability
              </PreviewAction>
              <p className="form-hint">
                Plans change. Your workload should have room to change too.
                These values aren’t saved.
              </p>
            </div>
          </GlassCard>
        </div>
      </div>
    </>
  );
}
