import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { listProjectGroups } from "@/lib/projects/server";
import {
  preferencesSchema,
  defaultPreferences,
} from "@/lib/projects/preferences";
import { ProfileSettings } from "@/components/groups/profile-settings";
export const metadata: Metadata = { title: "Settings" };
export default async function SettingsPage() {
  const [user, groups, client] = await Promise.all([
    getCurrentUser(),
    listProjectGroups(),
    createClient(),
  ]);
  const { data } = await client.auth.getUser();
  const preferences = preferencesSchema.safeParse(
    data.user?.user_metadata.account_preferences,
  );
  return (
    <ProfileSettings
      user={user}
      initialPreferences={
        preferences.success ? preferences.data : defaultPreferences
      }
      workspaceData={{ profile: user, groups }}
    />
  );
}
