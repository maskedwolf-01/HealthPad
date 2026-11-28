"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const navLinks = [
  { href: "/about", label: "Why HealthPad" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/privacy", label: "Privacy" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E7E7E7]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 h-18 sm:h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center shrink-0">
          <img
            src="/images/logo-blue.png"
            alt="HealthPad"
            className="h-6 sm:h-7 w-auto object-contain"
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm font-semibold transition-colors ${
                pathname === link.href
                  ? "text-[#006EFF]"
                  : "text-[#101010] hover:text-[#006EFF]"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/login"
            className="text-sm font-semibold text-[#101010] hover:text-[#006EFF] transition-colors"
          >
            Log in
          </Link>
          <Link
            href="/onboarding"
            className="px-6 py-2.5 rounded-full bg-[#006EFF] text-white text-sm font-semibold hover:bg-[#0058CC] transition-colors"
          >
            Get started
          </Link>
        </nav>

        {/* Mobile Toggle */}
        <button
          onClick={() => setOpen(!open)}
          className="md:hidden p-2 -mr-2 rounded-lg text-[#101010] hover:bg-[#EFF6FF] transition-colors"
          aria-label="Toggle navigation"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="md:hidden bg-white border-b border-[#E7E7E7] px-5 pt-2 pb-6 space-y-4">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`text-base font-semibold py-2.5 ${
                  pathname === link.href ? "text-[#006EFF]" : "text-[#101010]"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="text-base font-semibold py-2.5 text-[#101010]"
            >
              Log in
            </Link>
          </div>
          <Link
            href="/onboarding"
            onClick={() => setOpen(false)}
            className="block w-full text-center px-6 py-3.5 rounded-full bg-brand-gradient text-white text-sm font-semibold"
          >
            Get started
          </Link>
        </div>
      )}
    </header>
  );
}
