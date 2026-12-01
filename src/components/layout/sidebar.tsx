"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  LayoutDashboard,
  UsersRound,
  Columns3,
  NotebookPen,
  ChartNoAxesCombined,
  CircleCheck,
  Settings2,
  Menu,
  X,
  ChevronDown,
  CloudSun,
} from "lucide-react";
import { Brand } from "./brand";
import { Avatar } from "@/components/ui/avatar";

import { cn } from "@/lib/utils";
import type { User } from "@/types";
const primaryLinks = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Groups", href: "/groups", icon: UsersRound },
];
const featureLinks = [
  { label: "Task Board", route: "board", icon: Columns3 },
  { label: "Meeting Notes", route: "meetings", icon: NotebookPen },
  { label: "Contributions", route: "contributions", icon: ChartNoAxesCombined },
  { label: "Check-ins", route: "check-ins", icon: CircleCheck },
];
const mobileQuery = "(max-width: 760px)";
function subscribeToViewport(callback: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function isMobileViewport() {
  return window.matchMedia(mobileQuery).matches;
}
function serverViewport() {
  return false;
}

export function Sidebar({
  user,
  groups,
  preview = false,
}: {
  preview?: boolean;
  user: User;
  groups: { id: string; name: string }[];
}) {
  const path = usePathname();
  const mobile = useSyncExternalStore(
    subscribeToViewport,
    isMobileViewport,
    serverViewport,
  );
  const [open, setOpen] = useState(false);
  const groupId = path.match(/^\/groups\/([^/]+)/)?.[1] ?? groups[0]?.id;
  const links = [
    ...primaryLinks.map((item) =>
      preview && item.href === "/dashboard"
        ? { ...item, href: "/preview" }
        : item,
    ),
    ...featureLinks.map((item) => ({
      ...item,
      href: groupId ? `/groups/${groupId}/${item.route}` : "/groups",
    })),
  ];
  return (
    <>
      <div className="mobile-topbar">
        <Brand href={preview ? "/preview" : "/dashboard"} />
        <button
          id="navigation-toggle"
          className="button button-ghost button-icon"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="workspace-sidebar"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        id="workspace-sidebar"
        inert={mobile && !open}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
            document.getElementById("navigation-toggle")?.focus();
          }
        }}
        className={cn("sidebar", open && "sidebar-open")}
      >
        <div className="sidebar-brand">
          <Brand href={preview ? "/preview" : "/dashboard"} />
        </div>
        <div className="workspace-picker">
          <span className="workspace-monogram">D</span>
          <span>
            <strong>My workspace</strong>
            <small>Davidson College</small>
          </span>
          <ChevronDown size={15} />
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav aria-label="Main navigation">
          {links.map(({ label, href, icon: Icon }) => {
            const active =
              path === href ||
              (href === "/groups" &&
                /^\/groups\/[^/]+(?:\/assignment|\/allocation)?$/.test(path));
            return (
              <Link
                key={label}
                href={href}
                onClick={() => setOpen(false)}
                className={cn("nav-item", active && "active")}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={19} strokeWidth={1.7} />
                {label}
                {label === "My Groups" && (
                  <span className="nav-count">{groups.length}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <CloudSun size={27} strokeWidth={1.3} />
            <p>
              A little structure.
              <br />
              <strong>A lot less stress.</strong>
            </p>
            <span>You’ve got this, together.</span>
          </div>
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className={cn("nav-item", path === "/settings" && "active")}
            aria-current={path === "/settings" ? "page" : undefined}
          >
            <Settings2 size={19} />
            Settings
          </Link>
          <Link
            href="/settings"
            className="profile-link"
            onClick={() => setOpen(false)}
          >
            <Avatar user={user} />
            <span>
              <strong>{user.name}</strong>
              <small>Student workspace</small>
            </span>
            <ChevronDown size={14} />
          </Link>
        </div>
      </aside>
    </>
  );
}
