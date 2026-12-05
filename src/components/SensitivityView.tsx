import { useMemo } from 'react';
import type {
  CalculatorRole,
  CampaignInputs,
  CreatorInputs,
  MerchantInputs,
} from '../types/calculator';
import {
  buildSensitivityMatrix,
  calculateCreatorRoi,
  calculateMerchantRoi,
  formatCurrency,
} from '../utils/roiCalculator';

interface SensitivityViewProps {
  role: CalculatorRole;
  merchantInputs: MerchantInputs;
  creatorInputs: CreatorInputs;
  campaignInputs: CampaignInputs;
  breakEvenPaidRoi: number | null;
  onApplyRoi: (roi: number) => void;
}

export function SensitivityView({
  role,
  merchantInputs,
  creatorInputs,
  campaignInputs,
  breakEvenPaidRoi,
  onApplyRoi,
}: SensitivityViewProps) {
  const centerRoi = breakEvenPaidRoi ?? Math.max(1.5, campaignInputs.actualPaidRoi);

  const matrix = useMemo(
    () =>
      buildSensitivityMatrix(
        role,
        merchantInputs,
        creatorInputs,
        campaignInputs,
        centerRoi
      ),
    [role, merchantInputs, creatorInputs, campaignInputs, centerRoi]
  );

  // Build profit curve points across ROI columns
  const curveData = useMemo(() => {
    const minRoi = Math.max(0.4, Math.round((centerRoi * 0.45) * 100) / 100);
    const maxRoi = Math.round((centerRoi * 1.75) * 100) / 100;
    const steps = 16;
    const points: Array<{ roi: number; book: number; real: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const roi = minRoi + ((maxRoi - minRoi) * i) / steps;
      const sim = { ...campaignInputs, actualPaidRoi: roi };
      const res =
        role === 'merchant'
          ? calculateMerchantRoi(merchantInputs, sim)
          : calculateCreatorRoi(creatorInputs, sim);
      points.push({
        roi,
        book: res.campaign.bookNetProfit,
        real: res.campaign.realCashNetProfit,
      });
    }
    const allY = points.flatMap((p) => [p.book, p.real, 0]);
    const minY = Math.min(...allY);
    const maxY = Math.max(...allY);
    const padY = Math.max(100, (maxY - minY) * 0.12);
    return {
      points,
      minRoi,
      maxRoi,
      yMin: minY - padY,
      yMax: maxY + padY,
    };
  }, [role, merchantInputs, creatorInputs, campaignInputs, centerRoi]);

  const svgW = 760;
  const svgH = 260;
  const pad = { top: 18, right: 24, bottom: 36, left: 72 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const toX = (roi: number) =>
    pad.left +
    ((roi - curveData.minRoi) / Math.max(0.01, curveData.maxRoi - curveData.minRoi)) *
      plotW;
  const toY = (val: number) =>
    pad.top +
    plotH -
    ((val - curveData.yMin) / Math.max(1, curveData.yMax - curveData.yMin)) * plotH;

  const zeroY = toY(0);
  const realPath = curveData.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.roi).toFixed(1)} ${toY(p.real).toFixed(1)}`)
    .join(' ');
  const bookPath = curveData.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.roi).toFixed(1)} ${toY(p.book).toFixed(1)}`)
    .join(' ');

  const currentRefundPct =
    role === 'merchant'
      ? Math.round((merchantInputs.preShipRefundRate + merchantInputs.postShipRefundRate) * 10) / 10
      : Math.round(creatorInputs.totalRefundRate * 10) / 10;

  return (
    <div className="space-y-6">
      {/* 2D Matrix */}
      <section className="rounded-xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-neutral-100">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              实际支付 ROI × 总退货率 盈亏敏感度矩阵
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              单元格数值为在当前总消耗 {formatCurrency(campaignInputs.totalSpend)} 下的真实资金净利润（点击任意列标题可将该 ROI 应用回测算台）
            </p>
          </div>
          <div className="text-xs text-neutral-500 flex items-center gap-3">
            <span className="text-emerald-700 font-medium">绿字：盈利</span>
            <span aria-hidden="true">·</span>
            <span className="text-rose-700 font-medium">红字：亏损</span>
          </div>
        </div>

        <div className="overflow-x-auto mt-4">
          <table className="w-full min-w-[700px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-200">
                <th className="py-2.5 pr-3 text-left font-medium text-neutral-500 whitespace-nowrap">
                  总退货率 \ 支付 ROI
                </th>
                {matrix.roiColumns.map((roi) => {
                  const isCurrent = Math.abs(roi - campaignInputs.actualPaidRoi) < 0.05;
                  return (
                    <th key={roi} className="py-2.5 px-2 text-right font-mono tabular-nums">
                      <button
                        type="button"
                        onClick={() => onApplyRoi(roi)}
                        title={`将预估支付 ROI 设为 ${roi.toFixed(2)}`}
                        className={`rounded px-1.5 py-0.5 transition-colors hover:bg-rose-50 hover:text-rose-700 ${
                          isCurrent
                            ? 'font-semibold text-rose-700 underline underline-offset-4'
                            : 'font-medium text-neutral-800'
                        }`}
                      >
                        {roi.toFixed(2)}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {matrix.refundRowsPct.map((refundPct, rIdx) => {
                const isCurrentRow = Math.abs(refundPct - currentRefundPct) < 0.2;
                return (
                  <tr key={refundPct} className={isCurrentRow ? 'bg-neutral-50/90' : ''}>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-neutral-700 whitespace-nowrap">
                      {refundPct.toFixed(1)}%
                      {isCurrentRow && (
                        <span className="ml-1.5 font-sans text-[11px] font-medium text-rose-700">
                          当前
                        </span>
                      )}
                    </td>
                    {matrix.cells[rIdx].map((cell) => {
                      const bgClass =
                        cell.status === 'profit'
                          ? 'bg-emerald-50/70 text-emerald-800'
                          : cell.status === 'loss'
                            ? 'bg-rose-50/60 text-rose-800'
                            : 'bg-neutral-100 text-neutral-700';
                      return (
                        <td
                          key={`${refundPct}-${cell.roi}`}
                          className={`py-2.5 px-2 text-right font-mono tabular-nums border-l border-white ${bgClass}`}
                        >
                          {cell.netProfit > 0 ? '+' : cell.netProfit < 0 ? '-' : ''}¥
                          {Math.abs(Math.round(cell.netProfit)).toLocaleString('zh-CN')}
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

      {/* SVG Profit Curve */}
      <section className="rounded-xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-neutral-100">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              净利润随支付 ROI 变化曲线
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              固定当前退货率（{currentRefundPct.toFixed(1)}%）与总消耗（{formatCurrency(campaignInputs.totalSpend)}）
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-neutral-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-rose-600" aria-hidden="true" />
              真实资金净利润
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-0.5 w-4 border-t border-dashed border-neutral-500"
                aria-hidden="true"
              />
              账面净利润（含赠款）
            </span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full min-w-[560px] h-auto"
            role="img"
            aria-label="净利润随支付 ROI 变化折线图"
          >
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const val = curveData.yMin + (curveData.yMax - curveData.yMin) * t;
              const y = toY(val);
              return (
                <g key={t}>
                  <line
                    x1={pad.left}
                    y1={y}
                    x2={svgW - pad.right}
                    y2={y}
                    stroke="#E5E7EB"
                    strokeWidth="1"
                  />
                  <text
                    x={pad.left - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-neutral-500 text-[10px] font-mono"
                  >
                    {val >= 0 ? `¥${Math.round(val)}` : `-¥${Math.abs(Math.round(val))}`}
                  </text>
                </g>
              );
            })}

            {/* Zero profit reference line */}
            {zeroY >= pad.top && zeroY <= svgH - pad.bottom && (
              <line
                x1={pad.left}
                y1={zeroY}
                x2={svgW - pad.right}
                y2={zeroY}
                stroke="#111827"
                strokeWidth="1.2"
                strokeOpacity="0.45"
              />
            )}

            {/* Break-even vertical marker */}
            {breakEvenPaidRoi !== null &&
              breakEvenPaidRoi >= curveData.minRoi &&
              breakEvenPaidRoi <= curveData.maxRoi && (
                <g>
                  <line
                    x1={toX(breakEvenPaidRoi)}
                    y1={pad.top}
                    x2={toX(breakEvenPaidRoi)}
                    y2={svgH - pad.bottom}
                    stroke="#047857"
                    strokeWidth="1"
                    strokeDasharray="4 3"
                  />
                  <text
                    x={toX(breakEvenPaidRoi)}
                    y={pad.top - 5}
                    textAnchor="middle"
                    className="fill-emerald-700 text-[10px] font-mono"
                  >
                    账面保本 {breakEvenPaidRoi.toFixed(2)}
                  </text>
                </g>
              )}

            {/* Book net profit dashed line */}
            <path
              d={bookPath}
              fill="none"
              stroke="#6B7280"
              strokeWidth="1.75"
              strokeDasharray="5 4"
            />

            {/* Real cash net profit line */}
            <path d={realPath} fill="none" stroke="#E11D48" strokeWidth="2.5" />

            {/* Current actualPaidRoi dot */}
            {campaignInputs.actualPaidRoi >= curveData.minRoi &&
              campaignInputs.actualPaidRoi <= curveData.maxRoi && (() => {
                const sim = { ...campaignInputs };
                const cur =
                  role === 'merchant'
                    ? calculateMerchantRoi(merchantInputs, sim).campaign.realCashNetProfit
                    : calculateCreatorRoi(creatorInputs, sim).campaign.realCashNetProfit;
                const cx = toX(campaignInputs.actualPaidRoi);
                const cy = toY(cur);
                return (
                  <g>
                    <circle cx={cx} cy={cy} r="5" fill="#E11D48" stroke="#FFFFFF" strokeWidth="2" />
                    <text
                      x={cx}
                      y={cy - 10}
                      textAnchor="middle"
                      className="fill-neutral-900 text-[10px] font-mono font-semibold"
                    >
                      当前 {campaignInputs.actualPaidRoi.toFixed(2)}
                    </text>
                  </g>
                );
              })()}

            {/* X-axis ticks */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const roi = curveData.minRoi + (curveData.maxRoi - curveData.minRoi) * t;
              const x = toX(roi);
              return (
                <text
                  key={t}
                  x={x}
                  y={svgH - 12}
                  textAnchor="middle"
                  className="fill-neutral-500 text-[10px] font-mono"
                >
                  ROI {roi.toFixed(2)}
                </text>
              );
            })}
          </svg>
        </div>
      </section>
    </div>
  );
}
