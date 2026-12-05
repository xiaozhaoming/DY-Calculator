import type {
  AssuranceCriterionCheck,
  AssuranceInputs,
  AssuranceResult,
  CampaignInputs,
  CampaignSimulationResult,
  CreatorCalculationResult,
  CreatorInputs,
  MerchantCalculationResult,
  MerchantInputs,
  SavedScenario,
} from '../types/calculator';

export const SUIXINTUI_MIN_SPEND = 100;
export const ASSURANCE_ROI_RATIO = 0.8;
export const ASSURANCE_MAX_DAILY_EDITS = 2;
export const ASSURANCE_MIN_PAYOUT = 0.01;

function clampNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

function pctToRatio(pct: number): number {
  if (!Number.isFinite(pct)) return 0;
  return pct / 100;
}

function simulateCampaign(
  campaign: CampaignInputs,
  unitGmv: number,
  expectedProfitPerPaidOrder: number,
  totalRefundRate: number
): CampaignSimulationResult {
  const totalSpend = clampNonNegative(campaign.totalSpend);
  const appliedGrant = Math.min(totalSpend, clampNonNegative(campaign.couponGrantAmount));
  const cashSpendFaceValue = Math.max(0, totalSpend - appliedGrant);
  const iosMarkupRatio =
    campaign.rechargeChannel === 'ios_iap'
      ? clampNonNegative(campaign.iosMarkupRate) / 100
      : 0;
  const actualCashOutlay = cashSpendFaceValue * (1 + iosMarkupRatio);

  const reportPaidRoi = clampNonNegative(campaign.actualPaidRoi);
  const paidGmv = totalSpend * reportPaidRoi;
  const effectiveRate = Math.max(0, 1 - totalRefundRate);
  const netGmv = paidGmv * effectiveRate;
  const netPaidRoi = totalSpend > 0 ? netGmv / totalSpend : 0;
  const cashPaidRoi = actualCashOutlay > 0 ? paidGmv / actualCashOutlay : null;

  const paidOrders = unitGmv > 0 ? paidGmv / unitGmv : 0;
  const effectiveOrders = paidOrders * effectiveRate;
  const refundedOrders = paidOrders * totalRefundRate;

  const grossProfitBeforeAds = paidOrders * expectedProfitPerPaidOrder;
  const bookNetProfit = grossProfitBeforeAds - totalSpend;
  const realCashNetProfit = grossProfitBeforeAds - actualCashOutlay;

  const bookNetMarginOnNetGmv = netGmv > 0 ? bookNetProfit / netGmv : null;
  const realNetMarginOnNetGmv = netGmv > 0 ? realCashNetProfit / netGmv : null;
  const effectiveCpa = effectiveOrders > 0 ? totalSpend / effectiveOrders : null;

  let status: 'profit' | 'breakeven' | 'loss' = 'breakeven';
  if (realCashNetProfit > 0.01) status = 'profit';
  else if (realCashNetProfit < -0.01) status = 'loss';

  return {
    belowMinSpendThreshold: totalSpend > 0 && totalSpend < SUIXINTUI_MIN_SPEND,
    totalSpend,
    appliedGrant,
    cashSpendFaceValue,
    actualCashOutlay,
    paidGmv,
    netGmv,
    reportPaidRoi,
    netPaidRoi,
    cashPaidRoi,
    paidOrders,
    effectiveOrders,
    refundedOrders,
    grossProfitBeforeAds,
    bookNetProfit,
    realCashNetProfit,
    bookNetMarginOnNetGmv,
    realNetMarginOnNetGmv,
    effectiveCpa,
    status,
  };
}

/**
 * 商家自营（自播 / 短视频自卖）精准 ROI 与保本线测算
 * 严格区分：
 * - 官方技术服务费结算基数 = 消费者实付(含运费) + 平台券/主播券（不含商家券）
 * - 发货前秒退（不产生发出快递费和运费险） vs 发货后退货（产生发出快递费、运费险及可选货损）
 */
export function calculateMerchantRoi(
  inputs: MerchantInputs,
  campaign: CampaignInputs
): MerchantCalculationResult {
  const sellingPrice = clampNonNegative(inputs.sellingPrice);
  const merchantCoupon = clampNonNegative(inputs.merchantCoupon);
  const platformCoupon = clampNonNegative(inputs.platformCoupon);
  const shippingIncome = clampNonNegative(inputs.shippingIncome);
  const cogs = clampNonNegative(inputs.cogs);
  const shippingCost = clampNonNegative(inputs.shippingCost);
  const shippingInsurance = clampNonNegative(inputs.shippingInsurance);
  const otherFixedCost = clampNonNegative(inputs.otherFixedCost);

  const platformFeeRate = pctToRatio(clampNonNegative(inputs.platformFeeRate));
  const affiliateCommissionRate = pctToRatio(clampNonNegative(inputs.affiliateCommissionRate));
  const preShipRefundRate = pctToRatio(clampNonNegative(inputs.preShipRefundRate));
  const postShipRefundRate = pctToRatio(clampNonNegative(inputs.postShipRefundRate));
  const unrecoverableCogsRate = Math.min(1, pctToRatio(clampNonNegative(inputs.unrecoverableCogsRate)));
  const targetNetMarginRate = pctToRatio(clampNonNegative(inputs.targetNetMarginRate));

  const totalRefundRate = preShipRefundRate + postShipRefundRate;
  const priceAfterMerchantCoupon = sellingPrice - merchantCoupon;

  const invalidBase = (errorMessage: string): MerchantCalculationResult => ({
    valid: false,
    errorMessage,
    buyerCashPaid: 0,
    settlementBase: 0,
    unitGmv: 0,
    totalRefundRate,
    effectiveRate: 0,
    shippedRate: 0,
    baseUnitGrossProfit: 0,
    baseGrossMarginRate: 0,
    expectedProfitPerPaidOrder: 0,
    effectiveMarginRate: 0,
    isMarginPositive: false,
    basicBreakEvenRoi: null,
    simpleFormulaBreakEvenRoi: null,
    exactBreakEvenPaidRoi: null,
    exactBreakEvenNetRoi: null,
    targetPaidRoi: null,
    coldStartMinRoi: null,
    coldStartMaxRoi: null,
    unitBreakdown: {
      effectiveRevenue: 0,
      cogsCost: 0,
      damagedReturnCost: 0,
      platformFee: 0,
      affiliateCommission: 0,
      shippingCost: 0,
      shippingInsurance: 0,
      otherFixedCost: 0,
    },
    campaign: simulateCampaign(campaign, 0, 0, 0),
  });

  if (sellingPrice <= 0) {
    return invalidBase('商品标价必须大于 0 元。');
  }
  if (priceAfterMerchantCoupon <= 0) {
    return invalidBase('商家优惠券不能大于或等于商品标价。');
  }
  if (totalRefundRate >= 1) {
    return invalidBase('发货前秒退率与发货后退货率之和必须小于 100%。');
  }
  if (platformFeeRate + affiliateCommissionRate >= 1) {
    return invalidBase('平台技术服务费率与达人佣金率之和必须小于 100%。');
  }

  // 消费者实付现金（含运费，扣除商家券与平台券）
  const buyerCashPaid = Math.max(0, priceAfterMerchantCoupon - platformCoupon + shippingIncome);
  // 官方技术服务费结算基数：消费者实付（含运费）+ 平台券/主播券（即不含商家券）
  const settlementBase = priceAfterMerchantCoupon + shippingIncome;
  // 平台 GMV 口径
  const unitGmv =
    inputs.gmvBasis === 'listed_price' ? sellingPrice + shippingIncome : settlementBase;

  const effectiveRate = 1 - totalRefundRate;
  const shippedRate = 1 - preShipRefundRate;

  // 不计退货时的单件基础毛利
  const baseUnitGrossProfit =
    settlementBase * (1 - platformFeeRate - affiliateCommissionRate) -
    cogs -
    shippingCost -
    shippingInsurance -
    otherFixedCost;
  const baseGrossMarginRate = unitGmv > 0 ? baseUnitGrossProfit / unitGmv : 0;

  // 官方简易公式参考：1 / [毛利率 × (1 - 退货率) × (1 - 平台扣点)]
  // 注：此处毛利率取不含平台扣点的商品毛利率，避免重复扣点
  const preFeeGrossMarginRate =
    unitGmv > 0
      ? (settlementBase - cogs - shippingCost - shippingInsurance - otherFixedCost) / unitGmv
      : 0;
  const simpleDenom = preFeeGrossMarginRate * effectiveRate * (1 - platformFeeRate);
  const simpleFormulaBreakEvenRoi = simpleDenom > 0 ? 1 / simpleDenom : null;

  // 单笔支付订单期望收支拆解
  const effectiveRevenue = effectiveRate * settlementBase;
  const cogsCost = effectiveRate * cogs;
  const damagedReturnCost = postShipRefundRate * cogs * unrecoverableCogsRate;
  const platformFee = effectiveRate * settlementBase * platformFeeRate;
  const affiliateCommission = effectiveRate * settlementBase * affiliateCommissionRate;
  const expShippingCost = shippedRate * shippingCost;
  const expShippingInsurance = shippedRate * shippingInsurance;
  const expOtherFixedCost = effectiveRate * otherFixedCost;

  const expectedProfitPerPaidOrder =
    effectiveRevenue -
    cogsCost -
    damagedReturnCost -
    platformFee -
    affiliateCommission -
    expShippingCost -
    expShippingInsurance -
    expOtherFixedCost;

  const effectiveMarginRate = unitGmv > 0 ? expectedProfitPerPaidOrder / unitGmv : 0;
  const isMarginPositive = expectedProfitPerPaidOrder > 0;

  const basicBreakEvenRoi = baseUnitGrossProfit > 0 ? unitGmv / baseUnitGrossProfit : null;
  const exactBreakEvenPaidRoi = isMarginPositive ? unitGmv / expectedProfitPerPaidOrder : null;
  const exactBreakEvenNetRoi =
    exactBreakEvenPaidRoi !== null ? exactBreakEvenPaidRoi * effectiveRate : null;

  // 目标净利率（相对支付 GMV）所需支付 ROI
  const targetDenom = expectedProfitPerPaidOrder - unitGmv * targetNetMarginRate;
  const targetPaidRoi = targetDenom > 0 ? unitGmv / targetDenom : null;

  // 官方学习中心实操建议：冷启动期可参考保本 ROI 的 0.8 ~ 1.0 倍
  const coldStartMinRoi = exactBreakEvenPaidRoi !== null ? exactBreakEvenPaidRoi * 0.8 : null;
  const coldStartMaxRoi = exactBreakEvenPaidRoi;

  const campaignSim = simulateCampaign(
    campaign,
    unitGmv,
    expectedProfitPerPaidOrder,
    totalRefundRate
  );

  return {
    valid: true,
    buyerCashPaid,
    settlementBase,
    unitGmv,
    totalRefundRate,
    effectiveRate,
    shippedRate,
    baseUnitGrossProfit,
    baseGrossMarginRate,
    expectedProfitPerPaidOrder,
    effectiveMarginRate,
    isMarginPositive,
    basicBreakEvenRoi,
    simpleFormulaBreakEvenRoi,
    exactBreakEvenPaidRoi,
    exactBreakEvenNetRoi,
    targetPaidRoi,
    coldStartMinRoi,
    coldStartMaxRoi,
    unitBreakdown: {
      effectiveRevenue,
      cogsCost,
      damagedReturnCost,
      platformFee,
      affiliateCommission,
      shippingCost: expShippingCost,
      shippingInsurance: expShippingInsurance,
      otherFixedCost: expOtherFixedCost,
    },
    campaign: campaignSim,
  };
}

/**
 * 达人纯佣带货（精选联盟自投随心推）保本 ROI 测算
 * 公式：保本支付 ROI = 1 / [佣金率 × (1 - 退货率) × (1 - 推广者技术服务费率) × (1 - 机构分成)]
 */
export function calculateCreatorRoi(
  inputs: CreatorInputs,
  campaign: CampaignInputs
): CreatorCalculationResult {
  const sellingPrice = clampNonNegative(inputs.sellingPrice);
  const commissionRate = pctToRatio(clampNonNegative(inputs.commissionRate));
  const creatorTechFeeRate = pctToRatio(clampNonNegative(inputs.creatorTechFeeRate));
  const mcnSplitRate = pctToRatio(clampNonNegative(inputs.mcnSplitRate));
  const totalRefundRate = pctToRatio(clampNonNegative(inputs.totalRefundRate));
  const targetNetMarginRate = pctToRatio(clampNonNegative(inputs.targetNetMarginRate));

  const invalidBase = (errorMessage: string): CreatorCalculationResult => ({
    valid: false,
    errorMessage,
    totalRefundRate,
    effectiveRate: 0,
    settledNetCommissionRate: 0,
    effectiveNetCommissionRate: 0,
    expectedCommissionPerPaidOrder: 0,
    isMarginPositive: false,
    breakEvenPaidRoi: null,
    breakEvenNetRoi: null,
    targetPaidRoi: null,
    coldStartMinRoi: null,
    coldStartMaxRoi: null,
    unitBreakdown: {
      grossCommission: 0,
      refundedCommissionLoss: 0,
      techServiceFee: 0,
      mcnSplitFee: 0,
      netCommission: 0,
    },
    campaign: simulateCampaign(campaign, 0, 0, 0),
  });

  if (sellingPrice <= 0) {
    return invalidBase('商品客单价必须大于 0 元。');
  }
  if (commissionRate <= 0 || commissionRate >= 1) {
    return invalidBase('佣金率需在 0% 到 100% 之间。');
  }
  if (totalRefundRate >= 1) {
    return invalidBase('总退货退款率必须小于 100%。');
  }
  if (creatorTechFeeRate >= 1 || mcnSplitRate >= 1) {
    return invalidBase('技术服务费率与机构分成比例必须小于 100%。');
  }

  const effectiveRate = 1 - totalRefundRate;
  const settledNetCommissionRate = commissionRate * (1 - creatorTechFeeRate) * (1 - mcnSplitRate);
  const effectiveNetCommissionRate = settledNetCommissionRate * effectiveRate;

  const grossCommission = sellingPrice * commissionRate;
  const refundedCommissionLoss = grossCommission * totalRefundRate;
  const afterRefundCommission = grossCommission * effectiveRate;
  const techServiceFee = afterRefundCommission * creatorTechFeeRate;
  const afterTechCommission = afterRefundCommission - techServiceFee;
  const mcnSplitFee = afterTechCommission * mcnSplitRate;
  const netCommission = afterTechCommission - mcnSplitFee;

  const isMarginPositive = effectiveNetCommissionRate > 0;
  const breakEvenPaidRoi = isMarginPositive ? 1 / effectiveNetCommissionRate : null;
  const breakEvenNetRoi = settledNetCommissionRate > 0 ? 1 / settledNetCommissionRate : null;

  const targetDenom = effectiveNetCommissionRate - targetNetMarginRate;
  const targetPaidRoi = targetDenom > 0 ? 1 / targetDenom : null;

  const coldStartMinRoi = breakEvenPaidRoi !== null ? breakEvenPaidRoi * 0.8 : null;
  const coldStartMaxRoi = breakEvenPaidRoi;

  const campaignSim = simulateCampaign(campaign, sellingPrice, netCommission, totalRefundRate);

  return {
    valid: true,
    totalRefundRate,
    effectiveRate,
    settledNetCommissionRate,
    effectiveNetCommissionRate,
    expectedCommissionPerPaidOrder: netCommission,
    isMarginPositive,
    breakEvenPaidRoi,
    breakEvenNetRoi,
    targetPaidRoi,
    coldStartMinRoi,
    coldStartMaxRoi,
    unitBreakdown: {
      grossCommission,
      refundedCommissionLoss,
      techServiceFee,
      mcnSplitFee,
      netCommission,
    },
    campaign: campaignSim,
  };
}

/**
 * 巨量千川 / 小店随心推 官方「支付 ROI 成本保障（自动赔付）」核算
 * - 总预期消耗 = Σ (GMV_i / 目标ROI_i)
 * - 赔付金额 = 总实际消耗 - 总预期消耗（需 >= 0.01 元）
 * - 触发条件：实际支付 ROI < 目标 ROI × 80%、转化数达标、单日修改次数 <= 2、无违规
 */
export function calculateCostAssurance(inputs: AssuranceInputs): AssuranceResult {
  const actualSpend = clampNonNegative(inputs.actualSpend);
  const excludedBoostSpend = clampNonNegative(inputs.excludedBoostSpend);
  const eligibleSpend = Math.max(0, actualSpend - excludedBoostSpend);
  const conversionCount = Math.floor(clampNonNegative(inputs.conversionCount));
  const minThreshold = Math.max(1, Math.floor(clampNonNegative(inputs.minConversionThreshold)));
  const maxDailyEdits = Math.floor(clampNonNegative(inputs.maxDailyEdits));

  if (inputs.segments.length === 0) {
    return {
      valid: false,
      errorMessage: '请至少保留一个出价阶段。',
      eligibleSpend,
      totalGmv: 0,
      actualPaidRoi: 0,
      weightedTargetRoi: 0,
      triggerRoiThreshold: 0,
      expectedSpend: 0,
      rawCompensation: 0,
      finalCompensation: 0,
      isEligible: false,
      checks: [],
    };
  }

  for (const seg of inputs.segments) {
    if (!Number.isFinite(seg.targetRoi) || seg.targetRoi <= 0) {
      return {
        valid: false,
        errorMessage: `「${seg.label}」的目标支付 ROI 必须大于 0。`,
        eligibleSpend,
        totalGmv: 0,
        actualPaidRoi: 0,
        weightedTargetRoi: 0,
        triggerRoiThreshold: 0,
        expectedSpend: 0,
        rawCompensation: 0,
        finalCompensation: 0,
        isEligible: false,
        checks: [],
      };
    }
  }

  if (eligibleSpend <= 0) {
    return {
      valid: false,
      errorMessage: '纳入保障核算的实际消耗必须大于 0 元。',
      eligibleSpend,
      totalGmv: 0,
      actualPaidRoi: 0,
      weightedTargetRoi: 0,
      triggerRoiThreshold: 0,
      expectedSpend: 0,
      rawCompensation: 0,
      finalCompensation: 0,
      isEligible: false,
      checks: [],
    };
  }

  let totalGmv = 0;
  let expectedSpend = 0;
  for (const seg of inputs.segments) {
    const gmv = clampNonNegative(seg.gmv);
    totalGmv += gmv;
    expectedSpend += gmv / seg.targetRoi;
  }

  const actualPaidRoi = totalGmv / eligibleSpend;
  const weightedTargetRoi =
    expectedSpend > 0 ? totalGmv / expectedSpend : inputs.segments[0].targetRoi;
  const triggerRoiThreshold = weightedTargetRoi * ASSURANCE_ROI_RATIO;

  const rawCompensation = Math.max(0, eligibleSpend - expectedSpend);

  // 严格小于 0.8 × 目标 ROI（处理浮点精度误差）
  const roiBelow80Pct = actualPaidRoi < triggerRoiThreshold - 1e-9;
  const conversionOk = conversionCount >= minThreshold;
  const editsOk = maxDailyEdits <= ASSURANCE_MAX_DAILY_EDITS;
  const complianceOk = !inputs.hasViolation;
  const payoutFloorOk = rawCompensation >= ASSURANCE_MIN_PAYOUT;

  const checks: AssuranceCriterionCheck[] = [
    {
      id: 'roi_threshold',
      label: '实际支付 ROI 低于目标值的 80%',
      passed: roiBelow80Pct,
      detail: roiBelow80Pct
        ? `实际 ${actualPaidRoi.toFixed(2)} < 红线 ${triggerRoiThreshold.toFixed(2)}（目标 ${weightedTargetRoi.toFixed(2)} × 80%）`
        : `实际 ${actualPaidRoi.toFixed(2)} ≥ 红线 ${triggerRoiThreshold.toFixed(2)}，未跌破 80% 保障线`,
    },
    {
      id: 'conversions',
      label: `周期内成交转化数 ≥ ${minThreshold} 单`,
      passed: conversionOk,
      detail: conversionOk
        ? `已达成 ${conversionCount} 单转化`
        : `当前 ${conversionCount} 单，还差 ${minThreshold - conversionCount} 单`,
    },
    {
      id: 'edits',
      label: `单日修改 ROI 目标/定向次数 ≤ ${ASSURANCE_MAX_DAILY_EDITS} 次`,
      passed: editsOk,
      detail: editsOk
        ? `单日最高修改 ${maxDailyEdits} 次，符合防频改要求`
        : `单日修改 ${maxDailyEdits} 次，超过 2 次上限，保障资格失效`,
    },
    {
      id: 'compliance',
      label: '账号与订单无违规/刷单行为',
      passed: complianceOk,
      detail: complianceOk ? '合规正常' : '存在违规或异常作弊，不予赔付',
    },
  ];

  const isEligible =
    roiBelow80Pct && conversionOk && editsOk && complianceOk && payoutFloorOk;
  const finalCompensation = isEligible ? Math.round(rawCompensation * 100) / 100 : 0;

  return {
    valid: true,
    eligibleSpend,
    totalGmv,
    actualPaidRoi,
    weightedTargetRoi,
    triggerRoiThreshold,
    expectedSpend,
    rawCompensation,
    finalCompensation,
    isEligible,
    checks,
  };
}

export interface SensitivityMatrix {
  roiColumns: number[];
  refundRowsPct: number[];
  cells: Array<
    Array<{
      roi: number;
      refundPct: number;
      netProfit: number;
      netGmv: number;
      status: 'profit' | 'breakeven' | 'loss';
    }>
  >;
}

/**
 * 生成「实际支付 ROI × 总退货率」二维真实资金盈亏矩阵
 */
export function buildSensitivityMatrix(
  role: 'merchant' | 'creator',
  merchantInputs: MerchantInputs,
  creatorInputs: CreatorInputs,
  campaignInputs: CampaignInputs,
  centerRoi: number
): SensitivityMatrix {
  const safeCenter = Math.max(0.8, Number.isFinite(centerRoi) ? centerRoi : 3);
  const stepRoi = safeCenter >= 6 ? 0.6 : safeCenter >= 3 ? 0.4 : 0.25;
  const roiColumns = [-3, -2, -1, 0, 1, 2, 3].map((offset) =>
    Math.max(0.4, Math.round((safeCenter + offset * stepRoi) * 100) / 100)
  );

  const baseRefundPct =
    role === 'merchant'
      ? merchantInputs.preShipRefundRate + merchantInputs.postShipRefundRate
      : creatorInputs.totalRefundRate;

  const rawRows = [-15, -10, -5, 0, 5, 10, 15].map((d) =>
    Math.min(85, Math.max(0, Math.round((baseRefundPct + d) * 10) / 10))
  );
  // 去重并排序
  const refundRowsPct = Array.from(new Set(rawRows)).sort((a, b) => a - b);

  const preShare =
    role === 'merchant' && baseRefundPct > 0
      ? merchantInputs.preShipRefundRate / baseRefundPct
      : 0.3;

  const cells = refundRowsPct.map((refundPct) =>
    roiColumns.map((roi) => {
      const simCampaign: CampaignInputs = { ...campaignInputs, actualPaidRoi: roi };
      if (role === 'merchant') {
        const pre = Math.round(refundPct * preShare * 100) / 100;
        const post = Math.max(0, Math.round((refundPct - pre) * 100) / 100);
        const res = calculateMerchantRoi(
          { ...merchantInputs, preShipRefundRate: pre, postShipRefundRate: post },
          simCampaign
        );
        return {
          roi,
          refundPct,
          netProfit: res.campaign.realCashNetProfit,
          netGmv: res.campaign.netGmv,
          status: res.campaign.status,
        };
      } else {
        const res = calculateCreatorRoi(
          { ...creatorInputs, totalRefundRate: refundPct },
          simCampaign
        );
        return {
          roi,
          refundPct,
          netProfit: res.campaign.realCashNetProfit,
          netGmv: res.campaign.netGmv,
          status: res.campaign.status,
        };
      }
    })
  );

  return { roiColumns, refundRowsPct, cells };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportScenariosToCsv(scenarios: SavedScenario[]): string {
  const headers = [
    '方案名称',
    '模式',
    '类目/标签',
    '保存时间',
    '总退货率(%)',
    '保本支付ROI',
    '保本净成交ROI',
    '预估/实际支付ROI',
    '随心推总消耗(元)',
    '支付GMV(元)',
    '真实资金净利润(元)',
    '备注',
  ];
  const rows = scenarios.map((s) => [
    s.name,
    s.role === 'merchant' ? '商家自营' : '达人纯佣',
    s.categoryLabel,
    s.createdAt,
    s.snapshot.totalRefundRatePct.toFixed(1),
    s.snapshot.breakEvenPaidRoi !== null ? s.snapshot.breakEvenPaidRoi.toFixed(2) : '无法保本',
    s.snapshot.breakEvenNetRoi !== null ? s.snapshot.breakEvenNetRoi.toFixed(2) : '无法保本',
    s.snapshot.actualPaidRoi.toFixed(2),
    s.snapshot.totalSpend.toFixed(2),
    s.snapshot.paidGmv.toFixed(2),
    s.snapshot.realCashNetProfit.toFixed(2),
    s.note,
  ]);
  const bom = '\uFEFF';
  return bom + [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function formatCurrency(value: number, showSign = false): string {
  if (!Number.isFinite(value)) return '—';
  const sign = showSign ? (value > 0 ? '+' : value < 0 ? '-' : '') : value < 0 ? '-' : '';
  const abs = Math.abs(value);
  return `${sign}¥${abs.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatRoi(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '无法保本';
  return value.toFixed(2);
}

export function formatPct(ratio: number | null, digits = 1): string {
  if (ratio === null || !Number.isFinite(ratio)) return '—';
  return `${(ratio * 100).toFixed(digits)}%`;
}
