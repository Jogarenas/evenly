"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createGuestIdentity, seedGuestWorkspace } from "@/lib/guest/provision";
import { guestPreviewEnabled } from "@/lib/guest/config";
import { AppError } from "@/lib/http/errors";

export interface GuestEntryState {
  error?: string;
}
const entries = new Map<string, { count: number; resetAt: number }>();
export async function startGuestWorkspace(): Promise<GuestEntryState> {
  if (!guestPreviewEnabled())
    return {
      error: "Temporary guest access is currently closed. Please sign in.",
    };
  try {
    const client = await createClient();
    const { data } = await client.auth.getUser();
    let user = data.user;
    if (!user) {
      const requestHeaders = await headers();
      const address =
        requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
      const key = createHmac(
        "sha256",
        process.env.SUPABASE_SERVICE_ROLE_KEY ?? "guest-preview",
      )
        .update(address)
        .digest("hex");
      const now = Date.now();
      for (const [key, value] of entries)
        if (value.resetAt <= now) entries.delete(key);
      const entry = entries.get(key) ?? { count: 0, resetAt: now + 3600000 };
      if (entry.count >= 5)
        return {
          error:
            "Too many new guest sessions. Reuse your existing workspace or try again in an hour.",
        };
      entries.set(key, { ...entry, count: entry.count + 1 });
      const admin = createAdminClient();
      user = await createGuestIdentity(admin);
      const link = await admin.auth.admin.generateLink({
        type: "magiclink",
        email: user.email!,
      });
      if (link.error || !link.data.properties?.hashed_token)
        throw new AppError(
          "GUEST_SIGN_IN_FAILED",
          "Guest access could not be started. Please try again.",
          503,
        );
      const session = await client.auth.verifyOtp({
        type: "magiclink",
        token_hash: link.data.properties.hashed_token,
      });
      if (session.error)
        throw new AppError(
          "GUEST_SIGN_IN_FAILED",
          "Guest access could not be started. Please try again.",
          503,
        );
    }
    if (
      user.app_metadata.temporary_preview &&
      !user.app_metadata.preview_seeded
    ) {
      const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/New_York",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
      await seedGuestWorkspace(createAdminClient(), user.id, today);
      // Refresh the signed cookie after the server stamps the completed setup.
      await client.auth.refreshSession();
    }
  } catch (error) {
    console.error("Guest entry failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      error:
        error instanceof AppError
          ? error.message
          : "Guest access is unavailable. Check that Supabase is running and try again.",
    };
  }
  redirect("/dashboard");
}
