"use client";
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
import { PreviewAction } from "@/components/ui/preview-action";
export function GroupDialog({ mode }: { mode: "create" | "join" }) {
  const create = mode === "create";
  return (
    <Dialog>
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
        <div className="form-stack mt-6">
          {create ? (
            <>
              <label>
                Group name
                <Input placeholder="e.g. Campus Commons" />
              </label>
              <label>
                Course
                <Input placeholder="e.g. CSC 375 — Human–Computer Interaction" />
              </label>
              <label>
                Project deadline
                <Input type="date" defaultValue="2026-12-08" />
              </label>
            </>
          ) : (
            <label>
              Invite link or code
              <Input placeholder="Paste your group’s invite link" />
            </label>
          )}
          <p className="form-hint">
            Preview only. Your information won’t be saved.
          </p>
          <PreviewAction
            className="w-full"
            title={
              create
                ? "Your group has a place to start"
                : "You’re in the right place"
            }
          >
            {create ? "Create group" : "Join group"}
          </PreviewAction>
        </div>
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
