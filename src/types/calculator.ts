export type WorkspaceTab = 'calculator' | 'matrix' | 'history';

export interface CreatorRoiInputs {
  /** 佣金率（%，如 30 表示 30%） */
  commissionRate: number;
  /** 退货率（%，如 20 表示 20%） */
  refundRate: number;
  /** 平台技术服务费率（%，精选联盟常规 10%） */
  serviceFeeRate: number;
  /** 随心推投放消耗（元，常规最低起投 100） */
  spend: number;
  /** 实际或预估的后台支付 ROI */
  actualPaidRoi: number;
}

export interface CreatorRoiResult {
  valid: boolean;
  errorMessage?: string;
  /** 佣金系数（0~1） */
  commissionFactor: number;
  /** 有效成交系数：1 - 退货率 */
  retentionFactor: number;
  /** 服务费留存系数：1 - 服务费率 */
  serviceRetentionFactor: number;
  /** 综合实际到手佣金率 = 佣金率 × (1 - 退货率) × (1 - 服务费率) */
  effectiveCommissionRate: number;
  /** 签收单到手佣金率 = 佣金率 × (1 - 服务费率) */
  settledCommissionRate: number;
  /** 纯利保本支付 ROI（精确值）：1 ÷ 佣金率 ÷ (1 - 退货率) ÷ (1 - 服务费率) */
  breakEvenPaidRoi: number | null;
  /** 纯利保本支付 ROI（向下截断两位小数，对应部分教程写法如 4.62） */
  breakEvenPaidRoiTruncated: number | null;
  /** 保本净成交 ROI（扣除退货后口径）：1 ÷ 佣金率 ÷ (1 - 服务费率) */
  breakEvenNetRoi: number | null;
  /** 80% 成本保障参考红线（按保本 ROI 为目标出价时） */
  assurance80Threshold: number | null;
  /** 是否低于随心推常规 100 元起投门槛 */
  belowMinSpend: boolean;
  /** 支付 GMV = 消耗 × 实际支付 ROI */
  paidGmv: number;
  /** 有效成交 GMV（扣除退货）= 支付 GMV × (1 - 退货率) */
  netGmv: number;
  /** 毛佣金（未扣退货与服务费） */
  grossCommission: number;
  /** 退货流失佣金 */
  refundedCommission: number;
  /** 扣除的技术服务费 */
  serviceFeeAmount: number;
  /** 实际到手净佣金 */
  netCommission: number;
  /** 预估净利润 = 实际到手净佣金 - 投放消耗 */
  netProfit: number;
  /** 投产盈亏状态 */
  status: 'profit' | 'breakeven' | 'loss';
}

export interface SavedRecord {
  id: string;
  name: string;
  note: string;
  createdAt: string;
  inputs: CreatorRoiInputs;
  snapshot: {
    breakEvenPaidRoi: number | null;
    breakEvenNetRoi: number | null;
    effectiveCommissionRatePct: number;
    paidGmv: number;
    netCommission: number;
    netProfit: number;
  };
}
