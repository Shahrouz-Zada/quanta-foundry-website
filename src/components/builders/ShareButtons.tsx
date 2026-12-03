'use client';

import { useState } from 'react';
import { Check, Link2, Linkedin } from 'lucide-react';

/** "Share on LinkedIn" and "Copy the link" for a public project page. */
export default function ShareButtons({ shareUrl, pageUrl, labels }: { shareUrl: string; pageUrl: string; labels: { share: string; copy: string; copied: string } }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <a
        href={shareUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-full bg-[#0A66C2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004182]"
        data-testid="share-linkedin"
      >
        <Linkedin className="h-4 w-4" aria-hidden="true" />
        {labels.share}
      </a>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(pageUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            window.prompt(labels.copy, pageUrl);
          }
        }}
        className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-gray-200 hover:border-white/40"
        data-testid="copy-link"
      >
        {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Link2 className="h-4 w-4" aria-hidden="true" />}
        <span role="status">{copied ? labels.copied : labels.copy}</span>
      </button>
    </>
  );
}
