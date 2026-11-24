import type { Metadata } from "next";
import Link from "next/link";
import { CloudSun, Check, Mail } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { Input } from "@/components/ui/input";
import { PreviewAction } from "@/components/ui/preview-action";
import { Button } from "@/components/ui/button";
import { AvatarGroup } from "@/components/ui/avatar";
import { users } from "@/mocks/data";
export const metadata: Metadata = { title: "Welcome" };
export default function LoginPage() {
  return (
    <div className="login-page">
      <header>
        <Brand />
        <Link href="/dashboard">Explore the preview</Link>
      </header>
      <main className="login-main">
        <section className="login-story">
          <span className="login-eyebrow">
            <CloudSun size={19} />A LITTLE MORE TOGETHER
          </span>
          <h1>
            Good work.
            <br />
            Shared fairly.
            <br />
            <span>Room to breathe.</span>
          </h1>
          <p>
            Big assignments feel a little lighter when everyone has a clear
            place to start.
          </p>
          <div className="login-team">
            <AvatarGroup users={users} />
            <span>
              Your projects. Your people.
              <br />
              <strong>A calmer way forward.</strong>
            </span>
          </div>
          <div className="login-floating-card">
            <span className="floating-check">
              <Check size={20} />
            </span>
            <div>
              <strong>Progress feels better together.</strong>
              <p>A little structure makes space for a lot more.</p>
            </div>
          </div>
        </section>
        <section className="login-card">
          <span className="feature-icon tone-blue">
            <CloudSun size={28} />
          </span>
          <h2>A fresh start.</h2>
          <p>Welcome to your space for working together.</p>
          <div className="form-stack">
            <label>
              College email
              <Input
                type="email"
                placeholder="you@college.edu"
                autoComplete="email"
              />
            </label>
            <PreviewAction
              className="w-full"
              title="Email sign-in preview"
              description="Authentication isn’t connected in this UI foundation. You can explore the sample workspace without signing in."
            >
              <Mail size={17} />
              Continue with email
            </PreviewAction>
            <div className="login-divider">
              <span />
              or
              <span />
            </div>
            <PreviewAction
              className="w-full"
              variant="outline"
              title="Google sign-in preview"
              description="Google authentication will be connected in a future phase. No sign-in request has been sent."
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.2 3-7.4Z"
                />
                <path
                  fill="#34A853"
                  d="M12 22c2.7 0 5-.9 6.6-2.4L15.4 17c-.9.6-2 1-3.4 1-2.6 0-4.8-1.7-5.6-4H3.1v2.6A10 10 0 0 0 12 22Z"
                />
                <path
                  fill="#FBBC05"
                  d="M6.4 14a6 6 0 0 1 0-4V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.9 5.4L6.4 10c.8-2.3 3-4 5.6-4Z"
                />
              </svg>
              Continue with Google
            </PreviewAction>
            <p className="form-hint text-center">
              This is a visual prototype. Sign-in isn’t active.
            </p>
            <Button asChild variant="ghost" className="w-full">
              <Link href="/dashboard">Take a look around</Link>
            </Button>
          </div>
        </section>
      </main>
      <footer>
        A little structure. A lot less stress. <span>Evenly · UI preview</span>
      </footer>
    </div>
  );
}
