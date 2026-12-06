import type {
  CreatorRoiInputs,
  CreatorRoiResult,
  SavedRecord,
} from '../types/calculator';

export const SUIXINTUI_MIN_SPEND = 100;

/** 默认值直接对齐用户截图中的示例：佣金率 30%，退货率 20%，服务费 10% */
export const DEFAULT_INPUTS: CreatorRoiInputs = {
  commissionRate: 30,
  refundRate: 20,
  serviceFeeRate: 10,
  spend: 100,
  actualPaidRoi: 5.0,
};

function clampNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

function truncate2(value: number): number {
  return Math.floor(value * 100 + 1e-9) / 100;
}

/**
 * 达人纯利保本 ROI 计算
 * 核心公式：纯利保本 ROI = 1 ÷ 佣金率 ÷ (1 - 退货率) ÷ (1 - 服务费率)
 * 示例：佣金 30%、退货 20%、服务费 10% -> 1 ÷ 0.3 ÷ 0.8 ÷ 0.9 = 4.6296...（四舍五入 4.63，截断 4.62）
 */
export function calculateCreatorRoi(inputs: CreatorRoiInputs): CreatorRoiResult {
  const commissionPct = clampNonNegative(inputs.commissionRate);
  const refundPct = clampNonNegative(inputs.refundRate);
  const serviceFeePct = clampNonNegative(inputs.serviceFeeRate);
  const spend = clampNonNegative(inputs.spend);
  const actualPaidRoi = clampNonNegative(inputs.actualPaidRoi);

  const invalid = (errorMessage: string): CreatorRoiResult => ({
    valid: false,
    errorMessage,
    commissionFactor: 0,
    retentionFactor: 0,
    serviceRetentionFactor: 0,
    effectiveCommissionRate: 0,
    settledCommissionRate: 0,
    breakEvenPaidRoi: null,
    breakEvenPaidRoiTruncated: null,
    breakEvenNetRoi: null,
    assurance80Threshold: null,
    belowMinSpend: false,
    paidGmv: 0,
    netGmv: 0,
    grossCommission: 0,
    refundedCommission: 0,
    serviceFeeAmount: 0,
    netCommission: 0,
    netProfit: 0,
    status: 'breakeven',
  });

  if (commissionPct <= 0 || commissionPct > 100) {
    return invalid('佣金率需大于 0% 且不超过 100%。');
  }
  if (refundPct >= 100) {
    return invalid('退货率必须小于 100%。');
  }
  if (serviceFeePct >= 100) {
    return invalid('技术服务费率必须小于 100%。');
  }

  const commissionFactor = commissionPct / 100;
  const retentionFactor = 1 - refundPct / 100;
  const serviceRetentionFactor = 1 - serviceFeePct / 100;

  const settledCommissionRate = commissionFactor * serviceRetentionFactor;
  const effectiveCommissionRate =
    commissionFactor * retentionFactor * serviceRetentionFactor;

  const breakEvenPaidRoi =
    1 / commissionFactor / retentionFactor / serviceRetentionFactor;
  const breakEvenPaidRoiTruncated = truncate2(breakEvenPaidRoi);
  const breakEvenNetRoi = 1 / commissionFactor / serviceRetentionFactor;
  const assurance80Threshold = breakEvenPaidRoi * 0.8;

  const paidGmv = spend * actualPaidRoi;
  const netGmv = paidGmv * retentionFactor;
  const grossCommission = paidGmv * commissionFactor;
  const refundedCommission = grossCommission * (refundPct / 100);
  const afterRefundCommission = grossCommission * retentionFactor;
  const serviceFeeAmount = afterRefundCommission * (serviceFeePct / 100);
  const netCommission = afterRefundCommission - serviceFeeAmount;
  const netProfit = netCommission - spend;

  let status: 'profit' | 'breakeven' | 'loss' = 'breakeven';
  if (netProfit > 0.01) status = 'profit';
  else if (netProfit < -0.01) status = 'loss';

  return {
    valid: true,
    commissionFactor,
    retentionFactor,
    serviceRetentionFactor,
    effectiveCommissionRate,
    settledCommissionRate,
    breakEvenPaidRoi,
    breakEvenPaidRoiTruncated,
    breakEvenNetRoi,
    assurance80Threshold,
    belowMinSpend: spend > 0 && spend < SUIXINTUI_MIN_SPEND,
    paidGmv,
    netGmv,
    grossCommission,
    refundedCommission,
    serviceFeeAmount,
    netCommission,
    netProfit,
    status,
  };
}

/** 选品速查表：佣金率 × 退货率 -> 纯利保本 ROI */
export function buildBreakEvenLookupTable(
  serviceFeeRate: number,
  commissionCols = [10, 15, 20, 25, 30, 35, 40, 50],
  refundRows = [0, 5, 10, 15, 20, 25, 30, 40, 50]
) {
  const cells = refundRows.map((refundRate) =>
    commissionCols.map((commissionRate) => {
      const res = calculateCreatorRoi({
        commissionRate,
        refundRate,
        serviceFeeRate,
        spend: 100,
        actualPaidRoi: 1,
      });
      return {
        commissionRate,
        refundRate,
        breakEvenRoi: res.breakEvenPaidRoi,
      };
    })
  );
  return { commissionCols, refundRows, cells };
}

/** 盈亏速查表：实际支付 ROI × 退货率 -> 预估净利润 */
export function buildProfitMatrix(inputs: CreatorRoiInputs, centerRoi: number) {
  const safeCenter = Math.max(1, Number.isFinite(centerRoi) ? centerRoi : 4.5);
  const step = safeCenter >= 8 ? 0.8 : safeCenter >= 4 ? 0.5 : 0.3;
  const roiCols = [-3, -2, -1, 0, 1, 2, 3].map((d) =>
    Math.max(0.5, Math.round((safeCenter + d * step) * 100) / 100)
  );

  const rawRows = [-15, -10, -5, 0, 5, 10, 15].map((d) =>
    Math.min(80, Math.max(0, Math.round((inputs.refundRate + d) * 10) / 10))
  );
  const refundRows = Array.from(new Set(rawRows)).sort((a, b) => a - b);

  const cells = refundRows.map((refundRate) =>
    roiCols.map((roi) => {
      const res = calculateCreatorRoi({
        ...inputs,
        refundRate,
        actualPaidRoi: roi,
      });
      return {
        roi,
        refundRate,
        netProfit: res.netProfit,
        status: res.status,
      };
    })
  );
  return { roiCols, refundRows, cells };
}

function escapeCsv(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRecordsToCsv(records: SavedRecord[]): string {
  const headers = [
    '记录名称',
    '保存时间',
    '佣金率(%)',
    '退货率(%)',
    '服务费率(%)',
    '有效到手佣金率(%)',
    '纯利保本支付ROI',
    '保本净成交ROI',
    '投放消耗(元)',
    '实际/预估支付ROI',
    '支付GMV(元)',
    '到手净佣金(元)',
    '预估净利润(元)',
    '备注',
  ];
  const rows = records.map((r) => [
    r.name,
    r.createdAt,
    r.inputs.commissionRate,
    r.inputs.refundRate,
    r.inputs.serviceFeeRate,
    r.snapshot.effectiveCommissionRatePct.toFixed(2),
    r.snapshot.breakEvenPaidRoi !== null ? r.snapshot.breakEvenPaidRoi.toFixed(2) : '',
    r.snapshot.breakEvenNetRoi !== null ? r.snapshot.breakEvenNetRoi.toFixed(2) : '',
    r.inputs.spend.toFixed(2),
    r.inputs.actualPaidRoi.toFixed(2),
    r.snapshot.paidGmv.toFixed(2),
    r.snapshot.netCommission.toFixed(2),
    r.snapshot.netProfit.toFixed(2),
    r.note,
  ]);
  return (
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n')
  );
}

export function formatMoney(value: number, showSign = false): string {
  if (!Number.isFinite(value)) return '—';
  const sign = showSign ? (value > 0 ? '+' : value < 0 ? '-' : '') : value < 0 ? '-' : '';
  return `${sign}¥${Math.abs(value).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
