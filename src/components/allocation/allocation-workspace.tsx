"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Check,
  Clock3,
  Hand,
  LoaderCircle,
  Sparkles,
  TriangleAlert,
  UsersRound,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  DashboardCard,
  EmptyState,
  GlassCard,
  ProgressBar,
  StatusBadge,
} from "@/components/ui/surfaces";
import { FeatureHeading } from "@/components/features/feature-heading";
import { fetchResult, postJson } from "@/lib/http/client";
import type { ProjectMember } from "@/lib/projects/types";
import type {
  AllocationState,
  AllocationTask,
  SuggestionRun,
} from "@/lib/allocation/contracts";
import {
  assignmentProjection,
  isEligible,
  memberWorkload,
  recommendationExplanation,
} from "@/lib/allocation/planning";

type Selection = {
  taskId: string;
  action: "accept" | "claim" | "change-owner";
  ownerId: string | null;
  snapshotHash: string;
  runId?: string;
};
function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00Z`));
}

export function AllocationWorkspace({
  groupId,
  userId,
  members,
  initialState,
}: {
  groupId: string;
  userId: string;
  members: ProjectMember[];
  initialState: AllocationState;
}) {
  const router = useRouter();
  const [state, setState] = useState(initialState);
  const current = state.snapshot.members.find((member) => member.id === userId);
  const [hours, setHours] = useState(
    current?.availabilityHours?.toString() ?? "",
  );
  const [skills, setSkills] = useState(current?.skills.join(", ") ?? "");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [acknowledge, setAcknowledge] = useState(false);
  const requests = useRef(
    new Map<string, { payload: string; requestId: string }>(),
  );
  const endpoint = `/api/groups/${groupId}/allocation`;
  const eligible = state.snapshot.tasks.filter(isEligible);
  const openTasks = state.snapshot.tasks.filter(
    (task) => task.status !== "Done",
  );
  function memberName(id: string) {
    return members.find((member) => member.id === id)?.name ?? "Teammate";
  }
  function profile(id: string): ProjectMember {
    return (
      members.find((member) => member.id === id) ?? {
        id,
        name: "Teammate",
        initials: "?",
        email: "",
        color: "blue",
        skills: [],
        availability: 0,
        availabilityHours: null,
        skillsUpdatedAt: null,
      }
    );
  }
  function requestIdFor(kind: string, payload: unknown) {
    const serialized = JSON.stringify(payload);
    const existing = requests.current.get(kind);
    if (existing?.payload === serialized) return existing.requestId;
    const requestId = crypto.randomUUID();
    requests.current.set(kind, { payload: serialized, requestId });
    return requestId;
  }
  async function run(label: string, action: () => Promise<void>) {
    setPending(label);
    setError(null);
    setSuccess(null);
    try {
      await action();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The request failed. Please try again.",
      );
    } finally {
      setPending(null);
    }
  }
  async function reloadWorkspace() {
    await run("reload", async () => {
      setState(
        await fetchResult<AllocationState>(`${endpoint}/suggestions`, {
          cache: "no-store",
        }),
      );
      setSelection(null);
      setAcknowledge(false);
      requests.current.clear();
      setSuccess(
        "Workspace refreshed. Review the current workload before making another change.",
      );
      router.refresh();
    });
  }
  async function refreshAfterSave() {
    try {
      setState(
        await fetchResult<AllocationState>(`${endpoint}/suggestions`, {
          cache: "no-store",
        }),
      );
    } catch {
      setError(
        "Your changes were saved, but the workload could not refresh. Reload this page before making another change.",
      );
    }
    router.refresh();
  }
  function openSelection(
    task: AllocationTask,
    action: Selection["action"],
    ownerId: string | null,
    runId?: string,
  ) {
    setError(null);
    setAcknowledge(false);
    setSelection({
      taskId: task.id,
      action,
      ownerId,
      snapshotHash: state.snapshotHash,
      runId,
    });
  }
  async function generate() {
    await run("generate", async () => {
      const requestId = requestIdFor("generate", state.snapshotHash);
      const result = await postJson<{ run: SuggestionRun; cached: boolean }>(
        `${endpoint}/suggestions`,
        { requestId },
      );
      const refreshed = await fetchResult<AllocationState>(
        `${endpoint}/suggestions`,
        { cache: "no-store" },
      );
      setState(refreshed);
      if (
        !refreshed.run ||
        refreshed.snapshotHash !== result.run.snapshotHash
      ) {
        setError(
          "The group changed while suggestions were being prepared. The workspace is refreshed; get new suggestions before reviewing.",
        );
        return;
      }
      requests.current.delete("generate");
      setSuccess(
        result.cached
          ? "Suggestions are ready. The same saved context was reused; no owners have changed."
          : "Suggestions are ready to review. No owners have changed.",
      );
    });
  }
  async function saveAvailability(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const availabilityHours = hours.trim() === "" ? null : Number(hours);
    const savedSkills = [
      ...new Set(
        skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean),
      ),
    ];
    if (
      (availabilityHours !== null &&
        (!Number.isInteger(availabilityHours) ||
          availabilityHours < 0 ||
          availabilityHours > 168)) ||
      savedSkills.length > 12 ||
      savedSkills.some((skill) => skill.length > 60)
    ) {
      setError(
        "Use 0–168 whole hours and up to 12 skills, each no longer than 60 characters.",
      );
      return;
    }
    await run("availability", async () => {
      const payload = { availabilityHours, skills: savedSkills };
      await postJson(`${endpoint}/availability`, {
        ...payload,
        requestId: requestIdFor("availability", payload),
      });
      requests.current.delete("availability");
      await refreshAfterSave();
      setSuccess(
        "Your skills and availability are saved for this group. Older suggestions have been cleared.",
      );
    });
  }
  async function apply() {
    if (!selection) return;
    await run("apply", async () => {
      const payload = {
        action: selection.action,
        taskId: selection.taskId,
        snapshotHash: selection.snapshotHash,
        acknowledgeWarnings: acknowledge,
        ...(selection.action === "accept" ? { runId: selection.runId } : {}),
        ...(selection.action === "change-owner"
          ? { ownerId: selection.ownerId }
          : {}),
      };
      await postJson(`${endpoint}/apply`, {
        ...payload,
        requestId: requestIdFor("apply", payload),
      });
      requests.current.delete("apply");
      setSelection(null);
      await refreshAfterSave();
      setSuccess(
        "The owner is updated. Review the refreshed workload before generating more suggestions.",
      );
    });
  }
  const selectedTask = selection
    ? state.snapshot.tasks.find((task) => task.id === selection.taskId)
    : null;
  const selectedMember = selection?.ownerId
    ? state.snapshot.members.find((member) => member.id === selection.ownerId)
    : null;
  const projection =
    selectedTask && selectedMember
      ? assignmentProjection(selectedTask, selectedMember, state.snapshot)
      : null;

  return (
    <>
      <FeatureHeading
        title="Find everyone’s sweet spot."
        description="Bring your strengths, share your capacity, and choose the work together."
        actions={
          <Button
            onClick={generate}
            disabled={pending !== null || eligible.length === 0}
          >
            {pending === "generate" ? (
              <LoaderCircle className="animate-spin" size={16} />
            ) : (
              <Sparkles size={16} />
            )}
            Get suggestions
          </Button>
        }
      />
      <div className="mb-5 rounded-xl border border-sky-100 bg-white/60 px-4 py-3 text-sm text-slate-600">
        <strong>
          {dateLabel(state.snapshot.weekStart)}–
          {dateLabel(state.snapshot.weekEnd)}
        </strong>{" "}
        · America/New_York · This group only. The weekly total includes overdue
        work and open tasks due through Sunday. Later and unscheduled work are
        listed separately.
      </div>
      <div aria-live="polite" className="mb-5 space-y-2">
        {success && (
          <p
            className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            role="status"
          >
            {success}
          </p>
        )}
        {error && !selection && (
          <p
            className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            role="alert"
          >
            {error}{" "}
            <Button
              size="sm"
              variant="ghost"
              onClick={reloadWorkspace}
              disabled={pending !== null}
            >
              Reload workspace
            </Button>
          </p>
        )}
      </div>
      <div className="allocation-members">
        {state.snapshot.members.map((member) => (
          <GlassCard className="availability-card" key={member.id}>
            <Avatar user={profile(member.id)} size="lg" />
            <h3>{memberName(member.id)}</h3>
            <p>{member.id === userId ? "You" : "Team member"}</p>
            <div className="skill-tags">
              {member.skills.length ? (
                member.skills.map((skill) => (
                  <StatusBadge key={skill} tone="neutral">
                    {skill}
                  </StatusBadge>
                ))
              ) : (
                <span className="text-xs text-slate-500">
                  No skills shared yet
                </span>
              )}
            </div>
            <div className="availability-line">
              <Clock3 size={15} />
              <strong>
                {member.availabilityHours === null
                  ? "Not shared"
                  : `${member.availabilityHours} hrs`}
              </strong>
              <span>available / week</span>
            </div>
          </GlassCard>
        ))}
      </div>
      <div className="feature-grid">
        <div className="feature-stack">
          <GlassCard>
            <div className="card-heading">
              <h2>
                <Sparkles size={18} />
                Suggestions to review
              </h2>
              <StatusBadge>{eligible.length} unassigned</StatusBadge>
            </div>
            <p className="section-description">
              AI proposes an owner for existing open tasks. You decide what
              changes. Accepting one suggestion updates the workload and clears
              the rest for a fresh review.
            </p>
            {state.run && state.run.suggestions.length ? (
              state.run.suggestions.map((item) => {
                const task = state.snapshot.tasks.find(
                  (task) => task.id === item.taskId,
                );
                const member = state.snapshot.members.find(
                  (member) => member.id === item.memberId,
                );
                if (!task || !member) return null;
                const projected = assignmentProjection(
                  task,
                  member,
                  state.snapshot,
                );
                return (
                  <article className="allocation-task" key={item.taskId}>
                    <div className="allocation-task-title">
                      <h3>{task.title}</h3>
                      <span>
                        {task.effort === null
                          ? "Not estimated"
                          : `${task.effort} hrs`}
                      </span>
                    </div>
                    <div className="allocation-task-owner">
                      <Avatar user={profile(member.id)} size="sm" />
                      <span>
                        {memberName(member.id)}
                        <small>{recommendationExplanation(item, member)}</small>
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-slate-600">
                      {task.dueDate === null
                        ? "No due date · outside the weekly total"
                        : `Due ${dateLabel(task.dueDate)}`}{" "}
                      · Projected known effort: {projected.projectedHours} hrs
                      {member.availabilityHours !== null
                        ? ` / ${member.availabilityHours} available`
                        : " · capacity not shared"}
                    </p>
                    {projected.warnings.length > 0 && (
                      <p className="mt-2 flex items-start gap-2 text-xs text-amber-800">
                        <TriangleAlert size={14} />
                        Capacity needs review before accepting.
                      </p>
                    )}
                    <div className="allocation-controls">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pending !== null}
                        onClick={() =>
                          openSelection(task, "change-owner", member.id)
                        }
                      >
                        <ArrowLeftRight size={14} />
                        Change owner
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={pending !== null}
                        onClick={() => openSelection(task, "claim", userId)}
                      >
                        <Hand size={14} />
                        Claim
                      </Button>
                      <Button
                        size="sm"
                        disabled={pending !== null}
                        onClick={() =>
                          openSelection(
                            task,
                            "accept",
                            member.id,
                            state.run?.id,
                          )
                        }
                      >
                        <Check size={14} />
                        Review & accept
                      </Button>
                    </div>
                  </article>
                );
              })
            ) : (
              <EmptyState
                title={
                  eligible.length === 0
                    ? "Every open task has a home"
                    : state.run
                      ? "No clear matches this time"
                      : "A starting point for shared work"
                }
                description={
                  eligible.length === 0
                    ? "Change an owner below, or add an unassigned task on the board."
                    : "Share skills and availability, then get suggestions. You can always choose or claim a task yourself."
                }
              />
            )}
          </GlassCard>
          <GlassCard>
            <div className="card-heading">
              <h2>
                <UsersRound size={18} />
                Open tasks
              </h2>
            </div>
            {openTasks.length ? (
              openTasks.map((task) => (
                <article className="allocation-task" key={task.id}>
                  <div className="allocation-task-title">
                    <h3>{task.title}</h3>
                    <StatusBadge tone="neutral">{task.status}</StatusBadge>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    {task.ownerId ? memberName(task.ownerId) : "Unassigned"} ·{" "}
                    {task.effort === null
                      ? "Effort not estimated"
                      : `${task.effort} hrs`}{" "}
                    ·{" "}
                    {task.dueDate
                      ? `Due ${dateLabel(task.dueDate)}`
                      : "No due date"}
                  </p>
                  <div className="allocation-controls">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pending !== null}
                      onClick={() =>
                        openSelection(task, "change-owner", task.ownerId)
                      }
                    >
                      <ArrowLeftRight size={14} />
                      Change owner
                    </Button>
                    {!task.ownerId && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={pending !== null}
                        onClick={() => openSelection(task, "claim", userId)}
                      >
                        <Hand size={14} />
                        Claim
                      </Button>
                    )}
                  </div>
                </article>
              ))
            ) : (
              <EmptyState
                title="Room for a fresh start"
                description="Tasks from your assignment or meeting notes will appear here."
              />
            )}
          </GlassCard>
        </div>
        <div className="feature-stack">
          <DashboardCard title="A shared view of the work" icon={UsersRound}>
            <p className="section-description">
              Known estimates for this week. Missing estimates and unknown
              capacity remain visible.
            </p>
            <div className="workload-list">
              {state.snapshot.members.map((member) => {
                const work = memberWorkload(member.id, state.snapshot);
                const capacity = member.availabilityHours;
                return (
                  <div key={member.id}>
                    <div className="workload-row">
                      <Avatar user={profile(member.id)} size="sm" />
                      <div className="workload-detail">
                        <div>
                          <span>
                            {memberName(member.id)}
                            {member.id === userId ? " (you)" : ""}
                          </span>
                          <span>
                            {work.hours}
                            {work.unknownEstimates ? "+" : ""} hrs /{" "}
                            {capacity === null
                              ? "not shared"
                              : `${capacity} hrs`}
                          </span>
                        </div>
                        {capacity !== null && capacity > 0 ? (
                          <ProgressBar
                            value={Math.min(100, (work.hours / capacity) * 100)}
                            label={`${memberName(member.id)}: ${work.hours} known scheduled hours of ${capacity} available`}
                            tone={profile(member.id).color}
                          />
                        ) : (
                          <p className="text-xs text-slate-500">
                            {capacity === 0
                              ? "No availability declared this week"
                              : "Capacity not shared"}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="ml-10 mt-2 text-xs text-slate-500">
                      {work.unknownEstimates} missing estimate(s) ·{" "}
                      {work.unscheduled} unscheduled · {work.outsideWindow} due
                      later
                      {capacity !== null && work.hours > capacity
                        ? " · above declared capacity"
                        : ""}
                    </p>
                  </div>
                );
              })}
            </div>
          </DashboardCard>
          <GlassCard>
            <div className="card-heading">
              <h2>
                <Clock3 size={18} />
                Your availability
              </h2>
            </div>
            <form className="form-stack" onSubmit={saveAvailability}>
              <label>
                Hours for this group each week
                <Input
                  name="availabilityHours"
                  type="number"
                  min="0"
                  max="168"
                  step="1"
                  value={hours}
                  onChange={(event) => setHours(event.target.value)}
                  placeholder="Leave blank if not known"
                />
              </label>
              <label>
                Your strengths
                <Input
                  name="skills"
                  value={skills}
                  onChange={(event) => setSkills(event.target.value)}
                  placeholder="e.g. Research, Writing, Prototyping"
                  maxLength={731}
                />
              </label>
              <p className="form-hint">
                Separate up to 12 skills with commas. Save changes before asking
                for suggestions. Only your own details are updated.
              </p>
              <Button
                type="submit"
                variant="outline"
                disabled={pending !== null}
              >
                {pending === "availability"
                  ? "Saving…"
                  : "Save skills & availability"}
              </Button>
            </form>
          </GlassCard>
        </div>
      </div>
      <Dialog
        open={selection !== null}
        onOpenChange={(open) => {
          if (!open && pending !== "apply") {
            setSelection(null);
            setError(null);
          }
        }}
      >
        <DialogContent>
          <DialogTitle className="dialog-title">
            {selection?.action === "claim"
              ? "Make this your next step?"
              : "Review the owner change"}
          </DialogTitle>
          <DialogDescription className="dialog-description">
            {selectedTask?.title}. This changes ownership only; the task’s
            status and history stay the same.
          </DialogDescription>
          {selection?.action === "change-owner" && (
            <label className="field-label mt-5">
              New owner
              <Select
                value={selection.ownerId ?? ""}
                onChange={(event) => {
                  setAcknowledge(false);
                  setSelection((value) =>
                    value
                      ? { ...value, ownerId: event.target.value || null }
                      : null,
                  );
                }}
              >
                <option value="">Unassigned</option>
                {state.snapshot.members.map((member) => (
                  <option value={member.id} key={member.id}>
                    {memberName(member.id)}
                  </option>
                ))}
              </Select>
            </label>
          )}
          {selectedMember && projection && (
            <div className="mt-5 rounded-xl border border-sky-100 bg-sky-50/60 p-4">
              <p className="text-sm font-medium">
                {memberName(selectedMember.id)}
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Projected known effort: {projection.projectedHours} hrs ·{" "}
                {selectedMember.availabilityHours === null
                  ? "Capacity not shared"
                  : `${selectedMember.availabilityHours} hrs available`}
              </p>
              {projection.warnings.length > 0 && (
                <>
                  <ul className="mt-3 list-disc space-y-2 pl-4 text-sm text-amber-900">
                    {projection.warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                  <label className="mt-4 flex items-start gap-2 text-sm">
                    <input
                      className="mt-1 accent-sky-700"
                      type="checkbox"
                      checked={acknowledge}
                      onChange={(event) => setAcknowledge(event.target.checked)}
                    />
                    I reviewed these limits and want to continue.
                  </label>
                </>
              )}
            </div>
          )}
          {selection?.ownerId === null && (
            <p className="mt-5 text-sm text-slate-600">
              This task will be available for any group member to claim.
            </p>
          )}
          {error && (
            <p className="mt-4 text-sm text-rose-800" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-footer">
            <Button
              variant="outline"
              disabled={pending === "apply"}
              onClick={() => setSelection(null)}
            >
              Cancel
            </Button>
            <Button
              onClick={apply}
              disabled={
                pending !== null ||
                Boolean(projection?.warnings.length && !acknowledge) ||
                (selection?.action === "change-owner" &&
                  selection.ownerId === selectedTask?.ownerId)
              }
            >
              {pending === "apply" ? "Saving…" : "Confirm owner"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
