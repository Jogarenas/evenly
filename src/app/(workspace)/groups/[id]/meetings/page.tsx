import { getGroupOr404 } from "@/lib/groups";
import {
  NotebookPen,
  Sparkles,
  Check,
  TriangleAlert,
  Copy,
  CircleHelp,
  History,
} from "lucide-react";
import { meetings, actionItems, getUser } from "@/mocks/data";
import { FeatureHeading } from "@/components/features/feature-heading";
import { GlassCard, StatusBadge } from "@/components/ui/surfaces";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { PreviewAction } from "@/components/ui/preview-action";
import { formatDate } from "@/lib/dates";
export default async function MeetingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const meeting = meetings.find((m) => m.groupId === id)!;
  const group = getGroupOr404(id);
  const items = actionItems.filter((a) => a.meetingId === meeting.id);
  return (
    <>
      <FeatureHeading
        title="Good conversations, clear next steps."
        description="Keep the important bits. Give every action a little direction."
      />
      <div className="feature-grid">
        <div className="feature-stack">
          <GlassCard>
            <div className="card-heading">
              <h2>
                <NotebookPen size={18} />
                Meeting notes
              </h2>
              <StatusBadge tone="neutral">Draft</StatusBadge>
            </div>
            <div className="form-stack">
              <label>
                Meeting title
                <Input defaultValue={meeting.title} />
              </label>
              <label>
                Meeting date
                <Input type="date" defaultValue={meeting.date} />
              </label>
              <label>
                What did you discuss?
                <Textarea rows={12} defaultValue={meeting.notes} />
              </label>
              <div className="card-actions">
                <PreviewAction variant="outline">Save notes</PreviewAction>
                <PreviewAction>
                  <Sparkles size={16} />
                  Find action items
                </PreviewAction>
              </div>
              <p className="form-hint">
                A static example of notes and extracted actions. Nothing is
                processed or saved.
              </p>
            </div>
          </GlassCard>
          <GlassCard>
            <div className="card-heading">
              <h2>
                <History size={18} />
                Previous notes
              </h2>
            </div>
            <details className="meeting-history">
              <summary>
                <span>
                  {meeting.title}
                  <small>
                    {formatDate(meeting.date, {
                      month: "long",
                      day: "numeric",
                    })}{" "}
                    · {group.memberIds.length} teammates
                  </small>
                </span>
                <NotebookPen size={17} />
              </summary>
              <p>{meeting.notes}</p>
            </details>
          </GlassCard>
        </div>
        <GlassCard>
          <div className="card-heading">
            <h2>
              <Sparkles size={18} />
              Action items to review
            </h2>
            <span className="count-label">{items.length}</span>
          </div>
          <p className="section-description">
            Your team has the final say. Review these sample suggestions before
            adding them to the board.
          </p>
          <div className="action-item-list">
            {items.map((item) => (
              <div
                key={item.id}
                className={`action-item ${item.warning ? "action-item-warning" : ""}`}
              >
                <label className="check-label">
                  <input type="checkbox" defaultChecked={!item.warning} />
                  <strong>{item.title}</strong>
                </label>
                {item.warning && (
                  <p className="warning-text">
                    {item.warning === "Unclear owner" ? (
                      <CircleHelp size={14} />
                    ) : (
                      <Copy size={14} />
                    )}
                    {item.warning === "Unclear owner"
                      ? "Owner unclear. Choose a teammate before confirming."
                      : "May overlap with an existing task. Review before adding."}
                  </p>
                )}
                <div className="action-item-fields">
                  <label>
                    Suggested owner
                    <Select defaultValue={item.ownerId ?? ""}>
                      <option value="">Choose a teammate</option>
                      {group.memberIds.map((uid) => (
                        <option value={uid} key={uid}>
                          {getUser(uid).name}
                        </option>
                      ))}
                    </Select>
                  </label>
                  <label>
                    Due date
                    <Input type="date" defaultValue={item.dueDate} />
                  </label>
                </div>
              </div>
            ))}
          </div>
          <div className="review-note">
            <TriangleAlert size={17} />
            <p>
              2 items need a closer look. Nothing reaches the board until your
              team confirms.
            </p>
          </div>
          <PreviewAction className="w-full">
            <Check size={16} />
            Confirm selected action items
          </PreviewAction>
        </GlassCard>
      </div>
    </>
  );
}
