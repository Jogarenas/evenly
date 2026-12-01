"use client";
import { useActionState } from "react";
import { startGuestWorkspace } from "@/app/auth/guest-actions";
export function GuestEntry({ footer = false }: { footer?: boolean }) {
  const [state, action, pending] = useActionState(startGuestWorkspace, {});
  return (
    <form action={action} className={footer ? "text-right" : "form-stack"}>
      <button
        type="submit"
        disabled={pending}
        className={
          footer
            ? "cursor-pointer border-0 bg-transparent p-0 text-inherit underline-offset-4 hover:underline disabled:opacity-60"
            : "button button-primary"
        }
        title="Temporary guest workspace — no email sign-in needed"
        aria-label={
          footer ? "Evenly — enter temporary guest workspace" : undefined
        }
      >
        {pending
          ? "Opening workspace…"
          : footer
            ? "Evenly"
            : "Open guest workspace"}
      </button>
      {state.error && (
        <p role="alert" className="mt-2 max-w-sm text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
