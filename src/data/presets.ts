import type {
  AssuranceInputs,
  CampaignInputs,
  CreatorInputs,
  MerchantInputs,
} from '../types/calculator';

export interface CategoryPreset {
  id: string;
  name: string;
  feeRangeNote: string;
  description: string;
  inputs: MerchantInputs;
  defaultRoi: number;
}

export const CATEGORY_PRESETS: CategoryPreset[] = [
  {
    id: 'apparel',
    name: '服饰内衣',
    feeRangeNote: '常见扣点 2%~5%',
    description: '高毛利但发货后退货率偏高，需重点关注空发快递与运费险损耗。',
    defaultRoi: 3.2,
    inputs: {
      sellingPrice: 129,
      merchantCoupon: 10,
      platformCoupon: 0,
      shippingIncome: 0,
      cogs: 42,
      shippingCost: 4.5,
      shippingInsurance: 2.2,
      otherFixedCost: 1.5,
      platformFeeRate: 5,
      affiliateCommissionRate: 0,
      preShipRefundRate: 10,
      postShipRefundRate: 25,
      unrecoverableCogsRate: 0,
      targetNetMarginRate: 10,
      gmvBasis: 'paid_net_merchant_coupon',
    },
  },
  {
    id: 'beauty',
    name: '美妆个护',
    feeRangeNote: '常见扣点 3%~5%',
    description: '标品退货率相对可控，适合通过随心推短视频测爆款素材。',
    defaultRoi: 2.6,
    inputs: {
      sellingPrice: 99,
      merchantCoupon: 0,
      platformCoupon: 10,
      shippingIncome: 0,
      cogs: 28,
      shippingCost: 4,
      shippingInsurance: 0.8,
      otherFixedCost: 2,
      platformFeeRate: 5,
      affiliateCommissionRate: 0,
      preShipRefundRate: 6,
      postShipRefundRate: 8,
      unrecoverableCogsRate: 10,
      targetNetMarginRate: 15,
      gmvBasis: 'paid_net_merchant_coupon',
    },
  },
  {
    id: 'food',
    name: '食品饮料',
    feeRangeNote: '常见扣点 2%~3%',
    description: '低退货率、中低客单，但生鲜/短保品退货常伴随较高货损率。',
    defaultRoi: 3.4,
    inputs: {
      sellingPrice: 59.9,
      merchantCoupon: 0,
      platformCoupon: 5,
      shippingIncome: 0,
      cogs: 26,
      shippingCost: 5,
      shippingInsurance: 0.5,
      otherFixedCost: 1,
      platformFeeRate: 2,
      affiliateCommissionRate: 0,
      preShipRefundRate: 4,
      postShipRefundRate: 3,
      unrecoverableCogsRate: 80,
      targetNetMarginRate: 10,
      gmvBasis: 'paid_net_merchant_coupon',
    },
  },
  {
    id: 'home',
    name: '家居百货',
    feeRangeNote: '常见扣点 2%~4%',
    description: '日用刚需，毛利适中，适合直播间小额随心推撬动自然流。',
    defaultRoi: 2.9,
    inputs: {
      sellingPrice: 79,
      merchantCoupon: 5,
      platformCoupon: 0,
      shippingIncome: 0,
      cogs: 27,
      shippingCost: 4.8,
      shippingInsurance: 0.9,
      otherFixedCost: 1,
      platformFeeRate: 3,
      affiliateCommissionRate: 0,
      preShipRefundRate: 5,
      postShipRefundRate: 10,
      unrecoverableCogsRate: 5,
      targetNetMarginRate: 12,
      gmvBasis: 'paid_net_merchant_coupon',
    },
  },
  {
    id: 'electronics',
    name: '3C 数码',
    feeRangeNote: '常见扣点 2%~3%',
    description: '高客单低毛利标品，保本 ROI 线较高，出价容错空间小。',
    defaultRoi: 7.5,
    inputs: {
      sellingPrice: 299,
      merchantCoupon: 0,
      platformCoupon: 20,
      shippingIncome: 0,
      cogs: 215,
      shippingCost: 8,
      shippingInsurance: 1.5,
      otherFixedCost: 2,
      platformFeeRate: 2.8,
      affiliateCommissionRate: 0,
      preShipRefundRate: 5,
      postShipRefundRate: 7,
      unrecoverableCogsRate: 5,
      targetNetMarginRate: 5,
      gmvBasis: 'paid_net_merchant_coupon',
    },
  },
];

export const DEFAULT_CREATOR_INPUTS: CreatorInputs = {
  sellingPrice: 99,
  commissionRate: 25,
  creatorTechFeeRate: 10,
  mcnSplitRate: 0,
  totalRefundRate: 15,
  targetNetMarginRate: 5,
};

export const DEFAULT_CAMPAIGN_INPUTS: CampaignInputs = {
  totalSpend: 1000,
  couponGrantAmount: 0,
  actualPaidRoi: 3.2,
  rechargeChannel: 'direct',
  iosMarkupRate: 42.86, // 苹果 IAP 30% 抽成时，到账 1 元需支付 1/0.7 ≈ 1.4286 元
  scene: 'live_room',
  attributionWindow: '7d',
};

export const DEFAULT_ASSURANCE_INPUTS: AssuranceInputs = {
  actualSpend: 1200,
  conversionCount: 16,
  minConversionThreshold: 10,
  maxDailyEdits: 1,
  hasViolation: false,
  excludedBoostSpend: 0,
  segments: [
    {
      id: 'seg-1',
      label: '阶段 1（初始出价）',
      gmv: 2100,
      targetRoi: 2.5,
    },
  ],
};

export const OFFICIAL_CATEGORY_FEES = [
  {
    category: '服饰内衣',
    range: '2% ~ 5%',
    note: '男装、女装、内衣、童装等子类目有所差异；部分新商家/产业带扶持期可享优惠费率。',
  },
  {
    category: '食品生鲜 / 食品饮料',
    range: '2% ~ 3%',
    note: '按生鲜、短保与普通预包装食品细分，部分基础食品类目费率偏低。',
  },
  {
    category: '美妆个护',
    range: '3% ~ 5%',
    note: '彩妆、护肤主流类目多维持在标准档位，具体以叶子类目为准。',
  },
  {
    category: '家居生活 / 家纺百货',
    range: '2% ~ 4%',
    note: '涵盖日用百货、收纳、家纺、厨具等，不同子类目略有浮动。',
  },
  {
    category: '3C 数码 / 家电',
    range: '2% ~ 3%',
    note: '高客单价标准品（如部分影音/配件类目常见约 2.8%）。',
  },
];

export const OFFICIAL_METRIC_GLOSSARY = [
  {
    term: '支付 ROI（Paid ROI）',
    formula: '支付 GMV ÷ 广告实际消耗金额',
    scope: '传统核心报表口径',
    note: '分子为广告引导完成在线支付的总金额，未扣除后续退款退货订单；在随心推及标准推广中支持作为优化目标手动出价。',
  },
  {
    term: '下单 ROI（Order ROI）',
    formula: '下单 GMV（含未付款） ÷ 广告实际消耗金额',
    scope: '辅助参考口径',
    note: '包含拍下但未付款的订单金额，通常高于支付 ROI，不作为最终财务回款核算依据。',
  },
  {
    term: '净成交 ROI（Net Paid ROI）',
    formula: '(支付总额 − 退款金额) ÷ 广告实际消耗金额',
    scope: '全域推广 / 升级核心口径',
    note: '扣除了统计周期内的退款/退单金额，更贴近商家真实到账营收，避免高秒退率造成的虚假投产繁荣。',
  },
  {
    term: '技术服务费结算基数',
    formula: '消费者实付（含运费） + 平台券/红包 + 主播券/红包',
    scope: '抖店《技术服务费管理规范》',
    note: '商家自己出资让利的「商家优惠券」不计入技术服务费结算基数；在线支付订单由货款自动扣除。',
  },
  {
    term: '直接成交 vs 间接成交',
    formula: '总支付 GMV = 直接归因 GMV + 间接归因 GMV',
    scope: '归因周期：24 小时 / 7 天',
    note: '用户看/点随心推广告后即时下单为直接成交；在归因窗口内（如 7 天）通过搜索、店铺、自然流再次进店购买计为间接成交。',
  },
  {
    term: '随心推最低起投金额',
    formula: '单笔订单常规起投 ≥ 100 元',
    scope: '小店随心推下单规则',
    note: '赠款/千川消返红包通常不可提现、不可转让、不可开票，且有自投/短视频/直播间场景限制。',
  },
];
