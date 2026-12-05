import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { CATEGORY_PRESETS } from '../data/presets';
import type {
  CalculatorRole,
  CampaignInputs,
  CreatorCalculationResult,
  CreatorInputs,
  MerchantCalculationResult,
  MerchantInputs,
} from '../types/calculator';
import {
  formatCurrency,
  formatPct,
  formatRoi,
  SUIXINTUI_MIN_SPEND,
} from '../utils/roiCalculator';
import { NumberField } from './NumberField';

interface CalculatorViewProps {
  role: CalculatorRole;
  onRoleChange: (role: CalculatorRole) => void;
  activePresetId: string;
  onSelectPreset: (presetId: string) => void;
  merchantInputs: MerchantInputs;
  onMerchantChange: (next: MerchantInputs) => void;
  creatorInputs: CreatorInputs;
  onCreatorChange: (next: CreatorInputs) => void;
  campaignInputs: CampaignInputs;
  onCampaignChange: (next: CampaignInputs) => void;
  merchantResult: MerchantCalculationResult;
  creatorResult: CreatorCalculationResult;
  onReset: () => void;
  onOpenDocs: () => void;
}

export function CalculatorView({
  role,
  onRoleChange,
  activePresetId,
  onSelectPreset,
  merchantInputs,
  onMerchantChange,
  creatorInputs,
  onCreatorChange,
  campaignInputs,
  onCampaignChange,
  merchantResult,
  creatorResult,
  onReset,
  onOpenDocs,
}: CalculatorViewProps) {
  const [showFormulaTrace, setShowFormulaTrace] = useState(true);
  const [showAdvancedMerchant, setShowAdvancedMerchant] = useState(false);

  const isMerchant = role === 'merchant';
  const isValid = isMerchant ? merchantResult.valid : creatorResult.valid;
  const errorMessage = isMerchant
    ? merchantResult.errorMessage
    : creatorResult.errorMessage;
  const campaign = isMerchant ? merchantResult.campaign : creatorResult.campaign;

  const breakEvenPaidRoi = isMerchant
    ? merchantResult.exactBreakEvenPaidRoi
    : creatorResult.breakEvenPaidRoi;
  const breakEvenNetRoi = isMerchant
    ? merchantResult.exactBreakEvenNetRoi
    : creatorResult.breakEvenNetRoi;
  const targetPaidRoi = isMerchant
    ? merchantResult.targetPaidRoi
    : creatorResult.targetPaidRoi;
  const coldStartMin = isMerchant
    ? merchantResult.coldStartMinRoi
    : creatorResult.coldStartMinRoi;
  const coldStartMax = isMerchant
    ? merchantResult.coldStartMaxRoi
    : creatorResult.coldStartMaxRoi;

  const statusText =
    campaign.status === 'profit'
      ? '预计盈利'
      : campaign.status === 'loss'
        ? '预计亏损'
        : '盈亏平衡';
  const statusColor =
    campaign.status === 'profit'
      ? 'text-emerald-700'
      : campaign.status === 'loss'
        ? 'text-rose-700'
        : 'text-neutral-700';

  const updateMerchant = <K extends keyof MerchantInputs>(
    key: K,
    val: MerchantInputs[K]
  ) => {
    onMerchantChange({ ...merchantInputs, [key]: val });
  };

  const updateCreator = <K extends keyof CreatorInputs>(
    key: K,
    val: CreatorInputs[K]
  ) => {
    onCreatorChange({ ...creatorInputs, [key]: val });
  };

  const updateCampaign = <K extends keyof CampaignInputs>(
    key: K,
    val: CampaignInputs[K]
  ) => {
    onCampaignChange({ ...campaignInputs, [key]: val });
  };

  // Single-order cost proportion bars (for merchant)
  const merchantCostRows = isMerchant
    ? [
        {
          label: '有效回款基数',
          amount: merchantResult.unitBreakdown.effectiveRevenue,
          isRevenue: true,
          barColor: 'bg-neutral-900',
        },
        {
          label: '签收货品采购成本',
          amount: -merchantResult.unitBreakdown.cogsCost,
          barColor: 'bg-neutral-400',
        },
        ...(merchantResult.unitBreakdown.damagedReturnCost > 0.001
          ? [
              {
                label: '退货不可二次销售货损',
                amount: -merchantResult.unitBreakdown.damagedReturnCost,
                barColor: 'bg-amber-500',
              },
            ]
          : []),
        {
          label: '平台技术服务费（扣点）',
          amount: -merchantResult.unitBreakdown.platformFee,
          barColor: 'bg-neutral-500',
        },
        ...(merchantResult.unitBreakdown.affiliateCommission > 0.001
          ? [
              {
                label: '精选联盟达人佣金',
                amount: -merchantResult.unitBreakdown.affiliateCommission,
                barColor: 'bg-neutral-600',
              },
            ]
          : []),
        {
          label: '发出快递与包装（含退货空发）',
          amount: -merchantResult.unitBreakdown.shippingCost,
          barColor: 'bg-sky-600',
        },
        {
          label: '运费险（按实际发货单计）',
          amount: -merchantResult.unitBreakdown.shippingInsurance,
          barColor: 'bg-sky-400',
        },
        ...(merchantResult.unitBreakdown.otherFixedCost > 0.001
          ? [
              {
                label: '其他单件固定杂费',
                amount: -merchantResult.unitBreakdown.otherFixedCost,
                barColor: 'bg-neutral-300',
              },
            ]
          : []),
      ]
    : [];

  const totalRefundPctMerchant =
    merchantInputs.preShipRefundRate + merchantInputs.postShipRefundRate;

  return (
    <div className="space-y-6">
      {/* Mode & Preset Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          className="inline-flex items-center gap-1 rounded-lg bg-neutral-200/70 p-1 self-start"
          role="tablist"
          aria-label="投放主体模式"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isMerchant}
            onClick={() => onRoleChange('merchant')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isMerchant
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            商家自营 · 自播/自卖
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isMerchant}
            onClick={() => onRoleChange('creator')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              !isMerchant
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            达人纯佣 · 精选联盟
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isMerchant && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-neutral-500 mr-1 whitespace-nowrap">
                类目预设：
              </span>
              {CATEGORY_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                    activePresetId === preset.id
                      ? 'border-rose-600 bg-rose-50 text-rose-700'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重置默认
          </button>
        </div>
      </div>

      {/* Main 4-Column KPI Strip */}
      <section
        aria-label="核心测算指标"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 rounded-xl border border-neutral-200 bg-white divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 overflow-hidden"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-neutral-500">
            {isMerchant ? '精准保本支付 ROI' : '达人保本支付 ROI'}
          </div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-semibold tracking-tight text-neutral-900">
            {isValid ? formatRoi(breakEvenPaidRoi) : '—'}
          </div>
          <div className="mt-1.5 text-xs text-neutral-500">
            {isValid && targetPaidRoi !== null
              ? `目标净利 ROI ${targetPaidRoi.toFixed(2)}`
              : isValid
                ? '目标净利率过高，当前毛利无法覆盖'
                : '请检查左侧输入参数'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-neutral-500">保本净成交 ROI</div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-semibold tracking-tight text-neutral-900">
            {isValid ? formatRoi(breakEvenNetRoi) : '—'}
          </div>
          <div className="mt-1.5 text-xs text-neutral-500">
            扣除{' '}
            <span className="font-mono tabular-nums">
              {isMerchant
                ? `${totalRefundPctMerchant.toFixed(1)}%`
                : `${creatorInputs.totalRefundRate.toFixed(1)}%`}
            </span>{' '}
            退款后的结算口径
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-neutral-500">冷启动参考出价区间</div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-semibold tracking-tight text-neutral-900 leading-9">
            {isValid && coldStartMin !== null && coldStartMax !== null
              ? `${coldStartMin.toFixed(2)} – ${coldStartMax.toFixed(2)}`
              : '—'}
          </div>
          <div className="mt-1.5 text-xs text-neutral-500">
            保本支付 ROI × 0.8 ~ 1.0 倍
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-neutral-500">预估真实资金净利润</span>
            {isValid && (
              <span className={`font-semibold ${statusColor}`}>{statusText}</span>
            )}
          </div>
          <div
            className={`mt-2 font-mono tabular-nums text-3xl font-semibold tracking-tight ${
              isValid ? statusColor : 'text-neutral-400'
            }`}
          >
            {isValid ? formatCurrency(campaign.realCashNetProfit, true) : '—'}
          </div>
          <div className="mt-1.5 text-xs text-neutral-500">
            净成交利润率{' '}
            <span className="font-mono tabular-nums">
              {isValid ? formatPct(campaign.realNetMarginOnNetGmv) : '—'}
            </span>{' '}
            · 账面{' '}
            <span className="font-mono tabular-nums">
              {isValid ? formatCurrency(campaign.bookNetProfit, true) : '—'}
            </span>
          </div>
        </div>
      </section>

      {!isValid && errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          参数校验未通过：{errorMessage}
        </div>
      )}

      {/* Main Two-Column Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Form Panel */}
        <section className="lg:col-span-5 rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-100">
          {isMerchant ? (
            <>
              <div className="p-5 space-y-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-sm font-semibold text-neutral-900">1. 商品定价与优惠券</h2>
                  <span className="text-xs text-neutral-500">按官方扣点基数区分</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <NumberField
                    label="商品标价"
                    value={merchantInputs.sellingPrice}
                    onChange={(v) => updateMerchant('sellingPrice', v)}
                    prefix="¥"
                    step={1}
                  />
                  <NumberField
                    label="商家优惠券 / 满减"
                    value={merchantInputs.merchantCoupon}
                    onChange={(v) => updateMerchant('merchantCoupon', v)}
                    prefix="¥"
                    step={1}
                    hint="商家自担，不计入平台扣点基数"
                  />
                  <NumberField
                    label="平台券 / 主播券"
                    value={merchantInputs.platformCoupon}
                    onChange={(v) => updateMerchant('platformCoupon', v)}
                    prefix="¥"
                    step={1}
                    hint="计入扣点基数，商家可获平台补贴"
                  />
                  <NumberField
                    label="买家支付运费"
                    value={merchantInputs.shippingIncome}
                    onChange={(v) => updateMerchant('shippingIncome', v)}
                    prefix="¥"
                    step={1}
                    hint="包邮填 0，非包邮计入扣点基数"
                  />
                </div>
                <div className="text-xs text-neutral-500 flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
                  <span>
                    消费者实付{' '}
                    <strong className="font-mono tabular-nums text-neutral-800">
                      {formatCurrency(merchantResult.buyerCashPaid)}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    技术服务费结算基数{' '}
                    <strong className="font-mono tabular-nums text-neutral-800">
                      {formatCurrency(merchantResult.settlementBase)}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <h2 className="text-sm font-semibold text-neutral-900">2. 商品与履约成本</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <NumberField
                    label="采购 / 拿货成本"
                    value={merchantInputs.cogs}
                    onChange={(v) => updateMerchant('cogs', v)}
                    prefix="¥"
                    step={1}
                  />
                  <NumberField
                    label="发出快递 + 包装"
                    value={merchantInputs.shippingCost}
                    onChange={(v) => updateMerchant('shippingCost', v)}
                    prefix="¥"
                    step={0.5}
                  />
                  <NumberField
                    label="运费险（每单）"
                    value={merchantInputs.shippingInsurance}
                    onChange={(v) => updateMerchant('shippingInsurance', v)}
                    prefix="¥"
                    step={0.1}
                  />
                  <NumberField
                    label="其他单件杂费"
                    value={merchantInputs.otherFixedCost}
                    onChange={(v) => updateMerchant('otherFixedCost', v)}
                    prefix="¥"
                    step={0.5}
                    hint="如赠品、吊牌、耗材"
                  />
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-sm font-semibold text-neutral-900">3. 平台扣点与退货率</h2>
                  <button
                    type="button"
                    onClick={onOpenDocs}
                    className="text-xs text-rose-700 hover:underline whitespace-nowrap"
                  >
                    查看类目费率表
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <NumberField
                    label="平台技术服务费率"
                    value={merchantInputs.platformFeeRate}
                    onChange={(v) => updateMerchant('platformFeeRate', v)}
                    suffix="%"
                    step={0.1}
                    max={99}
                    hint="常规类目 1%~5%"
                  />
                  <NumberField
                    label="达人佣金率（可选）"
                    value={merchantInputs.affiliateCommissionRate}
                    onChange={(v) => updateMerchant('affiliateCommissionRate', v)}
                    suffix="%"
                    step={1}
                    max={99}
                    hint="纯自播/自卖填 0%"
                  />
                  <NumberField
                    label="发货前秒退率"
                    value={merchantInputs.preShipRefundRate}
                    onChange={(v) => updateMerchant('preShipRefundRate', v)}
                    suffix="%"
                    step={1}
                    max={99}
                    hint="未发货，不扣快递与运费险"
                  />
                  <NumberField
                    label="发货后退货率"
                    value={merchantInputs.postShipRefundRate}
                    onChange={(v) => updateMerchant('postShipRefundRate', v)}
                    suffix="%"
                    step={1}
                    max={99}
                    hint="已发货，空发快递与运费险不退"
                  />
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    aria-expanded={showAdvancedMerchant}
                    onClick={() => setShowAdvancedMerchant((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-neutral-900 transition-colors"
                  >
                    {showAdvancedMerchant ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                    高级口径设置（货损率 / 目标净利率 / GMV 统计口径）
                  </button>

                  {showAdvancedMerchant && (
                    <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-neutral-100">
                      <NumberField
                        label="退货不可二次销售货损率"
                        value={merchantInputs.unrecoverableCogsRate}
                        onChange={(v) => updateMerchant('unrecoverableCogsRate', v)}
                        suffix="%"
                        step={5}
                        max={100}
                        hint="服饰标品通常 0%，生鲜食品 50~100%"
                        compact
                      />
                      <NumberField
                        label="期望净利率（目标 ROI）"
                        value={merchantInputs.targetNetMarginRate}
                        onChange={(v) => updateMerchant('targetNetMarginRate', v)}
                        suffix="%"
                        step={1}
                        max={90}
                        hint="相对支付 GMV 的目标净利占比"
                        compact
                      />
                      <div className="sm:col-span-2 space-y-1">
                        <label
                          htmlFor="gmv-basis-select"
                          className="block text-[13px] font-medium text-neutral-700"
                        >
                          后台支付 GMV 统计口径
                        </label>
                        <select
                          id="gmv-basis-select"
                          value={merchantInputs.gmvBasis}
                          onChange={(e) =>
                            updateMerchant(
                              'gmvBasis',
                              e.target.value as MerchantInputs['gmvBasis']
                            )
                          }
                          className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-900 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/15"
                        >
                          <option value="paid_net_merchant_coupon">
                            成交实付口径（扣除商家券，含平台券与运费）— 推荐
                          </option>
                          <option value="listed_price">
                            商品标价口径（未扣除商家券，含预售/优惠券面额）
                          </option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="p-5 space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="text-sm font-semibold text-neutral-900">1. 精选联盟佣金参数</h2>
                <span className="text-xs text-neutral-500">达人自投随心推</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <NumberField
                  label="商品客单价"
                  value={creatorInputs.sellingPrice}
                  onChange={(v) => updateCreator('sellingPrice', v)}
                  prefix="¥"
                  step={1}
                />
                <NumberField
                  label="精选联盟佣金率"
                  value={creatorInputs.commissionRate}
                  onChange={(v) => updateCreator('commissionRate', v)}
                  suffix="%"
                  step={1}
                  max={99}
                />
                <NumberField
                  label="推广者技术服务费率"
                  value={creatorInputs.creatorTechFeeRate}
                  onChange={(v) => updateCreator('creatorTechFeeRate', v)}
                  suffix="%"
                  step={1}
                  max={99}
                  hint="传统 10%，现按 A~D 经营评级分档扣费"
                />
                <NumberField
                  label="机构 / MCN 分成"
                  value={creatorInputs.mcnSplitRate}
                  onChange={(v) => updateCreator('mcnSplitRate', v)}
                  suffix="%"
                  step={1}
                  max={99}
                  hint="个人达人无机构填 0%"
                />
                <NumberField
                  label="总退货退款率"
                  value={creatorInputs.totalRefundRate}
                  onChange={(v) => updateCreator('totalRefundRate', v)}
                  suffix="%"
                  step={1}
                  max={99}
                />
                <NumberField
                  label="期望净利率（目标 ROI）"
                  value={creatorInputs.targetNetMarginRate}
                  onChange={(v) => updateCreator('targetNetMarginRate', v)}
                  suffix="%"
                  step={1}
                  max={80}
                  hint="相对支付 GMV 的目标留存利润"
                />
              </div>
              <div className="pt-1 text-xs text-neutral-500">
                综合实际到手佣金率：
                <strong className="ml-1 font-mono tabular-nums text-neutral-900">
                  {formatPct(creatorResult.effectiveNetCommissionRate, 2)}
                </strong>
                （签收单到手{' '}
                <span className="font-mono tabular-nums">
                  {formatPct(creatorResult.settledNetCommissionRate, 2)}
                </span>
                ）
              </div>
            </div>
          )}

          {/* Campaign Spend Inputs */}
          <div className="p-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-neutral-900">
                {isMerchant ? '4. 随心推投放预算与渠道' : '2. 随心推投放预算与渠道'}
              </h2>
              <span className="text-xs text-neutral-500">
                {campaignInputs.scene === 'live_room' ? '直播带货' : '短视频带货'} ·{' '}
                {campaignInputs.attributionWindow === '7d' ? '7天归因' : '24h归因'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <NumberField
                label="随心推总消耗（预算）"
                value={campaignInputs.totalSpend}
                onChange={(v) => updateCampaign('totalSpend', v)}
                prefix="¥"
                step={100}
                warning={
                  campaign.belowMinSpendThreshold
                    ? `提示：小店随心推常规最低起投金额为 ${SUIXINTUI_MIN_SPEND} 元。`
                    : undefined
                }
              />
              <NumberField
                label="预估 / 实际支付 ROI"
                value={campaignInputs.actualPaidRoi}
                onChange={(v) => updateCampaign('actualPaidRoi', v)}
                step={0.1}
                hint={
                  breakEvenPaidRoi !== null
                    ? `当前保本线 ${breakEvenPaidRoi.toFixed(2)}`
                    : undefined
                }
              />
              <NumberField
                label="随心推券 / 赠款抵扣"
                value={campaignInputs.couponGrantAmount}
                onChange={(v) => updateCampaign('couponGrantAmount', v)}
                prefix="¥"
                step={50}
                hint="千川红包/消返券，不可提现/开票"
              />
              <div className="space-y-1.5">
                <label
                  htmlFor="recharge-channel"
                  className="block text-[13px] font-medium text-neutral-700"
                >
                  支付 / 充值渠道
                </label>
                <select
                  id="recharge-channel"
                  value={campaignInputs.rechargeChannel}
                  onChange={(e) =>
                    updateCampaign(
                      'rechargeChannel',
                      e.target.value as CampaignInputs['rechargeChannel']
                    )
                  }
                  className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/15"
                >
                  <option value="direct">微信 / 支付宝 / PC直充（无溢价）</option>
                  <option value="ios_iap">iOS 端内抖币充值（含苹果抽成）</option>
                </select>
              </div>
            </div>

            {campaignInputs.rechargeChannel === 'ios_iap' && (
              <NumberField
                label="iOS 渠道额外成本溢价率"
                value={campaignInputs.iosMarkupRate}
                onChange={(v) => updateCampaign('iosMarkupRate', v)}
                suffix="%"
                step={1}
                hint="苹果 IAP 30% 抽成时，到账 1 元约需支付 1.4286 元（溢价 42.86%）"
                compact
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1 rounded-lg bg-neutral-100 p-1">
                <button
                  type="button"
                  onClick={() => updateCampaign('scene', 'live_room')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    campaignInputs.scene === 'live_room'
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  直播带货
                </button>
                <button
                  type="button"
                  onClick={() => updateCampaign('scene', 'short_video')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    campaignInputs.scene === 'short_video'
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  短视频带货
                </button>
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-neutral-100 p-1">
                <button
                  type="button"
                  onClick={() => updateCampaign('attributionWindow', '24h')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    campaignInputs.attributionWindow === '24h'
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  24h 即时归因
                </button>
                <button
                  type="button"
                  onClick={() => updateCampaign('attributionWindow', '7d')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    campaignInputs.attributionWindow === '7d'
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  7天长效归因
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Results, Breakdown & Live Formula Trace */}
        <div className="lg:col-span-7 space-y-6">
          {/* Campaign Ledger Table */}
          <section className="rounded-xl border border-neutral-200 bg-white p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-neutral-100">
              <h2 className="text-base font-semibold text-neutral-900">
                本次投放收益明细（平台报表 vs 真实资金）
              </h2>
              <span className="text-xs text-neutral-500">
                预估支付 {campaign.paidOrders.toFixed(1)} 单 · 有效签收{' '}
                {campaign.effectiveOrders.toFixed(1)} 单 · 退款{' '}
                {campaign.refundedOrders.toFixed(1)} 单
              </span>
            </div>

            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
                    <th className="py-2 pr-4">核算项目</th>
                    <th className="py-2 px-3 text-right whitespace-nowrap">平台报表口径</th>
                    <th className="py-2 pl-3 text-right whitespace-nowrap">真实资金口径</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-[13px]">
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-700">广告投放消耗</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-neutral-900">
                      {formatCurrency(campaign.totalSpend)}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-neutral-900">
                      {formatCurrency(campaign.actualCashOutlay)}
                      {campaign.appliedGrant > 0 && (
                        <span className="block text-[11px] text-neutral-500">
                          已扣赠款 {formatCurrency(campaign.appliedGrant)}
                        </span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-700">引导支付 GMV（含后续退款）</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-neutral-900">
                      {formatCurrency(campaign.paidGmv)}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-neutral-900">
                      {formatCurrency(campaign.paidGmv)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-700">净成交 GMV（扣除退货退款）</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-neutral-900">
                      {formatCurrency(campaign.netGmv)}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-neutral-900">
                      {formatCurrency(campaign.netGmv)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-700">支付 ROI / 净成交 ROI</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-neutral-900">
                      {campaign.reportPaidRoi.toFixed(2)} / {campaign.netPaidRoi.toFixed(2)}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-neutral-900">
                      {campaign.cashPaidRoi !== null ? campaign.cashPaidRoi.toFixed(2) : '∞'} /{' '}
                      {campaign.actualCashOutlay > 0
                        ? (campaign.netGmv / campaign.actualCashOutlay).toFixed(2)
                        : '∞'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-700">
                      {isMerchant ? '广告费前总期望毛利' : '广告费前总净佣金'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-neutral-900">
                      {formatCurrency(campaign.grossProfitBeforeAds)}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-neutral-900">
                      {formatCurrency(campaign.grossProfitBeforeAds)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-700">单笔有效成交获客成本（CPA）</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-neutral-700">
                      {campaign.effectiveCpa !== null
                        ? formatCurrency(campaign.effectiveCpa)
                        : '—'}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-neutral-700">
                      {campaign.effectiveOrders > 0
                        ? formatCurrency(campaign.actualCashOutlay / campaign.effectiveOrders)
                        : '—'}
                    </td>
                  </tr>
                  <tr className="bg-neutral-50/70 font-semibold">
                    <td className="py-3 pr-4 text-neutral-900">最终净利润</td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums ${
                        campaign.bookNetProfit > 0.01
                          ? 'text-emerald-700'
                          : campaign.bookNetProfit < -0.01
                            ? 'text-rose-700'
                            : 'text-neutral-800'
                      }`}
                    >
                      {formatCurrency(campaign.bookNetProfit, true)}
                    </td>
                    <td
                      className={`py-3 pl-3 text-right font-mono tabular-nums ${statusColor}`}
                    >
                      {formatCurrency(campaign.realCashNetProfit, true)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Single Order Cost Structure Bar Breakdown */}
          <section className="rounded-xl border border-neutral-200 bg-white p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-neutral-100">
              <h2 className="text-base font-semibold text-neutral-900">
                {isMerchant
                  ? '单笔支付订单期望收支结构（扣除广告费前）'
                  : '单笔支付订单佣金扣减结构'}
              </h2>
              <span className="text-xs font-mono tabular-nums text-neutral-500">
                {isMerchant
                  ? `期望毛利 ${formatCurrency(merchantResult.expectedProfitPerPaidOrder)} (${formatPct(merchantResult.effectiveMarginRate)})`
                  : `期望净佣金 ${formatCurrency(creatorResult.expectedCommissionPerPaidOrder)} (${formatPct(creatorResult.effectiveNetCommissionRate, 2)})`}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {isMerchant ? (
                <>
                  {merchantCostRows.map((row) => {
                    const base = Math.max(merchantResult.unitGmv, 0.01);
                    const pct = Math.min(100, (Math.abs(row.amount) / base) * 100);
                    return (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-neutral-700">{row.label}</span>
                          <span className="font-mono tabular-nums text-neutral-900">
                            {row.isRevenue
                              ? formatCurrency(row.amount)
                              : formatCurrency(row.amount, true)}{' '}
                            <span className="text-neutral-400">({pct.toFixed(1)}%)</span>
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-neutral-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${row.barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  <div className="pt-3 mt-3 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
                    <span>
                      基础保本（不计退货）：
                      <strong className="font-mono tabular-nums text-neutral-900 ml-1">
                        {formatRoi(merchantResult.basicBreakEvenRoi)}
                      </strong>
                    </span>
                    <span>
                      官方简易公式参考：
                      <strong className="font-mono tabular-nums text-neutral-900 ml-1">
                        {formatRoi(merchantResult.simpleFormulaBreakEvenRoi)}
                      </strong>
                    </span>
                    <span>
                      精准保本（推荐）：
                      <strong className="font-mono tabular-nums text-rose-700 ml-1">
                        {formatRoi(merchantResult.exactBreakEvenPaidRoi)}
                      </strong>
                    </span>
                  </div>
                </>
              ) : (
                [
                  {
                    label: '商品毛佣金（未退货）',
                    amount: creatorResult.unitBreakdown.grossCommission,
                    positive: true,
                    color: 'bg-neutral-900',
                  },
                  {
                    label: '退货退款导致佣金流失',
                    amount: -creatorResult.unitBreakdown.refundedCommissionLoss,
                    color: 'bg-rose-400',
                  },
                  {
                    label: '精选联盟推广者技术服务费',
                    amount: -creatorResult.unitBreakdown.techServiceFee,
                    color: 'bg-neutral-500',
                  },
                  ...(creatorResult.unitBreakdown.mcnSplitFee > 0.001
                    ? [
                        {
                          label: '机构 / MCN 分成',
                          amount: -creatorResult.unitBreakdown.mcnSplitFee,
                          color: 'bg-sky-500',
                        },
                      ]
                    : []),
                  {
                    label: '最终期望净到手佣金',
                    amount: creatorResult.unitBreakdown.netCommission,
                    positive: true,
                    color: 'bg-emerald-600',
                  },
                ].map((row) => {
                  const base = Math.max(creatorResult.unitBreakdown.grossCommission, 0.01);
                  const pct = Math.min(100, (Math.abs(row.amount) / base) * 100);
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-neutral-700">{row.label}</span>
                        <span className="font-mono tabular-nums text-neutral-900">
                          {row.positive
                            ? formatCurrency(row.amount)
                            : formatCurrency(row.amount, true)}{' '}
                          <span className="text-neutral-400">({pct.toFixed(1)}%)</span>
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-neutral-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${row.color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Transparent Formula Audit Trace */}
          <section className="rounded-xl border border-neutral-200 bg-white p-6">
            <button
              type="button"
              aria-expanded={showFormulaTrace}
              onClick={() => setShowFormulaTrace((prev) => !prev)}
              className="flex w-full items-center justify-between text-left"
            >
              <span className="text-sm font-semibold text-neutral-900">
                实时公式推导过程（可核对每一步数值）
              </span>
              {showFormulaTrace ? (
                <ChevronUp className="h-4 w-4 text-neutral-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-neutral-500" />
              )}
            </button>

            {showFormulaTrace && isValid && (
              <div className="mt-4 pt-4 border-t border-neutral-100 space-y-2.5 font-mono text-xs text-neutral-700 tabular-nums leading-relaxed overflow-x-auto">
                {isMerchant ? (
                  <>
                    <div>
                      <span className="text-neutral-500 font-sans">结算基数 B = </span>
                      ({merchantInputs.sellingPrice} − {merchantInputs.merchantCoupon}) +{' '}
                      {merchantInputs.shippingIncome} ={' '}
                      <strong className="text-neutral-900">
                        {merchantResult.settlementBase.toFixed(2)} 元
                      </strong>
                    </div>
                    <div>
                      <span className="text-neutral-500 font-sans">有效签收率 s / 发货率 d = </span>
                      1 − ({merchantInputs.preShipRefundRate}% + {merchantInputs.postShipRefundRate}%) ={' '}
                      {(merchantResult.effectiveRate * 100).toFixed(1)}% / 1 −{' '}
                      {merchantInputs.preShipRefundRate}% ={' '}
                      {(merchantResult.shippedRate * 100).toFixed(1)}%
                    </div>
                    <div>
                      <span className="text-neutral-500 font-sans">单笔期望毛利 M = </span>
                      {merchantResult.unitBreakdown.effectiveRevenue.toFixed(2)} −{' '}
                      {merchantResult.unitBreakdown.cogsCost.toFixed(2)} −{' '}
                      {merchantResult.unitBreakdown.platformFee.toFixed(2)}
                      {merchantResult.unitBreakdown.affiliateCommission > 0
                        ? ` − ${merchantResult.unitBreakdown.affiliateCommission.toFixed(2)}`
                        : ''}{' '}
                      − {merchantResult.unitBreakdown.shippingCost.toFixed(2)} −{' '}
                      {merchantResult.unitBreakdown.shippingInsurance.toFixed(2)}
                      {merchantResult.unitBreakdown.otherFixedCost > 0
                        ? ` − ${merchantResult.unitBreakdown.otherFixedCost.toFixed(2)}`
                        : ''}
                      {merchantResult.unitBreakdown.damagedReturnCost > 0
                        ? ` − ${merchantResult.unitBreakdown.damagedReturnCost.toFixed(2)}`
                        : ''}{' '}
                      ={' '}
                      <strong className="text-neutral-900">
                        {merchantResult.expectedProfitPerPaidOrder.toFixed(2)} 元
                      </strong>
                    </div>
                    <div>
                      <span className="text-neutral-500 font-sans">精准保本支付 ROI = </span>
                      {merchantResult.unitGmv.toFixed(2)} ÷{' '}
                      {merchantResult.expectedProfitPerPaidOrder.toFixed(2)} ={' '}
                      <strong className="text-rose-700">
                        {formatRoi(merchantResult.exactBreakEvenPaidRoi)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-neutral-500 font-sans">保本净成交 ROI = </span>
                      {formatRoi(merchantResult.exactBreakEvenPaidRoi)} ×{' '}
                      {merchantResult.effectiveRate.toFixed(3)} ={' '}
                      <strong className="text-neutral-900">
                        {formatRoi(merchantResult.exactBreakEvenNetRoi)}
                      </strong>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <span className="text-neutral-500 font-sans">综合到手佣金率 = </span>
                      {creatorInputs.commissionRate}% × (1 − {creatorInputs.totalRefundRate}%) × (1 −{' '}
                      {creatorInputs.creatorTechFeeRate}%) × (1 − {creatorInputs.mcnSplitRate}%) ={' '}
                      <strong className="text-neutral-900">
                        {(creatorResult.effectiveNetCommissionRate * 100).toFixed(2)}%
                      </strong>
                    </div>
                    <div>
                      <span className="text-neutral-500 font-sans">达人保本支付 ROI = </span>
                      1 ÷ {creatorResult.effectiveNetCommissionRate.toFixed(4)} ={' '}
                      <strong className="text-rose-700">
                        {formatRoi(creatorResult.breakEvenPaidRoi)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-neutral-500 font-sans">达人保本净成交 ROI = </span>
                      1 ÷ {creatorResult.settledNetCommissionRate.toFixed(4)} ={' '}
                      <strong className="text-neutral-900">
                        {formatRoi(creatorResult.breakEvenNetRoi)}
                      </strong>
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
