"use client";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  FileText,
  Sparkles,
  UploadCloud,
  CircleCheck,
  Flag,
} from "lucide-react";
import { GlassCard, EmptyState, StatusBadge } from "@/components/ui/surfaces";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { MilestoneCard } from "@/components/groups/milestone-card";
import { fetchResult, postJson } from "@/lib/http/client";
import type { GroupContext } from "@/lib/projects/types";
import type { Milestone } from "@/types";
import {
  assignmentPlanSchema,
  validateAssignmentPlan,
  type AssignmentDraft,
  type AssignmentPlan,
  type AssignmentConfirmationResult,
} from "@/lib/assignment/schemas";
import { AssignmentReview } from "./assignment-review";

function messageFor(error: unknown) {
  return error instanceof z.ZodError
    ? (error.issues[0]?.message ?? "Please check your reviewed items.")
    : error instanceof Error
      ? error.message
      : "The request failed. Please try again.";
}
export function AssignmentIntake({
  context,
  initialDraft,
  savedMilestones,
}: {
  context: GroupContext;
  initialDraft: AssignmentDraft | null;
  savedMilestones: Milestone[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initialDraft?.source.title ?? "");
  const [text, setText] = useState(
    initialDraft?.source.kind === "text" ? initialDraft.source.text : "",
  );
  const [deadline, setDeadline] = useState(
    initialDraft?.source.deadline ?? context.group.deadline ?? "",
  );
  const [kind, setKind] = useState<"text" | "pdf">(
    initialDraft?.source.kind ?? "text",
  );
  const [file, setFile] = useState<File | null>(null);
  const [draft, setDraft] = useState(initialDraft);
  const [plan, setPlan] = useState<AssignmentPlan | null>(
    initialDraft?.plan ?? null,
  );
  const [selected, setSelected] = useState<string[]>(
    initialDraft
      ? [...initialDraft.plan.tasks, ...initialDraft.plan.milestones].map(
          (item) => item.draftId,
        )
      : [],
  );
  const [busy, setBusy] = useState<"generate" | "confirm" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const confirmation = useRef<{
    fingerprint: string;
    requestId: string;
  } | null>(null);
  function sourceChanged() {
    setDraft(null);
    setPlan(null);
    setSelected([]);
    setError("");
    setNotice(
      "Source changed. Generate a new plan to review these instructions.",
    );
    confirmation.current = null;
  }
  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("generate");
    setError("");
    setNotice("");
    try {
      const body = new FormData();
      body.set("title", title);
      body.set("deadline", deadline);
      body.set("kind", kind);
      if (kind === "text") body.set("text", text);
      else if (file) body.set("pdf", file);
      else
        throw new Error(
          "Choose your PDF file first. Previously uploaded files are not kept.",
        );
      const response = await fetchResult<{
        draft: AssignmentDraft;
        cached: boolean;
      }>(`/api/groups/${context.group.id}/assignment-drafts`, {
        method: "POST",
        body,
      });
      setDraft(response.draft);
      setPlan(response.draft.plan);
      setSelected(
        [...response.draft.plan.tasks, ...response.draft.plan.milestones].map(
          (item) => item.draftId,
        ),
      );
      confirmation.current = null;
      setNotice(
        response.cached
          ? "Your saved generation was reused. Review the plan before creating tasks."
          : "Your draft is ready. Nothing has been added to the board yet.",
      );
    } catch (error) {
      setError(messageFor(error));
    } finally {
      setBusy(null);
    }
  }
  async function confirm() {
    if (!draft || !plan) return;
    setBusy("confirm");
    setError("");
    setNotice("");
    try {
      const reviewed = assignmentPlanSchema.parse({
        ...plan,
        tasks: plan.tasks.filter((t) => selected.includes(t.draftId)),
        milestones: plan.milestones.filter((m) => selected.includes(m.draftId)),
      });
      validateAssignmentPlan(reviewed, draft.source, context);
      const payload = {
        draftId: draft.id,
        sourceRevision: draft.sourceRevision,
        plan: reviewed,
      };
      const fingerprint = JSON.stringify(payload);
      if (confirmation.current?.fingerprint !== fingerprint)
        confirmation.current = { fingerprint, requestId: crypto.randomUUID() };
      const result = await postJson<AssignmentConfirmationResult>(
        `/api/groups/${context.group.id}/assignments`,
        { ...payload, requestId: confirmation.current.requestId },
      );
      setDraft({ ...draft, confirmedAssignmentId: result.assignmentId });
      setNotice(
        `Added ${result.taskIds.length} tasks and ${result.milestoneIds.length} milestones. Your team’s board is ready.`,
      );
      router.refresh();
    } catch (error) {
      setError(messageFor(error));
    } finally {
      setBusy(null);
    }
  }
  const confirmed = Boolean(draft?.confirmedAssignmentId);
  const tasksSelected =
    plan?.tasks.filter((t) => selected.includes(t.draftId)).length ?? 0;
  const milestonesSelected =
    plan?.milestones.filter((m) => selected.includes(m.draftId)).length ?? 0;
  return (
    <>
      <div className="feature-grid">
        <div className="feature-stack">
          <GlassCard>
            <div className="card-heading">
              <h2>
                <FileText size={18} />
                Your assignment
              </h2>
              {draft && (
                <StatusBadge tone={confirmed ? "sage" : "blue"}>
                  {confirmed ? "Added to project" : "Saved draft"}
                </StatusBadge>
              )}
            </div>
            <form onSubmit={generate}>
              <fieldset
                className="form-stack min-w-0 border-0 p-0"
                disabled={Boolean(busy)}
              >
                <label>
                  Assignment title
                  <Input
                    name="title"
                    required
                    maxLength={200}
                    value={title}
                    placeholder="e.g. Campus events research project"
                    onChange={(e) => {
                      sourceChanged();
                      setTitle(e.target.value);
                    }}
                  />
                </label>
                <label>
                  Instructions source
                  <Select
                    value={kind}
                    onChange={(e) => {
                      sourceChanged();
                      setKind(e.target.value === "pdf" ? "pdf" : "text");
                      setFile(null);
                    }}
                  >
                    <option value="text">Paste assignment or rubric</option>
                    <option value="pdf">Upload a text PDF</option>
                  </Select>
                </label>
                {kind === "text" ? (
                  <label>
                    Assignment or rubric
                    <Textarea
                      name="text"
                      rows={10}
                      required
                      minLength={30}
                      maxLength={60000}
                      placeholder="Paste the assignment, rubric, and expected deliverables…"
                      value={text}
                      onChange={(e) => {
                        sourceChanged();
                        setText(e.target.value);
                      }}
                    />
                    <span className="form-hint">
                      {text.length.toLocaleString()} / 60,000 characters
                    </span>
                  </label>
                ) : (
                  <label className="upload-zone">
                    <UploadCloud size={28} />
                    <strong>Bring your assignment PDF</strong>
                    <span>Text PDFs · Up to 4 MB and 20 pages</span>
                    <Input
                      name="pdf"
                      type="file"
                      required
                      accept="application/pdf,.pdf"
                      aria-label="Choose assignment PDF"
                      onChange={(e) => {
                        sourceChanged();
                        setFile(e.target.files?.[0] ?? null);
                      }}
                    />
                    {initialDraft?.source.fileName && !file && (
                      <span>
                        Last draft: {initialDraft.source.fileName}. Select the
                        file again to regenerate.
                      </span>
                    )}
                    <span>
                      Scanned or password-protected files need pasted text
                      instead. Raw PDFs are not stored.
                    </span>
                  </label>
                )}
                <label>
                  Assignment deadline
                  <Input
                    name="deadline"
                    type="date"
                    required
                    max={context.group.deadline ?? undefined}
                    value={deadline}
                    onChange={(e) => {
                      sourceChanged();
                      setDeadline(e.target.value);
                    }}
                  />
                </label>
                <Button type="submit">
                  <Sparkles size={17} />
                  {busy === "generate"
                    ? "Reading and planning…"
                    : draft
                      ? "Generate another draft"
                      : "Create a task breakdown"}
                </Button>
                <p className="form-hint">
                  Generation saves your source text and draft for the group.
                  Tasks and milestones are created only after you confirm your
                  reviewed selection.
                </p>
              </fieldset>
            </form>
          </GlassCard>
          {savedMilestones.length > 0 && (
            <GlassCard>
              <div className="card-heading">
                <h2>
                  <Flag size={18} />
                  Project milestones
                </h2>
              </div>
              {savedMilestones.map((m) => (
                <MilestoneCard key={m.id} milestone={m} />
              ))}
            </GlassCard>
          )}
        </div>
        <div className="feature-stack">
          <div aria-live="polite">
            {notice && (
              <p className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-slate-700">
                {notice}
              </p>
            )}
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {error}
            </p>
          )}
          {confirmed ? (
            <GlassCard>
              <span className="feature-icon tone-sage mb-4">
                <CircleCheck />
              </span>
              <h3>This plan is part of your project.</h3>
              <p className="section-description mt-3">
                Your reviewed tasks are saved on the board. Saved milestones
                appear alongside your assignment.
              </p>
              <Button asChild>
                <Link href={`/groups/${context.group.id}/board`}>
                  Open task board
                </Link>
              </Button>
            </GlassCard>
          ) : draft && plan ? (
            <>
              <GlassCard>
                <div className="card-heading">
                  <h2>
                    <Sparkles size={18} />
                    Review your plan
                  </h2>
                  <StatusBadge>Draft</StatusBadge>
                </div>
                <p className="section-description">
                  {plan.notes ||
                    "A starting point for your team. Check the owners, estimates, and dates before you confirm."}
                </p>
                <p className="form-hint">
                  {tasksSelected} tasks and {milestonesSelected} milestones
                  selected. Unassigned tasks can be claimed by your team later.
                  Review edits stay in this tab until you confirm.
                </p>
                <Button
                  className="mt-5 w-full"
                  disabled={
                    Boolean(busy) || tasksSelected + milestonesSelected === 0
                  }
                  onClick={confirm}
                >
                  {busy === "confirm"
                    ? "Adding to your project…"
                    : "Confirm reviewed selection"}
                </Button>
              </GlassCard>
              <AssignmentReview
                plan={plan}
                members={context.members}
                deadline={draft.source.deadline}
                selected={selected}
                disabled={Boolean(busy)}
                onChange={setPlan}
                onAdd={(id) => setSelected((previous) => [...previous, id])}
                onSelect={(id, included) => {
                  setSelected((previous) =>
                    included
                      ? [...previous.filter((item) => item !== id), id]
                      : previous.filter((item) => item !== id),
                  );
                  if (!included)
                    setPlan((current) =>
                      current
                        ? {
                            ...current,
                            tasks: current.tasks.map((t) =>
                              t.milestoneId === id
                                ? { ...t, milestoneId: null }
                                : t,
                            ),
                          }
                        : null,
                    );
                }}
              />
            </>
          ) : (
            <GlassCard>
              <EmptyState
                title="A clear plan starts here"
                description="Add your assignment instructions to get a draft you can shape together. Your board stays unchanged until you confirm."
              />
            </GlassCard>
          )}
        </div>
      </div>
    </>
  );
}
