"use client";

import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { createAgentKeyAction } from "@/app/admin/agent/actions";

export function AgentKeyCreator() {
  const [name, setName] = useState("");
  const [draftWrite, setDraftWrite] = useState(true);
  const [mediaUpload, setMediaUpload] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [createdKey, setCreatedKey] = useState<{ rawKey: string; keyName: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const fd = new FormData();
    fd.set("name", name);
    if (draftWrite) fd.append("scopes", "draft:write");
    if (mediaUpload) fd.append("scopes", "media:upload");
    try {
      const res = await createAgentKeyAction(fd);
      if (res.error) {
        setError(res.error);
      } else if (res.rawKey && res.keyName) {
        setCreatedKey({ rawKey: res.rawKey, keyName: res.keyName });
        setName("");
      }
    } finally {
      setPending(false);
    }
  }

  async function copyKey() {
    if (!createdKey) return;
    await navigator.clipboard.writeText(createdKey.rawKey);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="panel-body">
      <form onSubmit={handleSubmit} className="taxonomy-form">
        <label>
          ชื่อ Agent / Pipeline
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="เช่น Notion Daily Writer, Codex Agent"
            required
            maxLength={100}
          />
        </label>
        <div className="agent-scope-checks">
          <span>สิทธิ์ที่อนุญาต (ไม่สามารถ Publish หรือลบข้อมูลได้):</span>
          <label className="checkbox-inline">
            <input type="checkbox" checked={draftWrite} onChange={(e) => setDraftWrite(e.target.checked)} />
            <code>draft:write</code> — สร้าง/อัปเดต Draft & ส่งเข้าคิวตรวจ
          </label>
          <label className="checkbox-inline">
            <input type="checkbox" checked={mediaUpload} onChange={(e) => setMediaUpload(e.target.checked)} />
            <code>media:upload</code> — อัปโหลดรูปภาพ / SVG / PDF
          </label>
        </div>
        {error && <p className="upload-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={pending}>
          <KeyRound size={15} /> {pending ? "กำลังสร้างคีย์..." : "สร้าง Agent API Key"}
        </button>
      </form>

      {createdKey && (
        <div className="agent-new-key-banner" role="status">
          <strong>สร้าง API Key สำหรับ &ldquo;{createdKey.keyName}&rdquo; สำเร็จ!</strong>
          <p>คัดลอกเก็บไว้ตอนนี้ทันที ระบบจะไม่แสดงคีย์เต็มอีกเพื่อความปลอดภัย:</p>
          <div className="agent-key-copy-row">
            <code>{createdKey.rawKey}</code>
            <button type="button" className="secondary-button" onClick={() => void copyKey()}>
              {copied ? <><Check size={14} /> คัดลอกแล้ว</> : <><Copy size={14} /> คัดลอกคีย์</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
