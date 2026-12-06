import { useMemo, useState } from 'react';
import type { CreatorRoiInputs } from '../types/calculator';
import {
  buildBreakEvenLookupTable,
  buildProfitMatrix,
  formatMoney,
} from '../utils/roiCalculator';

interface SensitivityViewProps {
  inputs: CreatorRoiInputs;
  breakEvenPaidRoi: number | null;
  onApplyPair: (patch: Partial<CreatorRoiInputs>) => void;
}

export function SensitivityView({
  inputs,
  breakEvenPaidRoi,
  onApplyPair,
}: SensitivityViewProps) {
  const [mode, setMode] = useState<'lookup' | 'profit'>('lookup');

  const lookup = useMemo(
    () => buildBreakEvenLookupTable(inputs.serviceFeeRate),
    [inputs.serviceFeeRate]
  );

  const profitMatrix = useMemo(
    () =>
      buildProfitMatrix(
        inputs,
        breakEvenPaidRoi ?? Math.max(1.5, inputs.actualPaidRoi)
      ),
    [inputs, breakEvenPaidRoi]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 rounded-lg bg-neutral-200/70 p-1 self-start"
          role="tablist"
          aria-label="速查表类型"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'lookup'}
            onClick={() => setMode('lookup')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'lookup'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            选品保本 ROI 速查
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'profit'}
            onClick={() => setMode('profit')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'profit'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            投放盈亏矩阵
          </button>
        </div>

        <p className="text-xs text-neutral-500">
          {mode === 'lookup'
            ? `当前服务费率 ${inputs.serviceFeeRate}% · 点击任意单元格可直接带入测算`
            : `当前佣金率 ${inputs.commissionRate}% · 服务费 ${inputs.serviceFeeRate}% · 消耗 ${formatMoney(inputs.spend)}`}
        </p>
      </div>

      {mode === 'lookup' ? (
        <section className="rounded-xl border border-neutral-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-neutral-900 pb-3 border-b border-neutral-100">
            佣金率 × 退货率 → 纯利保本支付 ROI
          </h2>
          <div className="overflow-x-auto mt-3">
            <table className="w-full min-w-[640px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500">
                  <th className="py-2.5 pr-3 text-left font-medium whitespace-nowrap">
                    退货率 \ 佣金率
                  </th>
                  {lookup.commissionCols.map((c) => (
                    <th
                      key={c}
                      className={`py-2.5 px-2 text-right font-mono tabular-nums ${
                        c === inputs.commissionRate
                          ? 'text-rose-700 font-semibold'
                          : 'font-medium text-neutral-700'
                      }`}
                    >
                      {c}%
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {lookup.refundRows.map((r, rIdx) => (
                  <tr key={r} className="hover:bg-neutral-50/60">
                    <td
                      className={`py-2 pr-3 font-mono tabular-nums whitespace-nowrap ${
                        r === inputs.refundRate
                          ? 'text-rose-700 font-semibold'
                          : 'text-neutral-600'
                      }`}
                    >
                      {r}%
                    </td>
                    {lookup.cells[rIdx].map((cell) => {
                      const isCurrent =
                        cell.commissionRate === inputs.commissionRate &&
                        cell.refundRate === inputs.refundRate;
                      return (
                        <td key={`${r}-${cell.commissionRate}`} className="p-1 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              onApplyPair({
                                commissionRate: cell.commissionRate,
                                refundRate: cell.refundRate,
                              })
                            }
                            className={`w-full rounded-md px-2 py-1.5 text-right font-mono tabular-nums transition-colors ${
                              isCurrent
                                ? 'bg-rose-600 text-white font-semibold'
                                : 'text-neutral-800 hover:bg-rose-50 hover:text-rose-700'
                            }`}
                          >
                            {cell.breakEvenRoi !== null
                              ? cell.breakEvenRoi.toFixed(2)
                              : '—'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-neutral-200 bg-white p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-neutral-100">
            <h2 className="text-sm font-semibold text-neutral-900">
              实际支付 ROI × 退货率 → 预估净利润
            </h2>
            <span className="text-xs text-neutral-500">
              <span className="text-emerald-700 font-medium">绿字：盈利</span> ·{' '}
              <span className="text-rose-700 font-medium">红字：亏损</span>
            </span>
          </div>
          <div className="overflow-x-auto mt-3">
            <table className="w-full min-w-[640px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500">
                  <th className="py-2.5 pr-3 text-left font-medium whitespace-nowrap">
                    退货率 \ 支付 ROI
                  </th>
                  {profitMatrix.roiCols.map((roi) => (
                    <th key={roi} className="py-2.5 px-2 text-right font-mono tabular-nums">
                      <button
                        type="button"
                        onClick={() => onApplyPair({ actualPaidRoi: roi })}
                        className="rounded px-1.5 py-0.5 font-medium text-neutral-800 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                      >
                        {roi.toFixed(2)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {profitMatrix.refundRows.map((r, rIdx) => {
                  const isCurrentRow = Math.abs(r - inputs.refundRate) < 0.1;
                  return (
                    <tr key={r}>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-neutral-700 whitespace-nowrap">
                        {r}%
                        {isCurrentRow && (
                          <span className="ml-1.5 font-sans text-[11px] font-medium text-rose-700">
                            当前
                          </span>
                        )}
                      </td>
                      {profitMatrix.cells[rIdx].map((cell) => {
                        const cls =
                          cell.status === 'profit'
                            ? 'bg-emerald-50/70 text-emerald-800'
                            : cell.status === 'loss'
                              ? 'bg-rose-50/60 text-rose-800'
                              : 'bg-neutral-100 text-neutral-700';
                        return (
                          <td
                            key={`${r}-${cell.roi}`}
                            className={`py-2.5 px-2 text-right font-mono tabular-nums border-l border-white ${cls}`}
                          >
                            {cell.netProfit > 0 ? '+' : cell.netProfit < 0 ? '-' : ''}¥
                            {Math.abs(cell.netProfit).toFixed(0)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
