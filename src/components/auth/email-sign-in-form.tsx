"use client";
import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent"; email: string }
  | { kind: "error"; message: string };

// Magic-link sign-in: Supabase emails a one-time link that lands on
// /auth/callback. Locally, the email shows up in Mailpit instead of being sent.
export function EmailSignInForm({ initialError }: { initialError?: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>(
    initialError ? { kind: "error", message: initialError } : { kind: "idle" },
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim();
    if (!address) return;

    setStatus({ kind: "sending" });
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setStatus(
      error
        ? { kind: "error", message: error.message }
        : { kind: "sent", email: address },
    );
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      <label>
        College email
        <Input
          type="email"
          placeholder="you@college.edu"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      <Button
        type="submit"
        className="w-full"
        disabled={status.kind === "sending"}
      >
        <Mail size={17} />
        {status.kind === "sending" ? "Sending link…" : "Continue with email"}
      </Button>
      {status.kind === "sent" && (
        <p className="form-hint text-center" role="status">
          Check your email for a sign-in link sent to{" "}
          <strong>{status.email}</strong>.
        </p>
      )}
      {status.kind === "error" && (
        <p className="form-hint text-center" role="alert">
          {status.message}
        </p>
      )}
    </form>
  );
}
