"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  UserRound,
  SlidersHorizontal,
  Bell,
  Download,
  LogOut,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { GlassCard } from "@/components/ui/surfaces";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { User } from "@/types";
import type { AccountPreferences } from "@/lib/projects/preferences";
import { fetchResult } from "@/lib/http/client";
import { downloadFile } from "@/lib/exports";
import { signOut } from "@/app/auth/actions";
export function ProfileSettings({
  user,
  initialPreferences,
  workspaceData,
}: {
  user: User;
  initialPreferences: AccountPreferences;
  workspaceData: unknown;
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [preferences, setPreferences] = useState(initialPreferences);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await fetchResult("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, preferences }),
      });
      setSaved(true);
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Preferences could not be saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  const choices: [
    keyof Pick<
      AccountPreferences,
      "reminders" | "taskUpdates" | "deadlines" | "teamActivity"
    >,
    string,
    string,
  ][] = [
    [
      "reminders",
      "Weekly check-in reminders",
      "A little nudge to share your progress.",
    ],
    ["taskUpdates", "Task updates", "When your assigned work changes."],
    ["deadlines", "Upcoming deadlines", "Heads-up preferences for milestones."],
    ["teamActivity", "Team activity", "Notes and updates from your group."],
  ];
  return (
    <>
      <form onSubmit={submit}>
        <PageHeader
          eyebrow="MAKE YOURSELF AT HOME"
          title="Your space, your way."
          description="Keep your profile and preferences in sync with your workspace."
          actions={
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save preferences"}
            </Button>
          }
        />
        {error && (
          <p role="alert" className="mb-5 text-sm text-red-700">
            {error}
          </p>
        )}
        {saved && (
          <p role="status" className="mb-5 text-sm text-emerald-800">
            Your profile and preferences are saved.
          </p>
        )}
        <fieldset disabled={busy} className="feature-grid border-0 p-0 min-w-0">
          <div className="feature-stack">
            <GlassCard>
              <div className="card-heading">
                <h2>
                  <UserRound size={18} />
                  Profile
                </h2>
              </div>
              <div className="settings-profile">
                <Avatar user={user} size="lg" />
                <div>
                  <strong>{user.name}</strong>
                  <p>
                    {user.isGuest
                      ? "Temporary guest account"
                      : "Your student workspace"}
                  </p>
                </div>
              </div>
              <div className="form-stack">
                <label>
                  Display name
                  <Input
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                {!user.isGuest && (
                  <label>
                    Account email
                    <Input type="email" readOnly value={user.email} />
                  </label>
                )}
                {user.isGuest && (
                  <p className="form-hint">
                    Your guest account is saved in this browser. No email
                    address is linked for recovery.
                  </p>
                )}
              </div>
            </GlassCard>
            <GlassCard>
              <div className="card-heading">
                <h2>
                  <SlidersHorizontal size={18} />
                  Account preferences
                </h2>
              </div>
              <div className="form-stack">
                <label>
                  Time zone
                  <Select
                    value={preferences.timeZone}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        timeZone: e.target
                          .value as AccountPreferences["timeZone"],
                      })
                    }
                  >
                    <option value="America/New_York">
                      Eastern Time (New York)
                    </option>
                    <option value="America/Chicago">
                      Central Time (Chicago)
                    </option>
                    <option value="America/Los_Angeles">
                      Pacific Time (Los Angeles)
                    </option>
                  </Select>
                </label>
                <label>
                  Start of the week
                  <Select
                    value={preferences.weekStart}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        weekStart: e.target
                          .value as AccountPreferences["weekStart"],
                      })
                    }
                  >
                    <option value="monday">Monday</option>
                    <option value="sunday">Sunday</option>
                  </Select>
                </label>
              </div>
              <p className="form-hint mt-5">
                Planning currently uses Eastern Time and Monday. These
                preferences are saved for future calendar personalization.
              </p>
            </GlassCard>
          </div>
          <GlassCard>
            <div className="card-heading">
              <h2>
                <Bell size={18} />
                Stay in the loop
              </h2>
            </div>
            {choices.map(([key, title, description]) => (
              <label className="preference-row" key={key}>
                <span>
                  <strong>{title}</strong>
                  <small>{description}</small>
                </span>
                <span className="toggle">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label={title}
                    checked={preferences[key]}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        [key]: e.target.checked,
                      })
                    }
                  />
                  <span />
                </span>
              </label>
            ))}
            <p className="form-hint mt-5">
              Your choices are saved. Automated notification delivery is still
              in development.
            </p>
          </GlassCard>
        </fieldset>
      </form>
      <GlassCard className="mt-6">
        <div className="card-heading">
          <h2>Account & data</h2>
        </div>
        <div className="account-action">
          <div>
            <h3>Your workspace data</h3>
            <p>Download a copy of the groups and tasks you can access.</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadFile(
                "evenly-workspace.json",
                JSON.stringify(workspaceData, null, 2),
                "application/json",
              )
            }
          >
            <Download size={15} />
            Export
          </Button>
        </div>
        <div className="account-action">
          <div>
            <h3>Sign out</h3>
            <p>
              {user.isGuest
                ? "Signing out ends access to this guest account on this device."
                : "Sign out of Evenly on this device."}
            </p>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="outline" size="sm">
              <LogOut size={15} />
              Sign out
            </Button>
          </form>
        </div>
      </GlassCard>
    </>
  );
}
