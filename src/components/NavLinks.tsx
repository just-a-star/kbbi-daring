"use client";

import React from "react";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Kamus" },
  { href: "/baku", label: "Kata Baku" },
  { href: "/rima", label: "Rima" },
  { href: "/bidang", label: "Bidang" },
  { href: "/imbuhan", label: "Imbuhan" },
  { href: "/kelas", label: "Kelas Kata" },
  { href: "/tentang-kamus", label: "Tentang" },
  { href: "/v1/docs", label: "API" },
];

export default function NavLinks() {
  const pathname = usePathname() || "/";

  return (
    <nav className="nav-links" aria-label="Navigasi utama">
      {LINKS.map(({ href, label }) => {
        const active =
          href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <a
            key={href}
            href={href}
            className={active ? "nav-pill is-active" : "nav-pill"}
            aria-current={active ? "page" : undefined}
          >
            {label}
          </a>
        );
      })}
    </nav>
  );
}
