"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, UserRoundPlus, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { postJson } from "@/lib/http/client";
export function GroupDialog({
  mode,
  initialInvite = "",
}: {
  mode: "create" | "join";
  initialInvite?: string;
}) {
  const create = mode === "create";
  const router = useRouter();
  const [open, setOpen] = useState(Boolean(initialInvite));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const result = await postJson<{ id: string }>(
        create ? "/api/groups" : "/api/groups/join",
        create
          ? {
              name: data.get("name"),
              course: data.get("course"),
              deadline: data.get("deadline") || null,
            }
          : { invite: data.get("invite") },
      );
      setOpen(false);
      router.push(`/groups/${result.id}`);
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Group could not be opened.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={create ? "default" : "outline"}>
          {create ? <Plus size={17} /> : <UserRoundPlus size={17} />}
          {create ? "Create group" : "Join group"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <span className="feature-icon tone-blue">
          <UsersRound />
        </span>
        <DialogTitle className="dialog-title">
          {create ? "Good work starts together." : "Find your people."}
        </DialogTitle>
        <DialogDescription className="dialog-description">
          {create
            ? "Give your next group project a place to come together."
            : "Use an invite from a teammate to join their project."}
        </DialogDescription>
        <form className="form-stack mt-6" onSubmit={submit}>
          <fieldset disabled={busy} className="form-stack border-0 p-0 min-w-0">
            {create ? (
              <>
                <label>
                  Group name
                  <Input
                    name="name"
                    required
                    maxLength={200}
                    placeholder="e.g. Campus Commons"
                  />
                </label>
                <label>
                  Course
                  <Input
                    name="course"
                    required
                    maxLength={200}
                    placeholder="e.g. CSC 375 — Human–Computer Interaction"
                  />
                </label>
                <label>
                  Project deadline
                  <Input name="deadline" type="date" />
                </label>
              </>
            ) : (
              <label>
                Invite link or code
                <Input
                  name="invite"
                  required
                  defaultValue={initialInvite}
                  placeholder="Paste your group’s invite link"
                />
              </label>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Saving…" : create ? "Create group" : "Join group"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function GroupActions() {
  return (
    <>
      <GroupDialog mode="join" />
      <GroupDialog mode="create" />
    </>
  );
}
