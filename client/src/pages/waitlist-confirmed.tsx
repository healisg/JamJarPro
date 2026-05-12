import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Check, Copy, ExternalLink, Users, Gift, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WaitlistEntry {
  referralCode: string;
  referralCount: number;
  maskedEmail: string;
  role: string;
}

function EditorialWordmark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sz = size === "lg" ? "text-[28px]" : size === "sm" ? "text-base" : "text-[22px]";
  return (
    <span className="flex items-baseline gap-1.5" aria-label="JamJar Pro">
      <span className={`font-['Playfair_Display'] text-[#f5f5dc] ${sz} leading-none font-normal tracking-tight`}>JamJar</span>
      <span className={`font-['Playfair_Display'] italic text-amber-400 ${sz} leading-none font-normal tracking-tight`}>Pro</span>
      <span className={`font-['Playfair_Display'] text-amber-400 ${sz} leading-none -ml-0.5`}>.</span>
    </span>
  );
}

export default function WaitlistConfirmed() {
  const [location] = useLocation();
  const [entry, setEntry] = useState<WaitlistEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');

  useEffect(() => {
    if (!code) {
      setError('No referral code provided.');
      setLoading(false);
      return;
    }
    fetch(`/api/waitlist/by-code/${code}`)
      .then((r) => {
        if (!r.ok) throw new Error('Not found');
        return r.json();
      })
      .then((data) => {
        setEntry(data);
        setLoading(false);
      })
      .catch(() => {
        setError('Referral code not found. Please check the link in your email.');
        setLoading(false);
      });
  }, [code]);

  const referralLink = entry
    ? `${window.location.origin}/waitlist?ref=${entry.referralCode}`
    : '';

  const checklistUrl = '/downloads/musicians-tax-deduction-checklist.pdf';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const el = document.createElement('textarea');
      el.value = referralLink;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const progress = entry ? Math.min(entry.referralCount, 3) : 0;
  const progressPct = (progress / 3) * 100;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "radial-gradient(ellipse at 30% 20%, #14101a 0%, #0a0a0f 60%, #050507 100%)" }}
    >
      {/* Nav */}
      <header className="w-full px-6 py-4 flex items-center justify-between border-b border-white/8 bg-[#0a0a0f]/80 backdrop-blur-sm">
        <a href="/" className="inline-block hover:opacity-80 transition-opacity">
          <EditorialWordmark />
        </a>
        <a
          href="/"
          className="text-xs font-mono uppercase tracking-[0.2em] text-[#f5f5dc]/40 hover:text-amber-400/80 transition-colors flex items-center gap-1.5"
        >
          Back to site <ArrowRight className="h-3.5 w-3.5" />
        </a>
      </header>

      <main className="flex-1 flex items-start justify-center px-4 py-12">
        {loading ? (
          <div className="flex flex-col items-center gap-4 mt-20">
            <div className="w-10 h-10 border-2 border-amber-400/20 border-t-amber-400/60 rounded-full animate-spin" />
            <p className="text-[#f5f5dc]/40 text-sm font-mono">Loading your referral details…</p>
          </div>
        ) : error ? (
          <div className="max-w-md w-full mt-20 text-center">
            <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">🔗</span>
            </div>
            <h1 className="text-xl font-['Playfair_Display'] text-[#f5f5dc] mb-2">Link not found</h1>
            <p className="text-[#f5f5dc]/50 text-sm mb-6">{error}</p>
            <a href="/" className="text-xs font-mono uppercase tracking-[0.2em] text-amber-400/70 hover:text-amber-400 transition-colors">
              ← Return to homepage
            </a>
          </div>
        ) : entry ? (
          <div className="max-w-2xl w-full space-y-4">

            {/* Success banner */}
            <div className="bg-[#0f0c14] border border-white/10 p-8 text-center"
              style={{ boxShadow: "0 0 0 1px rgba(245,158,11,0.06)" }}>
              <div className="w-14 h-14 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mx-auto mb-4">
                <Check className="h-7 w-7 text-green-400" />
              </div>
              <h1 className="text-2xl font-['Playfair_Display'] text-[#f5f5dc] mb-2">You're on the list.</h1>
              <p className="text-[#f5f5dc]/50 text-sm">
                We'll email <span className="text-[#f5f5dc]/80">{entry.maskedEmail}</span> when early access opens.
              </p>
            </div>

            {/* Free checklist */}
            <div className="bg-[#0f0c14] border border-green-500/20 p-6 flex items-start gap-4">
              <div className="w-10 h-10 rounded-sm bg-green-500/10 border border-green-500/20 flex items-center justify-center flex-shrink-0">
                <Gift className="h-5 w-5 text-green-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold text-[#f5f5dc] mb-1 text-sm">Your free gift is ready</h2>
                <p className="text-sm text-[#f5f5dc]/55 mb-3">
                  Download the <strong className="text-[#f5f5dc]/80">Musicians' Tax Deduction Checklist</strong> — the most commonly missed UK deductions for self-employed musicians.
                </p>
                <a
                  href={checklistUrl}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white text-xs font-mono uppercase tracking-[0.15em] px-4 py-2.5 transition-colors"
                >
                  Download Checklist (PDF)
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* Referral section */}
            <div className="bg-[#0f0c14] border border-white/10 p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-sm bg-amber-400/10 border border-amber-400/20 flex items-center justify-center flex-shrink-0">
                  <Users className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <h2 className="font-semibold text-[#f5f5dc] text-sm">Refer 3 musicians → 6 months Pro free</h2>
                  <p className="text-xs text-[#f5f5dc]/40 font-mono mt-0.5">Share your link with bandmates and fellow musicians</p>
                </div>
              </div>

              {/* Progress */}
              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#f5f5dc]/50">Your referrals</span>
                  <span className="text-xs font-mono font-bold text-amber-400">{progress} / 3</span>
                </div>
                <div className="h-1.5 bg-white/5 border border-white/8 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all duration-700"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                {progress >= 3 ? (
                  <p className="text-xs text-green-400 font-mono mt-2 flex items-center gap-1">
                    <Check className="h-3.5 w-3.5" /> Milestone reached — check your email for your Pro unlock code.
                  </p>
                ) : (
                  <p className="text-xs text-[#f5f5dc]/30 font-mono mt-2">
                    {3 - progress} more referral{3 - progress !== 1 ? 's' : ''} needed to unlock 6 months of Pro
                  </p>
                )}
              </div>

              {/* Referral link */}
              <div className="mb-4">
                <label className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#f5f5dc]/40 block mb-2">
                  Your referral link
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0 bg-white/[0.03] border border-white/10 px-3 py-2.5 text-xs text-[#f5f5dc]/70 font-mono truncate">
                    {referralLink}
                  </div>
                  <Button
                    onClick={handleCopy}
                    variant="outline"
                    size="sm"
                    className="flex-shrink-0 gap-1.5 border-white/15 bg-transparent text-[#f5f5dc]/60 hover:text-[#f5f5dc] hover:border-amber-400/40 hover:bg-amber-400/5 rounded-none"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 text-green-400" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Share options */}
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    label: "WhatsApp",
                    href: `https://wa.me/?text=${encodeURIComponent(`Join me on JamJar Pro — the finance app built for musicians! Sign up here: ${referralLink}`)}`,
                  },
                  {
                    label: "X / Twitter",
                    href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(`Just joined the @JamJarPro waitlist — the finance app built for musicians. Grab your spot: ${referralLink}`)}`,
                  },
                  {
                    label: "Facebook",
                    href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralLink)}`,
                  },
                  {
                    label: "Email a bandmate",
                    href: `mailto:?subject=${encodeURIComponent('Join me on JamJar Pro')}&body=${encodeURIComponent(`Hey!\n\nI just signed up for JamJar Pro — a finance app built specifically for musicians. It handles gigs, invoices, expenses, and tax.\n\nYou can join the waitlist here:\n${referralLink}\n\nSee you there!`)}`,
                  },
                ].map(({ label, href }) => (
                  <a
                    key={label}
                    href={href}
                    target={label !== "Email a bandmate" ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.15em] px-3 py-1.5 border border-white/12 text-[#f5f5dc]/50 hover:border-amber-400/40 hover:text-amber-400/80 hover:bg-amber-400/5 transition-colors"
                  >
                    {label}
                  </a>
                ))}
              </div>
            </div>

            {/* What's coming */}
            <div className="bg-[#0f0c14] border border-white/8 p-6">
              <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-amber-400/70 mb-4">What you'll get with JamJar Pro</p>
              <ul className="space-y-2.5">
                {[
                  'Gig pipeline — track every booking from enquiry to payment',
                  'Invoice builder — professional invoices in seconds',
                  'Expense tracking — snap receipts, auto-categorise',
                  'UK tax tools — estimate Self Assessment, track what to set aside',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#f5f5dc]/65">
                    <span className="text-amber-400/70 mt-0.5 font-mono">→</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

          </div>
        ) : null}
      </main>

      <footer className="py-5 border-t border-white/8 text-center">
        <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#f5f5dc]/25">
          © 2026 JamJar Pro — Built for musicians, by musicians
        </p>
      </footer>
    </div>
  );
}
