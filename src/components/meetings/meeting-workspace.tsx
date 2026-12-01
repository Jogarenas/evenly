"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  NotebookPen,
  Sparkles,
  Check,
  History,
  Plus,
  RefreshCw,
  LoaderCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard, EmptyState, StatusBadge } from "@/components/ui/surfaces";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetchResult, postJson } from "@/lib/http/client";
import { formatDate } from "@/lib/dates";
import {
  findDuplicates,
  duplicateReviewComplete,
} from "@/lib/meetings/duplicates";
import {
  MAX_NOTES_LENGTH,
  type MeetingRecord,
  type ActionDraft,
} from "@/lib/meetings/schemas";
import type { GroupContext } from "@/lib/projects/types";
import { ActionItemReview, type EditableAction } from "./action-item-review";
type MeetingForm = {
  id: string | null;
  revision: number | null;
  title: string;
  date: string;
  notes: string;
};
function editableItems(draft: ActionDraft | null): EditableAction[] {
  return (
    draft?.items.map((item) => ({
      ...item,
      selected:
        !draft.acceptedItemIds.includes(item.id) &&
        item.ownerResolution === "resolved" &&
        item.duplicateMatches.length === 0,
      keepUnassigned: false,
      duplicateAcknowledged: false,
      acknowledgedDuplicateIds: [],
      accepted: draft.acceptedItemIds.includes(item.id),
    })) ?? []
  );
}
function formFor(meeting: MeetingRecord): MeetingForm {
  return {
    id: meeting.id,
    revision: meeting.revision,
    title: meeting.title,
    date: meeting.date,
    notes: meeting.notes,
  };
}
export function MeetingWorkspace({
  context,
  initialMeetings,
  today,
}: {
  context: GroupContext;
  initialMeetings: MeetingRecord[];
  today: string;
}) {
  const router = useRouter();
  const [meetings, setMeetings] = useState(initialMeetings);
  const first = initialMeetings[0];
  const [form, setForm] = useState<MeetingForm>(() =>
    first
      ? formFor(first)
      : {
          id: null,
          revision: null,
          title: "Team catch-up",
          date: today,
          notes: "",
        },
  );
  const [draft, setDraft] = useState<ActionDraft | null>(first?.draft ?? null);
  const [items, setItems] = useState<EditableAction[]>(() =>
    editableItems(first?.draft ?? null),
  );
  const [busy, setBusy] = useState<
    "save" | "extract" | "confirm" | "reload" | null
  >(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const saveReceipt = useRef<{ payload: string; id: string } | null>(null);
  const confirmReceipt = useRef<{ payload: string; id: string } | null>(null);
  const baseUrl = `/api/groups/${context.group.id}/meetings`;
  function setSource(patch: Partial<MeetingForm>) {
    setForm((current) => ({ ...current, ...patch }));
    setDraft(null);
    setItems([]);
    setMessage("");
  }
  function choose(meeting: MeetingRecord) {
    setForm(formFor(meeting));
    setDraft(meeting.draft);
    setItems(editableItems(meeting.draft));
    setError("");
    setMessage("");
  }
  function keyFor(ref: typeof saveReceipt, payload: unknown) {
    const serialized = JSON.stringify(payload);
    if (!ref.current || ref.current.payload !== serialized)
      ref.current = { payload: serialized, id: crypto.randomUUID() };
    return ref.current.id;
  }
  async function persistNotes() {
    const input = {
      meetingId: form.id,
      expectedRevision: form.revision,
      title: form.title,
      date: form.date,
      notes: form.notes,
    };
    const result = await postJson<{ meeting: MeetingRecord }>(baseUrl, {
      ...input,
      requestId: keyFor(saveReceipt, input),
    });
    setForm(formFor(result.meeting));
    setMeetings((current) => [
      result.meeting,
      ...current.filter((meeting) => meeting.id !== result.meeting.id),
    ]);
    return result.meeting;
  }
  async function save() {
    setBusy("save");
    setError("");
    setMessage("");
    try {
      await persistNotes();
      setMessage("Notes saved. Nothing has been added to the board.");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Your notes could not be saved.",
      );
    } finally {
      setBusy(null);
    }
  }
  async function extract() {
    setBusy("extract");
    setError("");
    setMessage("");
    try {
      const meeting = await persistNotes();
      const result = await postJson<{ draft: ActionDraft; cached: boolean }>(
        `${baseUrl}/extract`,
        { meetingId: meeting.id, revision: meeting.revision },
      );
      setDraft(result.draft);
      setItems(editableItems(result.draft));
      setMeetings((current) =>
        current.map((record) =>
          record.id === meeting.id
            ? { ...record, draft: result.draft }
            : record,
        ),
      );
      setMessage(
        result.draft.items.length
          ? `${result.draft.items.length} suggested actions ${result.cached ? "loaded from cache" : "ready to review"}. Nothing has been added to the board.`
          : "No clear action items were found. Your saved notes are unchanged.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Actions could not be extracted. Your notes are still here.",
      );
    } finally {
      setBusy(null);
    }
  }
  async function reload() {
    setBusy("reload");
    setError("");
    setMessage("");
    try {
      const result = await fetchResult<{ meetings: MeetingRecord[] }>(baseUrl);
      setMeetings(result.meetings);
      const current = result.meetings.find((meeting) => meeting.id === form.id);
      if (current) choose(current);
      router.refresh();
      setMessage(
        "Loaded the saved notes and latest board context. Review the actions again.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Saved notes could not be loaded.",
      );
    } finally {
      setBusy(null);
    }
  }
  const selected = items.filter((item) => item.selected && !item.accepted);
  const unresolved = selected.some(
    (item) =>
      (!item.ownerId && !item.keepUnassigned) ||
      !item.title.trim() ||
      !duplicateReviewComplete(
        item.duplicateAcknowledged,
        item.acknowledgedDuplicateIds,
        findDuplicates(item.title, context.tasks),
      ),
  );

  async function confirm() {
    if (!draft || unresolved || !selected.length) return;
    setBusy("confirm");
    setError("");
    setMessage("");
    const reviewed = selected.map((item) => ({
      id: item.id,
      title: item.title,
      description: item.description,
      ownerId: item.ownerId,
      dueDate: item.dueDate,
      priority: item.priority,
      effort: item.effort,
      keepUnassigned: item.keepUnassigned,
      duplicateAcknowledged: item.duplicateAcknowledged,
      acknowledgedDuplicateIds: item.acknowledgedDuplicateIds,
    }));
    const payload = {
      draftId: draft.id,
      sourceRevision: draft.sourceRevision,
      items: reviewed,
    };
    try {
      const result = await postJson<{
        taskIds: string[];
        acceptedItemIds: string[];
      }>(`${baseUrl}/confirm`, {
        ...payload,
        requestId: keyFor(confirmReceipt, payload),
      });
      const accepted = new Set([
        ...draft.acceptedItemIds,
        ...result.acceptedItemIds,
      ]);
      setDraft((current) =>
        current ? { ...current, acceptedItemIds: [...accepted] } : current,
      );
      setMeetings((current) =>
        current.map((meeting) =>
          meeting.id === form.id && meeting.draft?.id === draft.id
            ? {
                ...meeting,
                draft: { ...meeting.draft, acceptedItemIds: [...accepted] },
              }
            : meeting,
        ),
      );
      setItems((current) =>
        current.map((item) =>
          accepted.has(item.id)
            ? { ...item, accepted: true, selected: false }
            : item,
        ),
      );
      setMessage(
        `${result.taskIds.length} reviewed ${result.taskIds.length === 1 ? "task is" : "tasks are"} on the board. The other suggestions haven’t been added.`,
      );
      router.refresh();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The selected actions could not be added.",
      );
    } finally {
      setBusy(null);
    }
  }
  const invalidSource =
    !form.title.trim() || !form.date || form.notes.length > MAX_NOTES_LENGTH;
  return (
    <>
      <div aria-live="polite" className="mb-5 space-y-3">
        {message && (
          <p
            role="status"
            className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950"
          >
            {message}
          </p>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
          >
            <p>{error}</p>
            <p className="mt-2 text-xs">
              Your text is still here. Copy unsaved edits before loading a
              different saved version.
            </p>
          </div>
        )}
      </div>
      <div className="feature-grid">
        <div className="feature-stack">
          <GlassCard>
            <div className="card-heading">
              <h2>
                <NotebookPen size={18} />
                Meeting notes
              </h2>
              <StatusBadge tone="neutral">
                {form.id ? `Version ${form.revision}` : "New meeting"}
              </StatusBadge>
            </div>
            <div className="form-stack">
              <label>
                Meeting title
                <Input
                  value={form.title}
                  maxLength={200}
                  disabled={!!busy}
                  onChange={(event) => setSource({ title: event.target.value })}
                />
              </label>
              <label>
                Meeting date
                <Input
                  type="date"
                  value={form.date}
                  disabled={!!busy}
                  onChange={(event) => setSource({ date: event.target.value })}
                />
              </label>
              <label>
                What did you discuss?
                <Textarea
                  rows={12}
                  value={form.notes}
                  maxLength={MAX_NOTES_LENGTH}
                  disabled={!!busy}
                  placeholder="Paste your team’s notes. Clear names and dates help everyone find their next step."
                  onChange={(event) => setSource({ notes: event.target.value })}
                />
              </label>
              <p className="form-hint">
                {form.notes.length.toLocaleString()} /{" "}
                {MAX_NOTES_LENGTH.toLocaleString()} characters · Notes are saved
                before extraction. Only confirmed actions become tasks.
              </p>
              <div className="card-actions">
                <Button
                  variant="outline"
                  onClick={save}
                  disabled={!!busy || invalidSource}
                >
                  {busy === "save" && (
                    <LoaderCircle size={15} className="animate-spin" />
                  )}
                  Save notes
                </Button>
                <Button
                  onClick={extract}
                  disabled={!!busy || invalidSource || !form.notes.trim()}
                >
                  {busy === "extract" ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Sparkles size={16} />
                  )}
                  {busy === "extract"
                    ? "Finding actions…"
                    : "Find action items"}
                </Button>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={reload}
                disabled={!!busy}
              >
                <RefreshCw size={14} />
                Reload saved version
              </Button>
            </div>
          </GlassCard>
          <GlassCard>
            <div className="card-heading">
              <h2>
                <History size={18} />
                Saved meetings
              </h2>
              <Button
                size="sm"
                variant="outline"
                disabled={!!busy}
                onClick={() => {
                  setForm({
                    id: null,
                    revision: null,
                    title: "Team catch-up",
                    date: today,
                    notes: "",
                  });
                  setDraft(null);
                  setItems([]);
                  setError("");
                  setMessage("");
                }}
              >
                <Plus size={14} />
                New
              </Button>
            </div>
            {meetings.length ? (
              <div className="space-y-3">
                {meetings.map((meeting) => (
                  <button
                    key={meeting.id}
                    type="button"
                    disabled={!!busy}
                    className="w-full rounded-xl border border-sky-100 p-3 text-left transition hover:bg-sky-50 disabled:opacity-50"
                    aria-current={form.id === meeting.id ? "true" : undefined}
                    onClick={() => choose(meeting)}
                  >
                    <strong className="block text-sm font-medium">
                      {meeting.title}
                    </strong>
                    <span className="mt-1 block text-xs text-slate-600">
                      {formatDate(meeting.date, {
                        month: "long",
                        day: "numeric",
                      })}{" "}
                      · Version {meeting.revision}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState
                title="A fresh page"
                description="Your team’s saved meeting notes will appear here."
              />
            )}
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
            Check the wording, owners, and dates. Unclear owners stay unassigned
            until you make a choice. Potential duplicates need a closer look.
          </p>
          {draft ? (
            <>
              <div className="action-item-list">
                {items.length ? (
                  items.map((item) => (
                    <ActionItemReview
                      key={item.id}
                      item={item}
                      groupId={context.group.id}
                      members={context.members}
                      tasks={context.tasks}
                      disabled={!!busy}
                      onChange={(patch) =>
                        setItems((current) =>
                          current.map((value) =>
                            value.id === item.id
                              ? { ...value, ...patch }
                              : value,
                          ),
                        )
                      }
                    />
                  ))
                ) : (
                  <EmptyState
                    title="Nothing to add just yet"
                    description="These notes didn’t contain clear actions. You can add more detail and try again."
                  />
                )}
              </div>
              <p className="form-hint my-5">
                {selected.length} selected · {draft.acceptedItemIds.length}{" "}
                already accepted
                {unresolved
                  ? " · Resolve owners and review duplicate warnings to continue."
                  : ""}
              </p>
              <Button
                className="w-full"
                onClick={confirm}
                disabled={!!busy || !selected.length || unresolved}
              >
                {busy === "confirm" ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Check size={16} />
                )}
                {busy === "confirm"
                  ? "Adding reviewed tasks…"
                  : "Confirm selected action items"}
              </Button>
              <Link
                className="text-link mt-4 block text-center"
                href={`/groups/${context.group.id}/board`}
              >
                Open the task board
              </Link>
            </>
          ) : (
            <EmptyState
              title="Turn your notes into next steps"
              description="Save or paste your notes, then find action items. You’ll review every suggestion before anything reaches the board."
            />
          )}
        </GlassCard>
      </div>
    </>
  );
}
