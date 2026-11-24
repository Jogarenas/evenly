import Link from "next/link";
import { Cloud } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function NotFound() {
  return (
    <main className="not-found">
      <Cloud size={52} strokeWidth={1} />
      <p className="eyebrow">A LITTLE OFF COURSE</p>
      <h1>This page drifted away.</h1>
      <p>Let’s find our way back to your workspace.</p>
      <Button asChild>
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </main>
  );
}
