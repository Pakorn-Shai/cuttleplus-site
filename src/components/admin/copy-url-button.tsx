"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function CopyUrlButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <button className="secondary-button" type="button" onClick={handleCopy} style={{ fontSize: ".8rem", padding: "6px 10px" }}>
      {copied ? <><Check size={13} /> คัดลอกแล้ว</> : <><Copy size={13} /> คัดลอก URL</>}
    </button>
  );
}
