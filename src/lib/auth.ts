import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@/types";

const AVATAR_COLORS = ["blue", "peach", "sage", "lavender"] as const;

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join("") || "?"
  );
}

// Stable color per user so their avatar looks the same everywhere.
function colorFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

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
    id: userId,
    name,
    initials: initialsFor(name),
    email,
    color: colorFor(userId),
    skills: [],
    availability: 0,
  };
});
