import type { ReactNode } from "react";
import Link from "next/link";
import { Inbox, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
export function GlassCard({
  children,
  className = "",
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section className={cn("glass-card", className)} {...props}>
      {children}
    </section>
  );
}
export function DashboardCard({
  title,
  icon: Icon,
  children,
  href,
  linkLabel = "View all",
  className,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
  href?: string;
  linkLabel?: string;
  className?: string;
}) {
  return (
    <GlassCard className={className}>
      <div className="card-heading">
        <h2>
          <Icon size={18} strokeWidth={1.7} />
          {title}
        </h2>
        {href && (
          <Link className="text-link" href={href}>
            {linkLabel}
          </Link>
        )}
      </div>
      {children}
    </GlassCard>
  );
}
export function StatusBadge({
  children,
  tone = "blue",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={cn("status-badge", `tone-${tone}`)}>{children}</span>;
}
export function ProgressBar({
  value,
  label,
  tone = "blue",
}: {
  value: number;
  label: string;
  tone?: string;
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className={cn("progress-track", `tone-${tone}`)}
    >
      <span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="empty-state">
      <Inbox size={28} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
