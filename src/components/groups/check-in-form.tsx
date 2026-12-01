"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, ListTodo, CircleHelp, Send } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/http/client";
export function CheckInForm({
  groupId,
  initial,
}: {
  groupId: string;
  initial?: { completed: string; next: string; blockers: string };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await postJson(`/api/groups/${groupId}/check-ins`, {
        completed: form.get("completed"),
        next: form.get("next"),
        blockers: form.get("blockers"),
      });
      setSaved(true);
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Check-in could not be saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-stack" onSubmit={submit}>
      <fieldset className="form-stack border-0 p-0 min-w-0" disabled={busy}>
        <label>
          <span className="label-with-icon">
            <CircleCheck size={17} />
            What have you completed?
          </span>
          <Textarea
            name="completed"
            required
            maxLength={10000}
            rows={4}
            defaultValue={initial?.completed}
            placeholder="What moved forward?"
          />
        </label>
        <label>
          <span className="label-with-icon">
            <ListTodo size={17} />
            What’s next for you?
          </span>
          <Textarea
            name="next"
            required
            maxLength={10000}
            rows={4}
            defaultValue={initial?.next}
            placeholder="What are you focusing on next?"
          />
        </label>
        <label>
          <span className="label-with-icon">
            <CircleHelp size={17} />
            Anything getting in the way?
          </span>
          <Textarea
            name="blockers"
            maxLength={10000}
            rows={3}
            defaultValue={initial?.blockers}
            placeholder="A question, a blocker, or a bit of help…"
          />
        </label>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="text-sm text-emerald-800">
          Your check-in is shared with the group.
        </p>
      )}
      <div className="card-actions">
        <span className="form-hint">
          Your latest check-in for this week is saved.
        </span>
        <Button type="submit" disabled={busy}>
          <Send size={16} />
          {busy ? "Saving…" : "Share check-in"}
        </Button>
      </div>
    </form>
  );
}
