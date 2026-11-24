"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Columns3,
  NotebookPen,
  UsersRound,
  ChartNoAxesCombined,
  CircleCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
const tabs = [
  { label: "Overview", route: "", icon: LayoutDashboard },
  { label: "Assignment", route: "/assignment", icon: FileText },
  { label: "Board", route: "/board", icon: Columns3 },
  { label: "Meetings", route: "/meetings", icon: NotebookPen },
  { label: "Allocation", route: "/allocation", icon: UsersRound },
  {
    label: "Contributions",
    route: "/contributions",
    icon: ChartNoAxesCombined,
  },
  { label: "Check-ins", route: "/check-ins", icon: CircleCheck },
];
export function GroupNav({ id }: { id: string }) {
  const pathname = usePathname();
  return (
    <nav className="group-nav" aria-label="Group navigation">
      {tabs.map(({ label, route, icon: Icon }) => {
        const href = `/groups/${id}${route}`;
        return (
          <Link
            className={cn("group-tab", pathname === href && "active")}
            key={label}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
          >
            <Icon size={16} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
