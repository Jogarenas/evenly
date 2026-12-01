import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/layout/brand";
import { GuestEntry } from "@/components/auth/guest-entry";
export const metadata: Metadata = {
  title: "Temporary guest workspace",
  robots: { index: false, follow: false },
};
export default function PreviewPage() {
  return (
    <div className="login-page">
      <header>
        <Brand />
        <Link href="/login">Email sign-in</Link>
      </header>
      <main className="mx-auto my-16 max-w-lg">
        <section className="login-card">
          <h1>A workspace to try together.</h1>
          <p className="section-description mt-4">
            Open a private guest workspace with saved projects, tasks, and live
            AI. You won’t need an email sign-in step.
          </p>
          <GuestEntry />
          <p className="form-hint mt-5">
            Temporary development access. Your changes are saved in this
            browser’s guest account. Keep its cookies to return; live AI uses
            the workspace’s normal quotas.
          </p>
        </section>
      </main>
    </div>
  );
}
