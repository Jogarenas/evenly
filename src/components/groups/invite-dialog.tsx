"use client";
import { useState } from "react";
import { UserRoundPlus, Copy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/http/client";
export function InviteDialog({ groupId }: { groupId: string }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  async function generate() {
    setBusy(true);
    setError("");
    try {
      const r = await postJson<{ invite: { token: string } }>(
        `/api/groups/${groupId}/invites`,
        {},
      );
      setUrl(`${window.location.origin}/groups?invite=${r.invite.token}`);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Invite could not be created.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <UserRoundPlus size={16} />
          Invite
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle className="dialog-title">
          Bring your people together.
        </DialogTitle>
        <DialogDescription className="dialog-description">
          Group creators can generate an invite. Links expire after seven days;
          share them only with your teammates.
        </DialogDescription>
        <div className="form-stack mt-5">
          {url ? (
            <>
              <label>
                Invite link
                <Input
                  value={url}
                  readOnly
                  onClick={(e) => e.currentTarget.select()}
                />
              </label>
              <Button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    setCopied(true);
                  } catch {
                    setError("Select and copy the link above.");
                  }
                }}
              >
                <Copy size={15} />
                {copied ? "Copied" : "Copy invite link"}
              </Button>
            </>
          ) : (
            <Button onClick={generate} disabled={busy}>
              {busy ? "Creating…" : "Create invite link"}
            </Button>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
