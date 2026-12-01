import Link from "next/link";
export function Brand({ href = "/dashboard" }: { href?: string }) {
  return (
    <Link href={href} aria-label="Evenly home" className="brand">
      <svg
        viewBox="0 0 42 42"
        width="38"
        height="38"
        fill="none"
        aria-hidden="true"
      >
        <rect width="42" height="42" rx="14" fill="#5a9fe0" />
        <path
          d="M11 24.5c-2.3-3.8.3-8.3 4.5-8.3.8-5.6 9.1-6.1 10.7-.7 5.7-1.1 8.4 5.8 4.5 9H11Z"
          fill="white"
          fillOpacity=".96"
        />
        <path
          d="M12 29h17M16 33h9"
          stroke="white"
          strokeOpacity=".7"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span>
        evenly<span className="brand-dot">.</span>
      </span>
    </Link>
  );
}
