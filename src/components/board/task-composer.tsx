"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import type { User, TaskStatus } from "@/types";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button, type ButtonProps } from "@/components/ui/button";
import { postJson } from "@/lib/http/client";
import { TaskEditorFields, taskDraft } from "./task-editor-fields";
export function TaskComposer({
  groupId,
  members,
  status = "To Do",
  children,
  ...props
}: {
  groupId: string;
  members: User[];
  status?: TaskStatus;
  children?: React.ReactNode;
} & ButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(() => ({ ...taskDraft(), status }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await postJson(`/api/groups/${groupId}/tasks`, value);
      setOpen(false);
      setValue({ ...taskDraft(), status });
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Task could not be saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button {...props}>
          {children ?? (
            <>
              <Plus size={16} />
              Add task
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle className="dialog-title">A clear next step.</DialogTitle>
        <DialogDescription className="dialog-description">
          Add a task for your team and choose where it starts.
        </DialogDescription>
        <form className="form-stack mt-5" onSubmit={save}>
          <fieldset disabled={busy} className="border-0 p-0 min-w-0">
            <TaskEditorFields
              value={value}
              onChange={setValue}
              members={members}
            />
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Create task"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
