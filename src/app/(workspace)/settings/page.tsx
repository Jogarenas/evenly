import type { Metadata } from "next";
import {
  UserRound,
  SlidersHorizontal,
  Bell,
  ShieldCheck,
  LogOut,
  Download,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { GlassCard } from "@/components/ui/surfaces";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { PreviewAction } from "@/components/ui/preview-action";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "@/app/auth/actions";
export const metadata: Metadata = { title: "Settings" };
function Preference({
  title,
  description,
  checked = false,
}: {
  title: string;
  description: string;
  checked?: boolean;
}) {
  return (
    <label className="preference-row">
      <span>
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <span className="toggle">
        <input
          type="checkbox"
          role="switch"
          defaultChecked={checked}
          aria-label={title}
        />
        <span />
      </span>
    </label>
  );
}
export default async function SettingsPage() {
  const currentUser = await getCurrentUser();
  const [firstName = "", ...rest] = currentUser.name.split(" ");
  const lastName = rest.join(" ");
  return (
    <>
      <PageHeader
        eyebrow="MAKE YOURSELF AT HOME"
        title="Your space, your way."
        description="A few preferences to help you find your own rhythm."
        actions={<PreviewAction>Save preferences</PreviewAction>}
      />
      <div className="feature-grid">
        <div className="feature-stack">
          <GlassCard>
            <div className="card-heading">
              <h2>
                <UserRound size={18} />
                Profile
              </h2>
            </div>
            <div className="settings-profile">
              <Avatar user={currentUser} size="lg" />
              <div>
                <strong>{currentUser.name}</strong>
                <p>Davidson College</p>
              </div>
              <PreviewAction variant="outline" size="sm">
                Change photo
              </PreviewAction>
            </div>
            <div className="form-stack">
              <div className="form-two-col">
                <label>
                  First name
                  <Input defaultValue={firstName} autoComplete="given-name" />
                </label>
                <label>
                  Last name
                  <Input defaultValue={lastName} autoComplete="family-name" />
                </label>
              </div>
              <label>
                College email
                <Input
                  type="email"
                  defaultValue={currentUser.email}
                  autoComplete="email"
                />
              </label>
              <label>
                School
                <Input defaultValue="Davidson College" />
              </label>
              <p className="form-hint">
                This is a mock profile. Changes aren’t saved.
              </p>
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
                <Select defaultValue="America/New_York">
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
                <Select defaultValue="monday">
                  <option value="monday">Monday</option>
                  <option value="sunday">Sunday</option>
                </Select>
              </label>
              <label>
                Appearance
                <Select defaultValue="cloud">
                  <option value="cloud">Cloud · Light</option>
                </Select>
              </label>
            </div>
          </GlassCard>
        </div>
        <div className="feature-stack">
          <GlassCard>
            <div className="card-heading">
              <h2>
                <Bell size={18} />
                Stay in the loop
              </h2>
            </div>
            <p className="section-description">
              A preview of the updates you’ll be able to choose.
            </p>
            <Preference
              title="Weekly check-in reminders"
              description="A little nudge to share your progress."
              checked
            />
            <Preference
              title="Task updates"
              description="When something you’re working on changes."
              checked
            />
            <Preference
              title="Upcoming deadlines"
              description="A heads-up before milestones arrive."
              checked
            />
            <Preference
              title="Team activity"
              description="New notes and updates from your group."
            />
            <p className="form-hint mt-5">
              Preferences are for preview. No notifications are sent.
            </p>
          </GlassCard>
          <GlassCard>
            <div className="card-heading">
              <h2>
                <ShieldCheck size={18} />
                Account & data
              </h2>
            </div>
            <div className="account-action">
              <div>
                <h3>Your workspace data</h3>
                <p>Keep a copy of your project history.</p>
              </div>
              <PreviewAction variant="outline" size="sm">
                <Download size={15} />
                Export
              </PreviewAction>
            </div>
            <div className="account-action">
              <div>
                <h3>Sign out</h3>
                <p>Sign out of Evenly on this device.</p>
              </div>
              <form action={signOut}>
                <Button type="submit" variant="outline" size="sm">
                  <LogOut size={15} />
                  Sign out
                </Button>
              </form>
            </div>
            <div className="account-action">
              <div>
                <h3>Delete account</h3>
                <p>A preview control. No data is deleted.</p>
              </div>
              <PreviewAction
                variant="destructive"
                size="sm"
                title="Account deletion preview"
                description="There is no real account or stored data in this prototype. Account and data deletion will be added with the backend."
              >
                <Trash2 size={15} />
                Delete
              </PreviewAction>
            </div>
          </GlassCard>
        </div>
      </div>
    </>
  );
}
