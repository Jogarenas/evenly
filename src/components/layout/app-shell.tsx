import type { ReactNode } from "react";
import { Cloud } from "lucide-react";
import { Sidebar } from "./sidebar";
import Link from "next/link";
import type { User } from "@/types";
export function AppShell({
  children,
  user,
  groups,
}: {
  children: ReactNode;
  user: User;
  groups: { id: string; name: string }[];
}) {
  return (
    <div className="app-frame">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Sidebar user={user} groups={groups} />
      <div className="workspace">
        <header className="workspace-topbar">
          <span>
            <Cloud size={16} /> A little more in sync.
          </span>
          <div>
            <span className="preview-label">
              {user.isGuest ? "Guest workspace" : "Your workspace"}
            </span>
            <Link href="/groups" className="topbar-link">
              Fall semester 2026
            </Link>
          </div>
        </header>
        <main id="main-content" className="main-content">
          {user.isGuest && (
            <p
              className="form-hint mb-5 rounded-xl border border-sky-100 bg-sky-50 p-3"
              role="note"
            >
              Temporary guest workspace · Changes are saved. AI runs live with
              normal usage limits. Keep this browser’s cookies to return.
            </p>
          )}
          {children}
        </main>
        <footer className="workspace-footer">
          <span>Made for the way you work together.</span>
          <span>Evenly · Together, clearly</span>
        </footer>
      </div>
    </div>
  );
}
