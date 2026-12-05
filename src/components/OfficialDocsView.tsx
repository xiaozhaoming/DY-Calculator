import { OFFICIAL_CATEGORY_FEES, OFFICIAL_METRIC_GLOSSARY } from '../data/presets';

export function OfficialDocsView() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-neutral-100">
          <h2 className="text-lg font-semibold text-neutral-900">
            官方核心指标与计算口径对照
          </h2>
          <p className="text-xs text-neutral-500">
            参考来源：巨量千川帮助中心 · 抖音电商学习中心 · 抖店《技术服务费管理规范》
          </p>
        </div>

        <div className="overflow-x-auto mt-4">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
                <th className="py-2.5 pr-4 w-44">指标 / 概念</th>
                <th className="py-2.5 pr-4 w-64">官方计算公式 / 规则</th>
                <th className="py-2.5 pr-4 w-40">适用口径</th>
                <th className="py-2.5">说明与注意事项</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-[13px]">
              {OFFICIAL_METRIC_GLOSSARY.map((row) => (
                <tr key={row.term} className="align-top hover:bg-neutral-50/70 transition-colors">
                  <td className="py-3.5 pr-4 font-medium text-neutral-900">{row.term}</td>
                  <td className="py-3.5 pr-4 font-mono text-xs text-neutral-800">{row.formula}</td>
                  <td className="py-3.5 pr-4 text-xs text-neutral-500">{row.scope}</td>
                  <td className="py-3.5 text-neutral-600 leading-relaxed">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="rounded-xl border border-neutral-200 bg-white p-6 flex flex-col">
          <h2 className="text-base font-semibold text-neutral-900 pb-3 border-b border-neutral-100">
            常见一级类目平台技术服务费参考
          </h2>
          <p className="mt-3 text-xs text-neutral-500 leading-relaxed">
            抖音电商按叶子类目动态调整费率（通常为 1% ~ 5%）。请以「抖店后台 - 规则中心 - 《技术服务费管理规范》」或发布商品时系统实时显示的费率为准。
          </p>
          <div className="overflow-x-auto mt-4 flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
                  <th className="py-2 pr-3">一级类目</th>
                  <th className="py-2 pr-3 text-right whitespace-nowrap">常见费率</th>
                  <th className="py-2 pl-3">备注</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-[13px]">
                {OFFICIAL_CATEGORY_FEES.map((item) => (
                  <tr key={item.category} className="align-top">
                    <td className="py-3 pr-3 font-medium text-neutral-900 whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-3 pr-3 text-right font-mono tabular-nums text-neutral-900 whitespace-nowrap">
                      {item.range}
                    </td>
                    <td className="py-3 pl-3 text-xs text-neutral-600 leading-relaxed">
                      {item.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-5">
          <h2 className="text-base font-semibold text-neutral-900 pb-3 border-b border-neutral-100">
            关键易错规则提醒
          </h2>

          <div className="space-y-4 text-[13px] text-neutral-700 leading-relaxed">
            <div>
              <h3 className="font-semibold text-neutral-900">1. 商家券 vs 平台券的扣点差异</h3>
              <p className="mt-1 text-neutral-600">
                平台技术服务费的结算基数为「消费者实付金额（含运费）+ 平台券/红包 + 主播券/红包」。商家自己出资的店铺满减/商家券<strong>不计入</strong>结算基数，但平台出资的补贴券<strong>计入</strong>基数。
              </p>
            </div>

            <div className="pt-3 border-t border-neutral-100">
              <h3 className="font-semibold text-neutral-900">2. 发货前秒退 vs 发货后退货</h3>
              <p className="mt-1 text-neutral-600">
                仅用简易公式按总退货率估算容易低估或高估快递损耗。本计算器将退货拆分为<strong>发货前秒退</strong>（不产生发出快递与运费险）和<strong>发货后退货</strong>（已产生不可退回的发出快递费、运费险及可选货损）。
              </p>
            </div>

            <div className="pt-3 border-t border-neutral-100">
              <h3 className="font-semibold text-neutral-900">3. 精选联盟达人技术服务费分级</h3>
              <p className="mt-1 text-neutral-600">
                达人通过精选联盟带货获得的佣金，平台传统标准收取 10% 推广者技术服务费；现已推行按月度综合经营评级（A 级至 D 级）分档扣费，优质达人可享优惠费率，可在「达人纯佣」模式中按实际评级手动调节。
              </p>
            </div>

            <div className="pt-3 border-t border-neutral-100">
              <h3 className="font-semibold text-neutral-900">4. 支付 ROI 成本保障（自动赔付）规则</h3>
              <p className="mt-1 text-neutral-600">
                实际支付 ROI 需严格低于目标 ROI 的 <strong>80%</strong>，满足周期内最低转化订单数（常规标准推广 ≥ 10 单，部分随心推场景 ≥ 2 单，以当期订单页面说明为准），且<strong>同一自然日内修改 ROI 目标或定向总次数 ≤ 2 次</strong>、无违规作弊。赔付以不可提现的千川赠款发放，低于 0.01 元不予发放。
              </p>
            </div>

            <div className="pt-3 border-t border-neutral-100">
              <h3 className="font-semibold text-neutral-900">5. 赠款/随心推券与 iOS 苹果端充值</h3>
              <p className="mt-1 text-neutral-600">
                平台发放的随心推券/消返红包不可提现、不可开票，有场景使用限制。另外，若在苹果 iOS 客户端内直接通过 App Store 渠道充值抖币，存在最高 30% 的渠道抽成（到账 1 元实际支出约 1.43 元），建议优先使用抖店后台、PC 端或微信/支付宝直充。
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
