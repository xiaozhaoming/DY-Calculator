export type CalculatorRole = 'merchant' | 'creator';

export type GmvBasis = 'paid_net_merchant_coupon' | 'listed_price';

export type WorkspaceTab =
  | 'calculator'
  | 'assurance'
  | 'matrix'
  | 'scenarios'
  | 'docs';

export type RechargeChannel = 'direct' | 'ios_iap';

export interface MerchantInputs {
  /** 商品标价（元） */
  sellingPrice: number;
  /** 商家优惠券 / 店铺满减（元，不计入平台技术服务费结算基数） */
  merchantCoupon: number;
  /** 平台券 / 主播券（元，按官方规范计入平台技术服务费结算基数，商家可获平台补贴） */
  platformCoupon: number;
  /** 买家支付运费（元，包邮为 0，计入技术服务费结算基数） */
  shippingIncome: number;
  /** 商品采购/拿货成本（元） */
  cogs: number;
  /** 发出快递 + 包装成本（元/单） */
  shippingCost: number;
  /** 运费险（元/单） */
  shippingInsurance: number;
  /** 其他单件固定杂费（元/单，如赠品/耗材） */
  otherFixedCost: number;
  /** 平台技术服务费率（%，如 5 表示 5%） */
  platformFeeRate: number;
  /** 精选联盟达人佣金率（%，自营纯自卖为 0） */
  affiliateCommissionRate: number;
  /** 发货前秒退率（%，未产生快递与运费险） */
  preShipRefundRate: number;
  /** 发货后退货率（%，已产生快递与运费险） */
  postShipRefundRate: number;
  /** 退货件不可二次销售货损率（%，常规标品/服饰为 0，生鲜/定制可达 50~100） */
  unrecoverableCogsRate: number;
  /** 期望净利率（%，用于计算目标支付 ROI） */
  targetNetMarginRate: number;
  /** 平台 GMV 统计口径 */
  gmvBasis: GmvBasis;
}

export interface CreatorInputs {
  /** 商品客单价（元） */
  sellingPrice: number;
  /** 精选联盟佣金率（%） */
  commissionRate: number;
  /** 推广者技术服务费率（%，传统 10%，现按月度综合经营评级 A~D 分档） */
  creatorTechFeeRate: number;
  /** 机构 / MCN 分成比例（%，个人达人为 0） */
  mcnSplitRate: number;
  /** 总退货退款率（%） */
  totalRefundRate: number;
  /** 期望净利率（相对支付 GMV 的百分比，用于目标 ROI） */
  targetNetMarginRate: number;
}

export interface CampaignInputs {
  /** 随心推订单总消耗（元，最低起投常规为 100 元） */
  totalSpend: number;
  /** 随心推优惠券 / 千川赠款 / 消返红包抵扣金额（元） */
  couponGrantAmount: number;
  /** 实际或预估的后台支付 ROI */
  actualPaidRoi: number;
  /** 支付/充值渠道（直充 vs iOS 端应用内抖币充值） */
  rechargeChannel: RechargeChannel;
  /** iOS 渠道额外成本率（%，按苹果 IAP 最高 30% 抽成反推溢价，可自定义） */
  iosMarkupRate: number;
  /** 推广场景 */
  scene: 'short_video' | 'live_room';
  /** 归因周期参考 */
  attributionWindow: '24h' | '7d';
}

export interface MerchantCalculationResult {
  valid: boolean;
  errorMessage?: string;
  /** 消费者实际支付现金（元/单） */
  buyerCashPaid: number;
  /** 官方技术服务费结算基数（消费者实付含运费 + 平台券/主播券，不含商家券） */
  settlementBase: number;
  /** 平台口径单笔支付 GMV */
  unitGmv: number;
  /** 总退货退款率（0~1） */
  totalRefundRate: number;
  /** 有效签收率（0~1） */
  effectiveRate: number;
  /** 实际发货率（0~1） */
  shippedRate: number;
  /** 单件基础毛利（不计退货，元） */
  baseUnitGrossProfit: number;
  /** 单件基础毛利率（不计退货，0~1） */
  baseGrossMarginRate: number;
  /** 单笔支付订单期望毛利（扣除广告费前，计入退货与空发快递，元） */
  expectedProfitPerPaidOrder: number;
  /** 单笔支付订单有效毛利率（相对 unitGmv，0~1） */
  effectiveMarginRate: number;
  /** 是否存在正向毛利空间 */
  isMarginPositive: boolean;
  /** 基础保本 ROI（不计退货） */
  basicBreakEvenRoi: number | null;
  /** 官方简易公式保本 ROI：1 / [毛利率 × (1-退货率) × (1-扣点)] */
  simpleFormulaBreakEvenRoi: number | null;
  /** 精准保本支付 ROI（推荐，区分秒退与退货快递损耗） */
  exactBreakEvenPaidRoi: number | null;
  /** 精准保本净成交 ROI（扣除退款后口径） */
  exactBreakEvenNetRoi: number | null;
  /** 达到目标净利率所需的目标支付 ROI */
  targetPaidRoi: number | null;
  /** 官方实操冷启动参考出价区间（保本 ROI × 0.8 ~ 1.0） */
  coldStartMinRoi: number | null;
  coldStartMaxRoi: number | null;
  /** 拆解明细（每笔支付订单期望值，元） */
  unitBreakdown: {
    effectiveRevenue: number;
    cogsCost: number;
    damagedReturnCost: number;
    platformFee: number;
    affiliateCommission: number;
    shippingCost: number;
    shippingInsurance: number;
    otherFixedCost: number;
  };
  /** 投放预算模拟结果 */
  campaign: CampaignSimulationResult;
}

export interface CreatorCalculationResult {
  valid: boolean;
  errorMessage?: string;
  totalRefundRate: number;
  effectiveRate: number;
  /** 签收单实际到手佣金率（相对有效结算 GMV） */
  settledNetCommissionRate: number;
  /** 综合实际到手佣金率（相对支付 GMV，已含退货率） */
  effectiveNetCommissionRate: number;
  /** 每笔支付订单期望净佣金（元） */
  expectedCommissionPerPaidOrder: number;
  isMarginPositive: boolean;
  /** 达人保本支付 ROI */
  breakEvenPaidRoi: number | null;
  /** 达人保本净成交 ROI */
  breakEvenNetRoi: number | null;
  /** 目标净利率对应支付 ROI */
  targetPaidRoi: number | null;
  coldStartMinRoi: number | null;
  coldStartMaxRoi: number | null;
  /** 拆解明细（每笔支付订单期望值，元） */
  unitBreakdown: {
    grossCommission: number;
    refundedCommissionLoss: number;
    techServiceFee: number;
    mcnSplitFee: number;
    netCommission: number;
  };
  campaign: CampaignSimulationResult;
}

export interface CampaignSimulationResult {
  /** 是否低于随心推常规 100 元最低起投门槛 */
  belowMinSpendThreshold: boolean;
  /** 平台报表总消耗（现金 + 赠款抵扣） */
  totalSpend: number;
  /** 实际抵扣赠款/优惠券（不超过总消耗） */
  appliedGrant: number;
  /** 消耗中现金部分 */
  cashSpendFaceValue: number;
  /** 真实资金流出（若选 iOS IAP 充值则包含渠道溢价） */
  actualCashOutlay: number;
  /** 预估/实际支付 GMV */
  paidGmv: number;
  /** 预估/实际净成交 GMV（扣除退货退款） */
  netGmv: number;
  /** 平台报表支付 ROI */
  reportPaidRoi: number;
  /** 净成交 ROI */
  netPaidRoi: number;
  /** 真实资金支付 ROI（支付 GMV ÷ 真实资金流出） */
  cashPaidRoi: number | null;
  /** 预估支付订单数 */
  paidOrders: number;
  /** 预估有效签收订单数 */
  effectiveOrders: number;
  /** 预估退款退货订单数 */
  refundedOrders: number;
  /** 广告费前总毛利 / 总净佣金（元） */
  grossProfitBeforeAds: number;
  /** 账面净利润（按平台总消耗，元） */
  bookNetProfit: number;
  /** 真实资金净利润（扣除赠款补贴、计入充值渠道成本，元） */
  realCashNetProfit: number;
  /** 账面净利率（相对净成交 GMV） */
  bookNetMarginOnNetGmv: number | null;
  /** 真实资金净利率（相对净成交 GMV） */
  realNetMarginOnNetGmv: number | null;
  /** 单笔有效成交获客成本 CPA（按总消耗） */
  effectiveCpa: number | null;
  /** 盈亏状态 */
  status: 'profit' | 'breakeven' | 'loss';
}

export interface AssuranceBidSegment {
  id: string;
  label: string;
  /** 该出价阶段对应的成交 GMV（元） */
  gmv: number;
  /** 该阶段设定的目标支付 ROI */
  targetRoi: number;
}

export interface AssuranceInputs {
  /** 统计周期内总实际消耗（元） */
  actualSpend: number;
  /** 统计周期内成交转化数（订单数） */
  conversionCount: number;
  /** 最低转化门槛（标准推广常规 10 单 / 部分随心推场景 2 单） */
  minConversionThreshold: number;
  /** 周期内单日最高修改次数（ROI 目标 + 定向总和） */
  maxDailyEdits: number;
  /** 是否存在违规/刷单/作弊行为 */
  hasViolation: boolean;
  /** 是否使用了剔除保障的特殊一键起量时段消耗 */
  excludedBoostSpend: number;
  /** 出价分段（支持单段或多段调整：Σ GMV_i / 目标ROI_i） */
  segments: AssuranceBidSegment[];
}

export interface AssuranceCriterionCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface AssuranceResult {
  valid: boolean;
  errorMessage?: string;
  /** 纳入保障核算的实际消耗 */
  eligibleSpend: number;
  /** 合计成交 GMV */
  totalGmv: number;
  /** 实际支付 ROI */
  actualPaidRoi: number;
  /** 加权等效目标 ROI（totalGmv / expectedSpend） */
  weightedTargetRoi: number;
  /** 80% 赔付触发红线（weightedTargetRoi × 0.8） */
  triggerRoiThreshold: number;
  /** 总预期消耗金额：Σ (GMV_i / 目标ROI_i) */
  expectedSpend: number;
  /** 理论差额：eligibleSpend - expectedSpend */
  rawCompensation: number;
  /** 实际可获赠款赔付金额（需全部条件满足且 >= 0.01 元） */
  finalCompensation: number;
  /** 是否满足全部赔付条件 */
  isEligible: boolean;
  /** 逐项条件核验 */
  checks: AssuranceCriterionCheck[];
}

export interface SavedScenario {
  id: string;
  name: string;
  note: string;
  createdAt: string;
  role: CalculatorRole;
  categoryLabel: string;
  merchantInputs: MerchantInputs;
  creatorInputs: CreatorInputs;
  campaignInputs: CampaignInputs;
  snapshot: {
    breakEvenPaidRoi: number | null;
    breakEvenNetRoi: number | null;
    actualPaidRoi: number;
    totalSpend: number;
    paidGmv: number;
    realCashNetProfit: number;
    totalRefundRatePct: number;
  };
}
