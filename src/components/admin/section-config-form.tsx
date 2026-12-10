"use client";

import { useActionState } from "react";
import { saveSectionAction } from "@/app/admin/sections/actions";

export function SectionConfigForm({ section, label, config }: { section: string; label: string; config: string }) {
  const [state, action, pending] = useActionState(saveSectionAction, { message: "" });
  return <form className="admin-panel section-config-form" action={action}>
    <input type="hidden" name="section" value={section} />
    <div className="panel-head"><h3>{label}</h3></div>
    <div className="panel-body">
      <label className="import-field">ข้อมูลที่อนุมัติให้เผยแพร่
        <textarea name="config" rows={12} defaultValue={config} spellCheck={false} required />
      </label>
      <button className="primary-button" disabled={pending}>{pending ? "กำลังบันทึก" : "บันทึก"}</button>
      {state.message && <p className="admin-notice error" role="alert">{state.message}</p>}
    </div>
  </form>;
}
