import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@/types";
import { avatarIdentity } from "@/lib/projects/mapping";

// The signed-in user's profile, shaped like the UI's existing `User` type so
// components (Avatar, sidebar) work unchanged. Cached per request.
export const getCurrentUser = cache(async (): Promise<User> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", userId)
    .single();

  const email = (claims.claims.email as string | undefined) ?? "";
  const name = profile?.display_name || email.split("@")[0] || "You";

  return {
    isGuest: Boolean(claims.claims.app_metadata?.temporary_preview),
    id: userId,
    name,
    ...avatarIdentity(userId, name),
    email,
    skills: [],
    availability: 0,
  };
});
