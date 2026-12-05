import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface SaveScenarioModalProps {
  open: boolean;
  defaultName: string;
  onClose: () => void;
  onSave: (name: string, note: string) => void;
}

export function SaveScenarioModal({
  open,
  defaultName,
  onClose,
  onSave,
}: SaveScenarioModalProps) {
  const [name, setName] = useState(defaultName);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName(defaultName);
      setNote('');
      setError('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open, defaultName]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('请输入方案名称。');
      return;
    }
    onSave(trimmed, note.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-scenario-title"
    >
      <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
          <h2 id="save-scenario-title" className="text-base font-semibold text-neutral-900">
            保存测算方案到本地
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="scenario-name" className="block text-[13px] font-medium text-neutral-700">
              方案名称
            </label>
            <input
              ref={inputRef}
              id="scenario-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="例如：秋季加绒卫衣 · 直播间测款"
              className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/15"
            />
            {error && <p className="text-xs text-rose-700">{error}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="scenario-note" className="block text-[13px] font-medium text-neutral-700">
              备注说明（可选）
            </label>
            <textarea
              id="scenario-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="记录投放时段、素材方向或优惠活动说明..."
              className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/15 resize-none"
            />
          </div>

          <p className="text-xs text-neutral-500">
            数据仅保存在当前浏览器的本地存储（localStorage）中，不会上传至任何服务器。
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0"
            >
              取消
            </button>
            <button
              type="submit"
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0"
            >
              确认保存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
