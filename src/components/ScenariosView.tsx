import { Download, FolderOpen, Trash2 } from 'lucide-react';
import type { SavedRecord } from '../types/calculator';
import { exportRecordsToCsv, formatMoney } from '../utils/roiCalculator';
import { triggerFileDownload } from '../utils/storage';

interface ScenariosViewProps {
  records: SavedRecord[];
  onLoad: (record: SavedRecord) => void;
  onDelete: (id: string) => void;
  onOpenSaveModal: () => void;
}

export function ScenariosView({
  records,
  onLoad,
  onDelete,
  onOpenSaveModal,
}: ScenariosViewProps) {
  const handleExportCsv = () => {
    if (records.length === 0) return;
    const csv = exportRecordsToCsv(records);
    const dateTag = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      csv,
      `达人随心推ROI记录_${dateTag}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">本地测品记录</h2>
          <p className="mt-1 text-xs text-neutral-500">
            共 {records.length} 条 · 仅保存于当前浏览器本地，离线可用
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={records.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          导出 CSV
        </button>
      </div>

      {records.length === 0 ? (
        <div className="py-14 text-center">
          <p className="text-sm font-medium text-neutral-900">暂无保存记录</p>
          <p className="mt-1 text-xs text-neutral-500">
            测品时可点击右上角「保存记录」，把不同商品的佣金率、退货率与保本 ROI 留档对比。
          </p>
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700 transition-colors"
          >
            保存当前测算
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto mt-3">
          <table className="w-full min-w-[740px] text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
                <th className="py-2.5 pr-4">商品 / 名称</th>
                <th className="py-2.5 px-2 text-right">佣金率</th>
                <th className="py-2.5 px-2 text-right">退货率</th>
                <th className="py-2.5 px-2 text-right">服务费</th>
                <th className="py-2.5 px-2 text-right">保本 ROI</th>
                <th className="py-2.5 px-2 text-right">投放消耗</th>
                <th className="py-2.5 px-2 text-right">实际 ROI</th>
                <th className="py-2.5 px-2 text-right">预估净利润</th>
                <th className="py-2.5 pl-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-[13px]">
              {records.map((item) => {
                const isProfit = item.snapshot.netProfit > 0.01;
                const isLoss = item.snapshot.netProfit < -0.01;
                return (
                  <tr key={item.id} className="hover:bg-neutral-50/70 transition-colors">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-neutral-900">{item.name}</div>
                      <div className="text-xs text-neutral-400 mt-0.5">
                        {item.createdAt}
                        {item.note ? ` · ${item.note}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-neutral-700">
                      {item.inputs.commissionRate}%
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-neutral-700">
                      {item.inputs.refundRate}%
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-neutral-700">
                      {item.inputs.serviceFeeRate}%
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums font-semibold text-neutral-900">
                      {item.snapshot.breakEvenPaidRoi !== null
                        ? item.snapshot.breakEvenPaidRoi.toFixed(2)
                        : '—'}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-neutral-700">
                      {formatMoney(item.inputs.spend)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-neutral-700">
                      {item.inputs.actualPaidRoi.toFixed(2)}
                    </td>
                    <td
                      className={`py-3 px-2 text-right font-mono tabular-nums font-semibold ${
                        isProfit
                          ? 'text-emerald-700'
                          : isLoss
                            ? 'text-rose-700'
                            : 'text-neutral-700'
                      }`}
                    >
                      {formatMoney(item.snapshot.netProfit, true)}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLoad(item)}
                          aria-label={`载入 ${item.name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors"
                        >
                          <FolderOpen className="h-3 w-3" />
                          载入
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          aria-label={`删除 ${item.name}`}
                          className="rounded-md border border-neutral-200 bg-white p-1.5 text-neutral-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors"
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
  );
}
