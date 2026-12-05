import { useRef, useState } from 'react';
import { Download, FolderOpen, Search, Trash2, Upload } from 'lucide-react';
import type { SavedScenario } from '../types/calculator';
import {
  exportScenariosToCsv,
  formatCurrency,
  formatRoi,
} from '../utils/roiCalculator';
import { triggerFileDownload } from '../utils/storage';

interface ScenariosViewProps {
  scenarios: SavedScenario[];
  onLoad: (scenario: SavedScenario) => void;
  onDelete: (id: string) => void;
  onImport: (imported: SavedScenario[]) => void;
  onOpenSaveModal: () => void;
}

export function ScenariosView({
  scenarios,
  onLoad,
  onDelete,
  onImport,
  onOpenSaveModal,
}: ScenariosViewProps) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'merchant' | 'creator'>('all');
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = scenarios.filter((item) => {
    if (roleFilter !== 'all' && item.role !== roleFilter) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.categoryLabel.toLowerCase().includes(q) ||
      item.note.toLowerCase().includes(q)
    );
  });

  const handleExportCsv = () => {
    if (scenarios.length === 0) return;
    const csv = exportScenariosToCsv(scenarios);
    const dateTag = new Date().toISOString().slice(0, 10);
    triggerFileDownload(csv, `随心推ROI测算方案_${dateTag}.csv`, 'text/csv;charset=utf-8;');
  };

  const handleExportJson = () => {
    if (scenarios.length === 0) return;
    const dateTag = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      JSON.stringify(scenarios, null, 2),
      `随心推ROI备份_${dateTag}.json`,
      'application/json;charset=utf-8;'
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          setImportMessage('导入失败：JSON 文件格式不正确。');
          return;
        }
        const valid = parsed.filter(
          (item): item is SavedScenario =>
            item &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            (item.role === 'merchant' || item.role === 'creator') &&
            item.snapshot &&
            typeof item.snapshot.totalSpend === 'number'
        );
        if (valid.length === 0) {
          setImportMessage('未在文件中发现有效的测算方案。');
          return;
        }
        onImport(valid);
        setImportMessage(`成功导入 ${valid.length} 条本地测算方案。`);
      } catch {
        setImportMessage('导入失败：无法解析该 JSON 文件。');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-neutral-100">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">本地方案存档与横向对比</h2>
            <p className="mt-1 text-xs text-neutral-500">
              共 {scenarios.length} 个已保存方案 · 全部离线存储于当前浏览器，支持 CSV 导出与 JSON 迁移
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              导入 JSON
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={scenarios.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              备份 JSON
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={scenarios.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              导出 CSV
            </button>
          </div>
        </div>

        {importMessage && (
          <div className="mt-4 flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-700">
            <span>{importMessage}</span>
            <button
              type="button"
              onClick={() => setImportMessage(null)}
              className="text-neutral-500 hover:text-neutral-900"
            >
              知道了
            </button>
          </div>
        )}

        {scenarios.length > 0 && (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索方案名称、类目或备注..."
                aria-label="搜索已保存方案"
                className="w-full rounded-lg border border-neutral-200 bg-white pl-8 pr-3 py-1.5 text-xs text-neutral-900 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/15"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-neutral-100 p-1 self-start">
              {(
                [
                  { id: 'all', label: '全部' },
                  { id: 'merchant', label: '商家自营' },
                  { id: 'creator', label: '达人纯佣' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleFilter(tab.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    roleFilter === tab.id
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {scenarios.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-medium text-neutral-900">暂无已保存的测算方案</p>
            <p className="mt-1.5 text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
              在「ROI 测算台」调整好商品成本、退货率与随心推预算后，点击保存即可将多个 SKU 或不同出价策略留档对比。
            </p>
            <button
              type="button"
              onClick={onOpenSaveModal}
              className="mt-5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700 transition-colors"
            >
              保存当前方案
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-neutral-500">
            没有匹配当前筛选条件的方案。
          </div>
        ) : (
          <div className="overflow-x-auto mt-5">
            <table className="w-full min-w-[860px] text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
                  <th className="py-2.5 pr-4">方案名称</th>
                  <th className="py-2.5 pr-4">模式 / 类目</th>
                  <th className="py-2.5 pr-4 text-right">总退货率</th>
                  <th className="py-2.5 pr-4 text-right">保本支付 ROI</th>
                  <th className="py-2.5 pr-4 text-right">保本净成交 ROI</th>
                  <th className="py-2.5 pr-4 text-right">预估支付 ROI</th>
                  <th className="py-2.5 pr-4 text-right">总消耗</th>
                  <th className="py-2.5 pr-4 text-right">真实资金净利润</th>
                  <th className="py-2.5 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-[13px]">
                {filtered.map((item) => {
                  const isProfit = item.snapshot.realCashNetProfit > 0.01;
                  const isLoss = item.snapshot.realCashNetProfit < -0.01;
                  return (
                    <tr key={item.id} className="hover:bg-neutral-50/70 transition-colors">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-neutral-900">{item.name}</div>
                        <div className="text-xs text-neutral-500 mt-0.5">
                          {item.createdAt}
                          {item.note ? ` · ${item.note}` : ''}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-neutral-600 whitespace-nowrap">
                        {item.role === 'merchant' ? '商家自营' : '达人纯佣'} · {item.categoryLabel}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-neutral-700">
                        {item.snapshot.totalRefundRatePct.toFixed(1)}%
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums font-medium text-neutral-900">
                        {formatRoi(item.snapshot.breakEvenPaidRoi)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-neutral-700">
                        {formatRoi(item.snapshot.breakEvenNetRoi)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-neutral-700">
                        {item.snapshot.actualPaidRoi.toFixed(2)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-neutral-700">
                        {formatCurrency(item.snapshot.totalSpend)}
                      </td>
                      <td
                        className={`py-3 pr-4 text-right font-mono tabular-nums font-semibold ${
                          isProfit
                            ? 'text-emerald-700'
                            : isLoss
                              ? 'text-rose-700'
                              : 'text-neutral-700'
                        }`}
                      >
                        {formatCurrency(item.snapshot.realCashNetProfit, true)}
                        <span className="ml-1.5 text-[11px] font-normal">
                          {isProfit ? '盈' : isLoss ? '亏' : '平'}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLoad(item)}
                            aria-label={`载入方案 ${item.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors"
                          >
                            <FolderOpen className="h-3 w-3" />
                            载入
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(item.id)}
                            aria-label={`删除方案 ${item.name}`}
                            className="inline-flex items-center justify-center rounded-md border border-neutral-200 bg-white p-1.5 text-neutral-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
