"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Check, Send } from "lucide-react";
import type { User } from "@/types";
import type { ProjectTask } from "@/lib/projects/types";
import type { Database } from "@/types/database";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { fetchResult, postJson } from "@/lib/http/client";
import { TaskEditorFields, taskDraft } from "./task-editor-fields";
type Comment = Database["public"]["Tables"]["task_comments"]["Row"];
export function TaskDetails({
  task,
  members = [],
  children,
  className,
}: {
  task: ProjectTask;
  members?: User[];
  children: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(() => taskDraft(task));
  const [comments, setComments] = useState<Comment[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"save" | "comment" | null>(null);
  const [error, setError] = useState("");
  const endpoint = `/api/groups/${task.groupId}/tasks/${task.id}`;
  function show(next: boolean) {
    setOpen(next);
    if (next) {
      setValue(taskDraft(task));
      setError("");
      void fetchResult<{ comments: Comment[] }>(`${endpoint}/comments`)
        .then((r) => setComments(r.comments))
        .catch((error) =>
          setError(
            error instanceof Error
              ? error.message
              : "Comments could not be loaded.",
          ),
        );
    }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("save");
    setError("");
    try {
      await fetchResult(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value),
      });
      setOpen(false);
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Task could not be saved.",
      );
    } finally {
      setBusy(null);
    }
  }
  async function comment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("comment");
    setError("");
    try {
      const r = await postJson<{ comments: Comment[] }>(
        `${endpoint}/comments`,
        { text: note },
      );
      setComments(r.comments);
      setNote("");
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Comment could not be saved.",
      );
    } finally {
      setBusy(null);
    }
  }
  return (
    <Dialog open={open} onOpenChange={show}>
      <DialogTrigger className={className}>{children}</DialogTrigger>
      <DialogContent className="task-detail-dialog">
        <DialogTitle className="dialog-title">{task.title}</DialogTitle>
        <DialogDescription className="dialog-description">
          Update the details, move this task to another stage, or leave a note
          for your team.
        </DialogDescription>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error}
          </p>
        )}
        <form className="form-stack mt-5" onSubmit={save}>
          <fieldset className="border-0 p-0 min-w-0" disabled={!!busy}>
            <TaskEditorFields
              value={value}
              onChange={setValue}
              members={members}
            />
          </fieldset>
          <Button type="submit" disabled={!!busy}>
            <Check size={15} />
            {busy === "save" ? "Saving…" : "Save changes"}
          </Button>
        </form>
        <section className="mt-6 border-t border-slate-200 pt-5">
          <h3 className="flex items-center gap-2">
            <MessageCircle size={17} />
            Discussion · {comments.length}
          </h3>
          <div className="my-4 space-y-3">
            {comments.map((c) => (
              <article key={c.id} className="rounded-lg bg-sky-50 p-3 text-sm">
                <strong>
                  {members.find((m) => m.id === c.author_id)?.name ??
                    "Teammate"}
                </strong>
                <p className="mt-1 whitespace-pre-wrap">{c.body}</p>
              </article>
            ))}
          </div>
          <form className="form-stack" onSubmit={comment}>
            <label className="field-label">
              A note for the team
              <Textarea
                required
                maxLength={2000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note for your teammates…"
                rows={3}
              />
            </label>
            <Button
              type="submit"
              size="sm"
              variant="outline"
              disabled={!!busy || !note.trim()}
            >
              <Send size={14} />
              {busy === "comment" ? "Posting…" : "Post comment"}
            </Button>
          </form>
        </section>
      </DialogContent>
    </Dialog>
  );
}
