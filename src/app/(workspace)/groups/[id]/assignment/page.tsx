import { getGroupOr404 } from "@/lib/groups";
import {
  FileText,
  UploadCloud,
  Sparkles,
  Pencil,
  Plus,
  Flag,
  CalendarDays,
} from "lucide-react";
import { getGroupTasks, milestones, getUser } from "@/mocks/data";
import { FeatureHeading } from "@/components/features/feature-heading";
import { GlassCard, StatusBadge } from "@/components/ui/surfaces";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar } from "@/components/ui/avatar";
import { PreviewAction } from "@/components/ui/preview-action";
import { MilestoneCard } from "@/components/groups/milestone-card";
import { formatDate } from "@/lib/dates";
export default async function AssignmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const group = getGroupOr404(id);
  return (
    <>
      <FeatureHeading
        title="From a big brief to a clear plan."
        description="Bring the assignment. Find a manageable place to start."
      />
      <div className="feature-grid">
        <GlassCard>
          <div className="card-heading">
            <h2>
              <FileText size={18} />
              Your assignment
            </h2>
            <StatusBadge tone="neutral">Draft</StatusBadge>
          </div>
          <div className="form-stack">
            <label>
              Assignment title
              <Input defaultValue={`${group.name} — Final project`} />
            </label>
            <label>
              Assignment or rubric
              <Textarea
                rows={9}
                defaultValue={`${group.description}\n\nWork as a team to investigate the problem, develop an evidence-based approach, and present your findings.\n\nDeliverables:\n• Research summary with cited sources\n• A tested prototype or research proposal\n• Final report and a 10-minute team presentation\n\nAssessment: research (30%), process (30%), final outcome (25%), reflection (15%).`}
              />
            </label>
            <label className="upload-zone">
              <UploadCloud size={28} />
              <strong>Or bring your assignment PDF</strong>
              <span>Choose a file · PDF format</span>
              <Input
                aria-label="Choose assignment PDF"
                type="file"
                accept="application/pdf,.pdf"
              />
            </label>
            <label>
              Project deadline
              <Input type="date" defaultValue={group.deadline} />
            </label>
            <PreviewAction>
              <Sparkles size={17} />
              Create a task breakdown
            </PreviewAction>
            <p className="form-hint">
              Sample suggestions are shown alongside. No files are uploaded and
              no AI is connected.
            </p>
          </div>
        </GlassCard>
        <div className="feature-stack">
          <GlassCard>
            <div className="card-heading">
              <h2>
                <Sparkles size={18} />
                Suggested breakdown
              </h2>
              <StatusBadge>Sample preview</StatusBadge>
            </div>
            <p className="section-description">
              A starting point, with room for your team to make it your own.
            </p>
            <div className="suggestion-list">
              {getGroupTasks(id)
                .filter((t) => t.status !== "Done")
                .slice(0, 4)
                .map((task) => (
                  <div className="suggestion-card" key={task.id}>
                    <div>
                      <h3>{task.title}</h3>
                      <PreviewAction
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${task.title}`}
                      >
                        <Pencil size={15} />
                      </PreviewAction>
                    </div>
                    <p>{task.description}</p>
                    <footer>
                      <span>
                        <Avatar user={getUser(task.ownerId)} size="sm" />
                        {getUser(task.ownerId).name.split(" ")[0]}
                      </span>
                      <span>
                        <CalendarDays size={13} />
                        {formatDate(task.dueDate)}
                      </span>
                      <span>{task.effort} hrs</span>
                    </footer>
                  </div>
                ))}
            </div>
            <div className="card-actions">
              <PreviewAction variant="outline" size="sm">
                <Plus size={15} />
                Add task
              </PreviewAction>
              <PreviewAction size="sm">Review & add to board</PreviewAction>
            </div>
          </GlassCard>
          <GlassCard>
            <div className="card-heading">
              <h2>
                <Flag size={18} />
                Milestones
              </h2>
              <PreviewAction
                variant="ghost"
                size="icon"
                aria-label="Add milestone"
              >
                <Plus size={17} />
              </PreviewAction>
            </div>
            {milestones
              .filter((m) => m.groupId === id && !m.complete)
              .map((m) => (
                <MilestoneCard key={m.id} milestone={m} />
              ))}
          </GlassCard>
        </div>
      </div>
    </>
  );
}
