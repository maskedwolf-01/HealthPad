import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-[#E7E7E7]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <img
              src="/images/logo-blue.png"
              alt="HealthPad"
              className="h-6 w-auto object-contain"
            />
            <p className="text-xs text-[#666666]">Your Health. Unified.</p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-[#101010]">
            <Link href="/about" className="hover:text-[#006EFF] transition-colors">
              Why HealthPad
            </Link>
            <Link
              href="/how-it-works"
              className="hover:text-[#006EFF] transition-colors"
            >
              How it works
            </Link>
            <Link href="/privacy" className="hover:text-[#006EFF] transition-colors">
              Privacy
            </Link>
            <Link href="/login" className="hover:text-[#006EFF] transition-colors">
              Log in
            </Link>
          </div>
        </div>

        <div className="h-px bg-[#E7E7E7]" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] text-[#666666]">
          <p>© 2026 HealthPad. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-[#101010]">
              Privacy policy
            </Link>
            <Link href="/privacy" className="hover:text-[#101010]">
              Terms of use
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
