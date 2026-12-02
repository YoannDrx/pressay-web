"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({ links }: { links: readonly (readonly string[])[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Administration">
      {links.map(([href, label]) => {
        const current =
          path === href || (href !== "/admin" && path.startsWith(href + "/"));
        return (
          <Link
            key={href}
            href={href}
            prefetch={false}
            aria-current={current ? "page" : undefined}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminEnrollmentLink({ label }: { label: string }) {
  const path = usePathname();
  return (
    <Link
      className="button"
      href={`/account/security?fromAdmin=${encodeURIComponent(path)}#authenticator`}
    >
      {label}
    </Link>
  );
}
