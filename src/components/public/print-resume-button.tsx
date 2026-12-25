"use client";

import { Printer } from "lucide-react";

export function PrintResumeButton() {
  return (
    <button type="button" className="secondary-button" onClick={() => window.print()}>
      <Printer size={15} /> พิมพ์ / บันทึกเป็น PDF
    </button>
  );
}
