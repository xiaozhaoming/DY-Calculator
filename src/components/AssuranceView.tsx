import { Check, Plus, Trash2, X } from 'lucide-react';
import type { AssuranceInputs, AssuranceResult } from '../types/calculator';
import { formatCurrency } from '../utils/roiCalculator';
import { NumberField } from './NumberField';

interface AssuranceViewProps {
  inputs: AssuranceInputs;
  onChange: (next: AssuranceInputs) => void;
  result: AssuranceResult;
}

export function AssuranceView({ inputs, onChange, result }: AssuranceViewProps) {
  const addSegment = () => {
    const nextIndex = inputs.segments.length + 1;
    onChange({
      ...inputs,
      segments: [
        ...inputs.segments,
        {
          id: `seg-${Date.now()}`,
          label: `阶段 ${nextIndex}（调价后）`,
          gmv: 500,
          targetRoi: inputs.segments[inputs.segments.length - 1]?.targetRoi ?? 2.5,
        },
      ],
    });
  };

  const updateSegment = (
    id: string,
    patch: Partial<{ label: string; gmv: number; targetRoi: number }>
  ) => {
    onChange({
      ...inputs,
      segments: inputs.segments.map((seg) =>
        seg.id === id ? { ...seg, ...patch } : seg
      ),
    });
  };

  const removeSegment = (id: string) => {
    if (inputs.segments.length <= 1) return;
    onChange({
      ...inputs,
      segments: inputs.segments.filter((seg) => seg.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Top 4-KPI Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 rounded-xl border border-neutral-200 bg-white divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 overflow-hidden">
        <div className="p-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-neutral-500">预计赔付赠款金额</span>
            <span
              className={`font-semibold ${
                result.valid && result.isEligible ? 'text-emerald-700' : 'text-neutral-500'
              }`}
            >
              {result.valid
                ? result.isEligible
                  ? '符合赔付条件'
                  : '不符合赔付条件'
                : '待修正'}
            </span>
          </div>
          <div
            className={`mt-2 font-mono tabular-nums text-3xl font-semibold tracking-tight ${
              result.valid && result.isEligible ? 'text-emerald-700' : 'text-neutral-900'
            }`}
          >
            {result.valid ? formatCurrency(result.finalCompensation) : '—'}
          </div>
          <div className="mt-1.5 text-xs text-neutral-500">
            以千川赠款形式发放（&lt; ¥0.01 不发放）
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-neutral-500">实际支付 ROI</div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-semibold tracking-tight text-neutral-900">
            {result.valid ? result.actualPaidRoi.toFixed(2) : '—'}
          </div>
          <div className="mt-1.5 text-xs text-neutral-500">
            合计成交 GMV {result.valid ? formatCurrency(result.totalGmv) : '—'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-neutral-500">80% 保障触发红线</div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-semibold tracking-tight text-neutral-900">
            {result.valid ? result.triggerRoiThreshold.toFixed(2) : '—'}
          </div>
          <div className="mt-1.5 text-xs text-neutral-500">
            等效目标 ROI {result.valid ? result.weightedTargetRoi.toFixed(2) : '—'} × 0.8
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-neutral-500">总预期消耗金额</div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-semibold tracking-tight text-neutral-900">
            {result.valid ? formatCurrency(result.expectedSpend) : '—'}
          </div>
          <div className="mt-1.5 text-xs text-neutral-500">
            理论差额 {result.valid ? formatCurrency(result.rawCompensation) : '—'}
          </div>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Inputs */}
        <section className="lg:col-span-7 rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-100">
          <div className="p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-neutral-900">
                保障周期基础数据
              </h2>
              <span className="text-xs text-neutral-500">
                常规 4 个自然日 / 7日总支付ROI 为 10 个自然日
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumberField
                label="周期内总实际消耗"
                value={inputs.actualSpend}
                onChange={(v) => onChange({ ...inputs, actualSpend: v })}
                prefix="¥"
                step={100}
              />
              <NumberField
                label="剔除保障的消耗（可选）"
                value={inputs.excludedBoostSpend}
                onChange={(v) => onChange({ ...inputs, excludedBoostSpend: v })}
                prefix="¥"
                step={50}
                hint="如不支持保障的特殊一键起量时段消耗"
              />
              <NumberField
                label="周期内成交转化数"
                value={inputs.conversionCount}
                onChange={(v) => onChange({ ...inputs, conversionCount: v })}
                suffix="单"
                step={1}
              />
              <div className="space-y-1.5">
                <label
                  htmlFor="min-conversion-select"
                  className="block text-[13px] font-medium text-neutral-700"
                >
                  转化数量门槛口径
                </label>
                <select
                  id="min-conversion-select"
                  value={inputs.minConversionThreshold}
                  onChange={(e) =>
                    onChange({
                      ...inputs,
                      minConversionThreshold: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/15"
                >
                  <option value={10}>常规标准推广 / 支付ROI（≥ 10 单）</option>
                  <option value={2}>部分随心推轻量场景（≥ 2 单）</option>
                </select>
              </div>
              <NumberField
                label="单日最高修改次数（ROI + 定向）"
                value={inputs.maxDailyEdits}
                onChange={(v) => onChange({ ...inputs, maxDailyEdits: v })}
                suffix="次"
                step={1}
                hint="同一自然日（00:00–24:00）超过 2 次则失效"
              />
              <div className="flex items-start gap-2.5 pt-7">
                <input
                  id="has-violation-check"
                  type="checkbox"
                  checked={inputs.hasViolation}
                  onChange={(e) =>
                    onChange({ ...inputs, hasViolation: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-neutral-300 text-rose-600 focus:ring-rose-600"
                />
                <label
                  htmlFor="has-violation-check"
                  className="text-[13px] text-neutral-700 leading-snug"
                >
                  账号或订单存在异常作弊 / 刷单 / 违规行为
                </label>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-neutral-900">
                  分段出价与对应成交 GMV
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500">
                  官方公式：总预期消耗 = Σ (对应 GMVᵢ ÷ 目标 ROIᵢ)。若中途调整过 ROI 目标可新增阶段。
                </p>
              </div>
              <button
                type="button"
                onClick={addSegment}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                添加阶段
              </button>
            </div>

            <div className="space-y-3">
              {inputs.segments.map((seg, idx) => (
                <div
                  key={seg.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pb-3 border-b border-neutral-100 last:border-b-0 last:pb-0"
                >
                  <div className="sm:col-span-4 space-y-1">
                    <label
                      htmlFor={`seg-label-${seg.id}`}
                      className="block text-xs font-medium text-neutral-600"
                    >
                      阶段说明
                    </label>
                    <input
                      id={`seg-label-${seg.id}`}
                      type="text"
                      value={seg.label}
                      onChange={(e) =>
                        updateSegment(seg.id, { label: e.target.value })
                      }
                      className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-900 focus:border-rose-600 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <NumberField
                      label={`阶段 ${idx + 1} 成交 GMV`}
                      value={seg.gmv}
                      onChange={(v) => updateSegment(seg.id, { gmv: v })}
                      prefix="¥"
                      step={100}
                      compact
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <NumberField
                      label="目标支付 ROI"
                      value={seg.targetRoi}
                      onChange={(v) => updateSegment(seg.id, { targetRoi: v })}
                      step={0.1}
                      compact
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeSegment(seg.id)}
                      disabled={inputs.segments.length <= 1}
                      aria-label={`删除 ${seg.label}`}
                      className="rounded-lg border border-neutral-200 p-2 text-neutral-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Eligibility Checklist & Formula Breakdown */}
        <section className="lg:col-span-5 rounded-xl border border-neutral-200 bg-white p-6 space-y-5">
          <h2 className="text-base font-semibold text-neutral-900 pb-3 border-b border-neutral-100">
            官方赔付条件逐项核验
          </h2>

          <ul className="divide-y divide-neutral-100">
            {result.checks.map((check) => (
              <li key={check.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                    check.passed
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {check.passed ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <X className="h-3.5 w-3.5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-neutral-900">
                      {check.label}
                    </span>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        check.passed ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {check.passed ? '通过' : '未通过'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-neutral-500 leading-relaxed font-mono tabular-nums">
                    {check.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {result.valid && (
            <div className="pt-4 border-t border-neutral-100 space-y-2 text-xs text-neutral-600 font-mono tabular-nums">
              <div className="font-sans font-semibold text-neutral-900 text-[13px]">
                赔付公式代入
              </div>
              <div>
                <span className="font-sans text-neutral-500">纳入保障消耗 = </span>
                {inputs.actualSpend.toFixed(2)} − {inputs.excludedBoostSpend.toFixed(2)} ={' '}
                <strong className="text-neutral-900">{result.eligibleSpend.toFixed(2)} 元</strong>
              </div>
              <div>
                <span className="font-sans text-neutral-500">总预期消耗 = </span>
                {inputs.segments
                  .map((s) => `(${s.gmv} ÷ ${s.targetRoi})`)
                  .join(' + ')}{' '}
                = <strong className="text-neutral-900">{result.expectedSpend.toFixed(2)} 元</strong>
              </div>
              <div>
                <span className="font-sans text-neutral-500">赔付差额 = </span>
                {result.eligibleSpend.toFixed(2)} − {result.expectedSpend.toFixed(2)} ={' '}
                <strong
                  className={result.isEligible ? 'text-emerald-700' : 'text-neutral-500'}
                >
                  {result.rawCompensation.toFixed(2)} 元
                </strong>
                {!result.isEligible && (
                  <span className="font-sans text-rose-700 ml-1.5">（未满足全部条件，实发 ¥0.00）</span>
                )}
              </div>
            </div>
          )}

          <p className="text-xs text-neutral-500 leading-relaxed pt-2 border-t border-neutral-100">
            注：不同活动期及投放版本（标准推广 / 小店随心推）的具体赔付周期与转化门槛可能微调，最终赔付金额以巨量千川 / 随心推后台结算结果为准。
          </p>
        </section>
      </div>
    </div>
  );
}
