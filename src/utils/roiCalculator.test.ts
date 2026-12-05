import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCostAssurance,
  calculateCreatorRoi,
  calculateMerchantRoi,
  buildSensitivityMatrix,
  exportScenariosToCsv,
} from './roiCalculator';
import type {
  AssuranceInputs,
  CampaignInputs,
  CreatorInputs,
  MerchantInputs,
  SavedScenario,
} from '../types/calculator';

const baseCampaign: CampaignInputs = {
  totalSpend: 1000,
  couponGrantAmount: 0,
  actualPaidRoi: 4.0,
  rechargeChannel: 'direct',
  iosMarkupRate: 42.86,
  scene: 'live_room',
  attributionWindow: '7d',
};

test('merchant break-even ROI without refund matches exact accounting identity', () => {
  const inputs: MerchantInputs = {
    sellingPrice: 100,
    merchantCoupon: 0,
    platformCoupon: 0,
    shippingIncome: 0,
    cogs: 30,
    shippingCost: 5,
    shippingInsurance: 0,
    otherFixedCost: 0,
    platformFeeRate: 5,
    affiliateCommissionRate: 0,
    preShipRefundRate: 0,
    postShipRefundRate: 0,
    unrecoverableCogsRate: 0,
    targetNetMarginRate: 10,
    gmvBasis: 'paid_net_merchant_coupon',
  };

  const res = calculateMerchantRoi(inputs, baseCampaign);
  assert.equal(res.valid, true);
  // Gross profit = 100 - 30 - 5 - 5 = 60 -> break-even ROI = 100 / 60 = 1.6667
  assert.ok(Math.abs(res.expectedProfitPerPaidOrder - 60) < 1e-6);
  assert.ok(res.exactBreakEvenPaidRoi !== null);
  assert.ok(Math.abs(res.exactBreakEvenPaidRoi - 100 / 60) < 1e-6);
  // Target 10% net margin -> denom = 60 - 10 = 50 -> target ROI = 2.0
  assert.ok(res.targetPaidRoi !== null);
  assert.ok(Math.abs(res.targetPaidRoi - 2.0) < 1e-6);
});

test('merchant coupon excluded from platform fee base while platform coupon included', () => {
  const inputs: MerchantInputs = {
    sellingPrice: 120,
    merchantCoupon: 20, // excluded -> settlement base = 100
    platformCoupon: 15, // included in settlement base -> buyer pays 85, base stays 100
    shippingIncome: 0,
    cogs: 40,
    shippingCost: 0,
    shippingInsurance: 0,
    otherFixedCost: 0,
    platformFeeRate: 5, // 5% of 100 = 5
    affiliateCommissionRate: 0,
    preShipRefundRate: 0,
    postShipRefundRate: 0,
    unrecoverableCogsRate: 0,
    targetNetMarginRate: 0,
    gmvBasis: 'paid_net_merchant_coupon',
  };

  const res = calculateMerchantRoi(inputs, baseCampaign);
  assert.equal(res.buyerCashPaid, 85);
  assert.equal(res.settlementBase, 100);
  assert.equal(res.unitBreakdown.platformFee, 5);
  assert.equal(res.expectedProfitPerPaidOrder, 55);
});

test('pre-ship refund skips shipping cost while post-ship refund incurs shipping cost', () => {
  const inputs: MerchantInputs = {
    sellingPrice: 100,
    merchantCoupon: 0,
    platformCoupon: 0,
    shippingIncome: 0,
    cogs: 40,
    shippingCost: 10,
    shippingInsurance: 2,
    otherFixedCost: 0,
    platformFeeRate: 5,
    affiliateCommissionRate: 0,
    preShipRefundRate: 10, // 90% shipped
    postShipRefundRate: 20, // 70% effective
    unrecoverableCogsRate: 0,
    targetNetMarginRate: 0,
    gmvBasis: 'paid_net_merchant_coupon',
  };

  const res = calculateMerchantRoi(inputs, baseCampaign);
  assert.ok(Math.abs(res.shippedRate - 0.9) < 1e-6);
  assert.ok(Math.abs(res.effectiveRate - 0.7) < 1e-6);
  // shippingCost = 0.9 * 10 = 9, insurance = 0.9 * 2 = 1.8
  assert.ok(Math.abs(res.unitBreakdown.shippingCost - 9) < 1e-6);
  assert.ok(Math.abs(res.unitBreakdown.shippingInsurance - 1.8) < 1e-6);
  // effectiveRevenue = 70, cogs = 28, platformFee = 3.5 -> profit = 70 - 28 - 3.5 - 9 - 1.8 = 27.7
  assert.ok(Math.abs(res.expectedProfitPerPaidOrder - 27.7) < 1e-6);
  // net break-even ROI = paid break-even ROI * 0.7
  assert.ok(
    res.exactBreakEvenPaidRoi !== null &&
      res.exactBreakEvenNetRoi !== null &&
      Math.abs(res.exactBreakEvenNetRoi - res.exactBreakEvenPaidRoi * 0.7) < 1e-6
  );
});

test('coupon grant reduces real cash outlay while keeping report ROI based on total spend', () => {
  const inputs: MerchantInputs = {
    sellingPrice: 100,
    merchantCoupon: 0,
    platformCoupon: 0,
    shippingIncome: 0,
    cogs: 50,
    shippingCost: 0,
    shippingInsurance: 0,
    otherFixedCost: 0,
    platformFeeRate: 0,
    affiliateCommissionRate: 0,
    preShipRefundRate: 0,
    postShipRefundRate: 0,
    unrecoverableCogsRate: 0,
    targetNetMarginRate: 0,
    gmvBasis: 'paid_net_merchant_coupon',
  };
  const campaign: CampaignInputs = {
    ...baseCampaign,
    totalSpend: 1000,
    couponGrantAmount: 300,
    actualPaidRoi: 2.0, // GMV = 2000, profit before ads = 1000
  };
  const res = calculateMerchantRoi(inputs, campaign);
  assert.equal(res.campaign.bookNetProfit, 0);
  assert.equal(res.campaign.realCashNetProfit, 300);
  assert.equal(res.campaign.appliedGrant, 300);
  assert.equal(res.campaign.cashSpendFaceValue, 700);
});

test('creator pure commission break-even ROI applies refund, tech fee, and MCN split', () => {
  const inputs: CreatorInputs = {
    sellingPrice: 100,
    commissionRate: 20, // 0.2
    creatorTechFeeRate: 10, // * 0.9
    mcnSplitRate: 0,
    totalRefundRate: 0,
    targetNetMarginRate: 0,
  };
  const res = calculateCreatorRoi(inputs, baseCampaign);
  assert.equal(res.valid, true);
  // net commission rate = 0.2 * 0.9 = 0.18 -> break-even ROI = 1 / 0.18 = 5.5556
  assert.ok(Math.abs(res.effectiveNetCommissionRate - 0.18) < 1e-6);
  assert.ok(res.breakEvenPaidRoi !== null);
  assert.ok(Math.abs(res.breakEvenPaidRoi - 1 / 0.18) < 1e-6);
});

test('cost assurance triggers payout when actual ROI < 80% target and all checks pass', () => {
  const inputs: AssuranceInputs = {
    actualSpend: 1000,
    conversionCount: 12,
    minConversionThreshold: 10,
    maxDailyEdits: 2,
    hasViolation: false,
    excludedBoostSpend: 0,
    segments: [{ id: '1', label: '阶段1', gmv: 1500, targetRoi: 2.0 }],
  };
  // actual ROI = 1.5 < 2.0 * 0.8 (1.6)
  // expectedSpend = 1500 / 2.0 = 750 -> payout = 1000 - 750 = 250
  const res = calculateCostAssurance(inputs);
  assert.equal(res.isEligible, true);
  assert.equal(res.expectedSpend, 750);
  assert.equal(res.finalCompensation, 250);
});

test('cost assurance disqualifies when daily edits exceed 2 or ROI equals 80%', () => {
  const tooManyEdits = calculateCostAssurance({
    actualSpend: 1000,
    conversionCount: 12,
    minConversionThreshold: 10,
    maxDailyEdits: 3,
    hasViolation: false,
    excludedBoostSpend: 0,
    segments: [{ id: '1', label: '阶段1', gmv: 1500, targetRoi: 2.0 }],
  });
  assert.equal(tooManyEdits.isEligible, false);
  assert.equal(tooManyEdits.finalCompensation, 0);

  const exactly80 = calculateCostAssurance({
    actualSpend: 1000,
    conversionCount: 12,
    minConversionThreshold: 10,
    maxDailyEdits: 0,
    hasViolation: false,
    excludedBoostSpend: 0,
    segments: [{ id: '1', label: '阶段1', gmv: 1600, targetRoi: 2.0 }],
  });
  assert.equal(exactly80.isEligible, false);
  assert.equal(exactly80.finalCompensation, 0);
});

test('cost assurance supports multi-segment Σ(GMV_i / targetROI_i)', () => {
  const res = calculateCostAssurance({
    actualSpend: 1000,
    conversionCount: 15,
    minConversionThreshold: 10,
    maxDailyEdits: 1,
    hasViolation: false,
    excludedBoostSpend: 0,
    segments: [
      { id: '1', label: '阶段1', gmv: 800, targetRoi: 2.0 }, // 400
      { id: '2', label: '阶段2', gmv: 600, targetRoi: 3.0 }, // 200
    ],
  });
  // expectedSpend = 600, totalGmv = 1400, weightedTarget = 2.3333, actual = 1.4 < 1.8667
  assert.equal(res.expectedSpend, 600);
  assert.equal(res.isEligible, true);
  assert.equal(res.finalCompensation, 400);
});

test('sensitivity matrix returns expected grid dimensions and CSV escapes quotes', () => {
  const m: MerchantInputs = {
    sellingPrice: 100,
    merchantCoupon: 0,
    platformCoupon: 0,
    shippingIncome: 0,
    cogs: 40,
    shippingCost: 5,
    shippingInsurance: 1,
    otherFixedCost: 0,
    platformFeeRate: 5,
    affiliateCommissionRate: 0,
    preShipRefundRate: 5,
    postShipRefundRate: 15,
    unrecoverableCogsRate: 0,
    targetNetMarginRate: 10,
    gmvBasis: 'paid_net_merchant_coupon',
  };
  const c: CreatorInputs = {
    sellingPrice: 100,
    commissionRate: 20,
    creatorTechFeeRate: 10,
    mcnSplitRate: 0,
    totalRefundRate: 15,
    targetNetMarginRate: 5,
  };
  const matrix = buildSensitivityMatrix('merchant', m, c, baseCampaign, 3.0);
  assert.equal(matrix.roiColumns.length, 7);
  assert.equal(matrix.refundRowsPct.length, 7);
  assert.equal(matrix.cells[0].length, 7);

  const mockScenario: SavedScenario = {
    id: 's1',
    name: '测试, "A"',
    note: '备注',
    createdAt: '2026-12-04 12:00',
    role: 'merchant',
    categoryLabel: '服饰内衣',
    merchantInputs: m,
    creatorInputs: c,
    campaignInputs: baseCampaign,
    snapshot: {
      breakEvenPaidRoi: 2.75,
      breakEvenNetRoi: 2.2,
      actualPaidRoi: 3.2,
      totalSpend: 1000,
      paidGmv: 3200,
      realCashNetProfit: 164,
      totalRefundRatePct: 20,
    },
  };
  const csv = exportScenariosToCsv([mockScenario]);
  assert.ok(csv.includes('"测试, ""A"""'));
});
