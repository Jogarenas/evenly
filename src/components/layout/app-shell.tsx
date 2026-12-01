import type { ReactNode } from "react";
import { Cloud } from "lucide-react";
import { Sidebar } from "./sidebar";
import Link from "next/link";
import type { User } from "@/types";
export function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user: User;
}) {
  return (
    <div className="app-frame">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Sidebar user={user} />
      <div className="workspace">
        <header className="workspace-topbar">
          <span>
            <Cloud size={16} /> A little more in sync.
          </span>
          <div>
            <span className="preview-label">Sample workspace</span>
            <Link href="/groups" className="topbar-link">
              Fall semester 2026
            </Link>
          </div>
        </header>
        <main id="main-content" className="main-content">
          {children}
        </main>
        <footer className="workspace-footer">
          <span>Made for the way you work together.</span>
          <span>Evenly · UI preview</span>
        </footer>
      </div>
    </div>
  );
}
