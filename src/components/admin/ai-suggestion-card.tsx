"use client";

import { useState } from "react";
import { Check, CircleX, Lock, Pencil, RotateCcw } from "lucide-react";

export interface SuggestionChangeView {
  blockId: string;
  blockType: string;
  locked: boolean;
  origText: string;
  suggText: string;
  hasChange: boolean;
  reason: string;
  field: "replacementItems" | "replacementTitle" | "replacementText";
  editDefaultValue: string;
}

export interface AISuggestionCardProps {
  suggestionId: string;
  contentTitle: string;
  summary: string;
  model: string;
  originalTitle: string;
  originalExcerpt: string;
  proposedTitle: string;
  proposedExcerpt: string;
  changes: SuggestionChangeView[];
  reviewAction: (formData: FormData) => Promise<void>;
  editAction: (formData: FormData) => Promise<void>;
  restoreAction: (formData: FormData) => Promise<void>;
}

export function AISuggestionCard({
  suggestionId,
  contentTitle,
  summary,
  model,
  originalTitle,
  originalExcerpt,
  proposedTitle,
  proposedExcerpt,
  changes,
  reviewAction,
  editAction,
  restoreAction,
}: AISuggestionCardProps) {
  const selectableIds = changes.filter((c) => !c.locked && c.hasChange).map((c) => c.blockId);
  const [selectedIds, setSelectedIds] = useState<string[]>(selectableIds);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);

  function toggleBlock(blockId: string, checked: boolean) {
    setSelectedIds((prev) => {
      if (checked) return prev.includes(blockId) ? prev : [...prev, blockId];
      return prev.filter((id) => id !== blockId);
    });
  }

  const allSelected = selectableIds.length > 0 && selectedIds.length === selectableIds.length;
  const acceptLabel =
    selectableIds.length === 0 || allSelected
      ? "Accept ทั้งหมด"
      : `Accept ที่เลือก (${selectedIds.length}/${selectableIds.length})`;

  return (
    <article className="ai-review-card" id={`suggestion-${suggestionId}`}>
      <header>
        <div>
          <span className="eyebrow">{contentTitle}</span>
          <h3>{summary}</h3>
        </div>
        <span className="status-badge unlisted">{model}</span>
      </header>

      <div className="ai-title-diff">
        <div>
          <small>เดิม</small>
          <strong>{originalTitle}</strong>
          <p>{originalExcerpt}</p>
        </div>
        <div>
          <small>เสนอ</small>
          <strong>{proposedTitle}</strong>
          <p>{proposedExcerpt}</p>
        </div>
      </div>

      <div className="ai-change-list">
        {changes.map((change) => {
          const isEditing = editingBlockId === change.blockId;
          const isChecked = selectedIds.includes(change.blockId);
          return (
            <div className={`ai-change-item${change.locked ? " ai-change-locked" : ""}`} key={`${suggestionId}-${change.blockId}`}>
              <div className="ai-change-header">
                {!change.locked && change.hasChange && (
                  <input
                    type="checkbox"
                    className="ai-block-checkbox"
                    checked={isChecked}
                    onChange={(e) => toggleBlock(change.blockId, e.target.checked)}
                    aria-label={`เลือกบล็อก ${change.blockId}`}
                  />
                )}
                <small>
                  Block {change.blockId} · {change.blockType}
                </small>
                {change.locked && (
                  <span className="ai-lock-badge">
                    <Lock size={12} aria-hidden="true" /> ล็อก
                  </span>
                )}
                {!change.locked && change.hasChange && (
                  <button
                    type="button"
                    className="ai-edit-toggle"
                    aria-expanded={isEditing}
                    onClick={() => setEditingBlockId((cur) => (cur === change.blockId ? null : change.blockId))}
                  >
                    <Pencil size={12} aria-hidden="true" /> {isEditing ? "ปิด" : "แก้ไข"}
                  </button>
                )}
              </div>

              {change.hasChange ? (
                <div className="ai-inline-diff">
                  <div className="ai-diff-orig">
                    <span className="ai-diff-label">เดิม</span>
                    <del>{change.origText}</del>
                  </div>
                  <div className="ai-diff-sugg">
                    <span className="ai-diff-label">เสนอ</span>
                    <ins>{change.suggText}</ins>
                  </div>
                </div>
              ) : (
                <p className="ai-no-change">ไม่มีการเปลี่ยนแปลง</p>
              )}

              {!change.locked && change.hasChange && isEditing && (
                <div className="ai-edit-form">
                  <form action={editAction}>
                    <input type="hidden" name="suggestionId" value={suggestionId} />
                    <input type="hidden" name="blockId" value={change.blockId} />
                    <input type="hidden" name="field" value={change.field} />
                    <textarea name="value" rows={3} defaultValue={change.editDefaultValue} />
                    <button type="submit" className="secondary-button">
                      <Pencil size={12} aria-hidden="true" /> บันทึกการแก้ไข
                    </button>
                  </form>
                </div>
              )}

              <p className="ai-change-reason">{change.reason}</p>
            </div>
          );
        })}
      </div>

      <footer>
        <form action={reviewAction}>
          <input name="suggestionId" type="hidden" value={suggestionId} />
          <input name="decision" type="hidden" value="reject" />
          <button className="danger-button" type="submit">
            <CircleX size={14} aria-hidden="true" /> Reject ทั้งหมด
          </button>
        </form>
        <form action={restoreAction}>
          <input name="suggestionId" type="hidden" value={suggestionId} />
          <button className="secondary-button" type="submit">
            <RotateCcw size={14} aria-hidden="true" /> Restore Original
          </button>
        </form>
        <form action={reviewAction}>
          <input name="suggestionId" type="hidden" value={suggestionId} />
          <input name="decision" type="hidden" value="accept" />
          <input name="blockIds" type="hidden" value={selectedIds.join(",")} />
          <button className="primary-button" type="submit" disabled={selectableIds.length > 0 && selectedIds.length === 0}>
            <Check size={14} aria-hidden="true" /> {acceptLabel}
          </button>
        </form>
      </footer>
    </article>
  );
}
