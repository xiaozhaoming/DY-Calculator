import { RotateCcw } from 'lucide-react';
import type { CreatorRoiInputs, CreatorRoiResult } from '../types/calculator';
import { formatMoney, SUIXINTUI_MIN_SPEND } from '../utils/roiCalculator';
import { NumberField } from './NumberField';

interface CalculatorViewProps {
  inputs: CreatorRoiInputs;
  onChange: (next: CreatorRoiInputs) => void;
  result: CreatorRoiResult;
  onReset: () => void;
}

const SERVICE_FEE_SHORTCUTS = [0, 5, 10];

export function CalculatorView({
  inputs,
  onChange,
  result,
  onReset,
}: CalculatorViewProps) {
  const update = <K extends keyof CreatorRoiInputs>(
    key: K,
    value: CreatorRoiInputs[K]
  ) => {
    onChange({ ...inputs, [key]: value });
  };

  const statusText =
    result.status === 'profit'
      ? '预计盈利'
      : result.status === 'loss'
        ? '预计亏损'
        : '盈亏平衡';

  const statusColor =
    result.status === 'profit'
      ? 'text-emerald-700'
      : result.status === 'loss'
        ? 'text-rose-700'
        : 'text-neutral-700';

  const breakdownRows = [
    {
      label: '毛佣金（未扣退货与服务费）',
      amount: result.grossCommission,
      positive: true,
      barClass: 'bg-neutral-900',
    },
    {
      label: `退货流失佣金（${inputs.refundRate}%）`,
      amount: -result.refundedCommission,
      barClass: 'bg-rose-400',
    },
    {
      label: `平台技术服务费（${inputs.serviceFeeRate}%）`,
      amount: -result.serviceFeeAmount,
      barClass: 'bg-neutral-400',
    },
    {
      label: '实际到手净佣金',
      amount: result.netCommission,
      positive: true,
      barClass: 'bg-emerald-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* 3-Column Primary KPI Strip */}
      <section
        aria-label="核心测算结果"
        className="grid grid-cols-1 md:grid-cols-3 rounded-xl border border-neutral-200 bg-white divide-y md:divide-y-0 md:divide-x divide-neutral-200 overflow-hidden"
      >
        <div className="p-6">
          <div className="text-xs font-medium text-neutral-500">
            纯利保本支付 ROI
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="font-mono tabular-nums text-4xl font-semibold tracking-tight text-neutral-900">
              {result.valid && result.breakEvenPaidRoi !== null
                ? result.breakEvenPaidRoi.toFixed(2)
                : '—'}
            </span>
            {result.valid &&
              result.breakEvenPaidRoi !== null &&
              result.breakEvenPaidRoiTruncated !== null &&
              result.breakEvenPaidRoi.toFixed(2) !==
                result.breakEvenPaidRoiTruncated.toFixed(2) && (
                <span className="text-xs font-mono tabular-nums text-neutral-400">
                  截断 {result.breakEvenPaidRoiTruncated.toFixed(2)}
                </span>
              )}
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            {result.valid
              ? `实际到手佣金率 ${(result.effectiveCommissionRate * 100).toFixed(2)}%`
              : '请检查输入参数'}
          </p>
        </div>

        <div className="p-6">
          <div className="text-xs font-medium text-neutral-500">
            保本净成交 ROI
          </div>
          <div className="mt-2 font-mono tabular-nums text-4xl font-semibold tracking-tight text-neutral-900">
            {result.valid && result.breakEvenNetRoi !== null
              ? result.breakEvenNetRoi.toFixed(2)
              : '—'}
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            扣除 {inputs.refundRate}% 退货后的签收口径
          </p>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-neutral-500">
              预估净利润（投 {formatMoney(inputs.spend)}）
            </span>
            {result.valid && (
              <span className={`font-semibold ${statusColor}`}>{statusText}</span>
            )}
          </div>
          <div
            className={`mt-2 font-mono tabular-nums text-4xl font-semibold tracking-tight ${
              result.valid ? statusColor : 'text-neutral-400'
            }`}
          >
            {result.valid ? formatMoney(result.netProfit, true) : '—'}
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            {result.valid
              ? `到手净佣金 ${formatMoney(result.netCommission)} · 支付 ROI ${inputs.actualPaidRoi.toFixed(2)}`
              : '—'}
          </p>
        </div>
      </section>

      {!result.valid && result.errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {result.errorMessage}
        </div>
      )}

      {/* Main 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Strictly Creator Dimensions */}
        <section className="lg:col-span-5 rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-100">
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-900">
                保本 ROI 核心参数
              </h2>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                恢复示例
              </button>
            </div>

            <NumberField
              label="佣金率"
              value={inputs.commissionRate}
              onChange={(v) => update('commissionRate', v)}
              suffix="%"
              step={1}
              max={100}
              hint={`公式系数：${(Math.max(0, inputs.commissionRate) / 100).toFixed(2)}`}
            />

            <NumberField
              label="退货率"
              value={inputs.refundRate}
              onChange={(v) => update('refundRate', v)}
              suffix="%"
              step={1}
              max={99}
              hint={`有效留存系数 (1 − 退货率)：${Math.max(
                0,
                1 - Math.max(0, inputs.refundRate) / 100
              ).toFixed(2)}`}
            />

            <div className="space-y-2">
              <NumberField
                label="平台技术服务费率"
                value={inputs.serviceFeeRate}
                onChange={(v) => update('serviceFeeRate', v)}
                suffix="%"
                step={1}
                max={99}
                hint={`留存系数 (1 − 服务费率)：${Math.max(
                  0,
                  1 - Math.max(0, inputs.serviceFeeRate) / 100
                ).toFixed(2)} · 精选联盟常规 10%`}
              />
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-neutral-400">常用档位：</span>
                {SERVICE_FEE_SHORTCUTS.map((fee) => (
                  <button
                    key={fee}
                    type="button"
                    onClick={() => update('serviceFeeRate', fee)}
                    className={`rounded-md border px-2 py-0.5 font-mono tabular-nums transition-colors ${
                      inputs.serviceFeeRate === fee
                        ? 'border-rose-600 bg-rose-50 text-rose-700 font-medium'
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    {fee}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-neutral-900">
                投放盈亏试算
              </h2>
              <span className="text-xs text-neutral-400">按随心推实际数据</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumberField
                label="投放消耗"
                value={inputs.spend}
                onChange={(v) => update('spend', v)}
                prefix="¥"
                step={100}
                warning={
                  result.belowMinSpend
                    ? `常规最低起投 ${SUIXINTUI_MIN_SPEND} 元`
                    : undefined
                }
              />
              <NumberField
                label="实际 / 预估支付 ROI"
                value={inputs.actualPaidRoi}
                onChange={(v) => update('actualPaidRoi', v)}
                step={0.1}
                hint={
                  result.breakEvenPaidRoi !== null
                    ? `保本线 ${result.breakEvenPaidRoi.toFixed(2)}`
                    : undefined
                }
              />
            </div>
          </div>
        </section>

        {/* Right: Formula Trace & Simple Profit Ledger */}
        <div className="lg:col-span-7 space-y-6">
          {/* Exact Formula Substitution */}
          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-900">
              计算公式（实时代入）
            </h2>

            <div className="space-y-3 text-sm">
              <div className="text-xs text-neutral-500">
                纯利保本支付 ROI = 1 ÷ 佣金率 ÷ (1 − 退货率) ÷ (1 − 服务费率)
              </div>

              {result.valid && result.breakEvenPaidRoi !== null ? (
                <div className="rounded-lg bg-neutral-50 px-4 py-3.5 font-mono tabular-nums text-[15px] text-neutral-900 overflow-x-auto whitespace-nowrap">
                  1 ÷ {result.commissionFactor.toFixed(2)} ÷{' '}
                  {result.retentionFactor.toFixed(2)} ÷{' '}
                  {result.serviceRetentionFactor.toFixed(2)} ={' '}
                  <strong className="text-rose-700 font-semibold">
                    {result.breakEvenPaidRoi.toFixed(4)}
                  </strong>
                  <span className="ml-2 text-xs text-neutral-500 font-sans">
                    （四舍五入 {result.breakEvenPaidRoi.toFixed(2)}）
                  </span>
                </div>
              ) : (
                <div className="rounded-lg bg-neutral-50 px-4 py-3 text-xs text-neutral-400">
                  输入有效参数后显示推导过程
                </div>
              )}

              {result.valid &&
                result.breakEvenPaidRoi !== null &&
                result.assurance80Threshold !== null && (
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    测品期参考：若以保本线{' '}
                    <span className="font-mono tabular-nums text-neutral-800">
                      {result.breakEvenPaidRoi.toFixed(2)}
                    </span>{' '}
                    为目标出价，随心推 80% 成本保障红线约为{' '}
                    <span className="font-mono tabular-nums text-neutral-800">
                      {result.assurance80Threshold.toFixed(2)}
                    </span>
                    （× 0.8）；冷启动放量出价可参考{' '}
                    <span className="font-mono tabular-nums text-neutral-800">
                      {result.assurance80Threshold.toFixed(2)} –{' '}
                      {result.breakEvenPaidRoi.toFixed(2)}
                    </span>
                    。
                  </p>
                )}
            </div>
          </section>

          {/* Compact Profit Ledger */}
          <section className="rounded-xl border border-neutral-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-neutral-900 pb-3 border-b border-neutral-100">
              本次投放收益明细
            </h2>

            <table className="w-full text-left border-collapse mt-1">
              <tbody className="divide-y divide-neutral-100 text-[13px]">
                <tr>
                  <td className="py-2.5 text-neutral-600">随心推投放消耗</td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-neutral-900">
                    {formatMoney(inputs.spend)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-neutral-600">
                    支付 GMV（消耗 × {inputs.actualPaidRoi.toFixed(2)}）
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-neutral-900">
                    {formatMoney(result.paidGmv)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-neutral-600">
                    有效成交 GMV（扣除 {inputs.refundRate}% 退货）
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-neutral-900">
                    {formatMoney(result.netGmv)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-neutral-600">
                    实际到手净佣金（已扣退货与服务费）
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-neutral-900">
                    {formatMoney(result.netCommission)}
                  </td>
                </tr>
                <tr className="font-semibold">
                  <td className="py-3 text-neutral-900">预估净利润</td>
                  <td
                    className={`py-3 text-right font-mono tabular-nums text-base ${statusColor}`}
                  >
                    {formatMoney(result.netProfit, true)}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Simple Commission Deduction Bars */}
            {result.valid && result.grossCommission > 0 && (
              <div className="mt-5 pt-4 border-t border-neutral-100 space-y-2.5">
                {breakdownRows.map((row) => {
                  const pct = Math.min(
                    100,
                    (Math.abs(row.amount) / result.grossCommission) * 100
                  );
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-neutral-600">{row.label}</span>
                        <span className="font-mono tabular-nums text-neutral-900">
                          {row.positive
                            ? formatMoney(row.amount)
                            : formatMoney(row.amount, true)}{' '}
                          <span className="text-neutral-400">
                            ({pct.toFixed(0)}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${row.barClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
