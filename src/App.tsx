import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Calculator,
  Grid3X3,
  Menu,
  Save,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AssuranceView } from './components/AssuranceView';
import { CalculatorView } from './components/CalculatorView';
import { OfficialDocsView } from './components/OfficialDocsView';
import { SaveScenarioModal } from './components/SaveScenarioModal';
import { ScenariosView } from './components/ScenariosView';
import { SensitivityView } from './components/SensitivityView';
import {
  CATEGORY_PRESETS,
  DEFAULT_ASSURANCE_INPUTS,
  DEFAULT_CAMPAIGN_INPUTS,
  DEFAULT_CREATOR_INPUTS,
} from './data/presets';
import type {
  AssuranceInputs,
  CalculatorRole,
  CampaignInputs,
  CreatorInputs,
  MerchantInputs,
  SavedScenario,
  WorkspaceTab,
} from './types/calculator';
import {
  calculateCostAssurance,
  calculateCreatorRoi,
  calculateMerchantRoi,
} from './utils/roiCalculator';
import { loadSavedScenarios, saveScenariosToStorage } from './utils/storage';

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  subtitle: string;
  icon: typeof Calculator;
}> = [
  {
    id: 'calculator',
    label: 'ROI 测算台',
    subtitle: '保本线 · 利润拆解 · 公式推导',
    icon: Calculator,
  },
  {
    id: 'assurance',
    label: '成本保障赔付',
    subtitle: '80% 红线 · 分段出价核算',
    icon: ShieldCheck,
  },
  {
    id: 'matrix',
    label: '盈亏敏感度',
    subtitle: 'ROI × 退货率矩阵与曲线',
    icon: Grid3X3,
  },
  {
    id: 'scenarios',
    label: '方案对比存档',
    subtitle: '本地离线 · CSV / JSON 导出',
    icon: Archive,
  },
  {
    id: 'docs',
    label: '官方规则口径',
    subtitle: '巨量千川 · 抖店费率参考',
    icon: BookOpen,
  },
];

export function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('calculator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [role, setRole] = useState<CalculatorRole>('merchant');
  const [activePresetId, setActivePresetId] = useState<string>(CATEGORY_PRESETS[0].id);
  const [merchantInputs, setMerchantInputs] = useState<MerchantInputs>(
    CATEGORY_PRESETS[0].inputs
  );
  const [creatorInputs, setCreatorInputs] = useState<CreatorInputs>(
    DEFAULT_CREATOR_INPUTS
  );
  const [campaignInputs, setCampaignInputs] = useState<CampaignInputs>(
    DEFAULT_CAMPAIGN_INPUTS
  );
  const [assuranceInputs, setAssuranceInputs] = useState<AssuranceInputs>(
    DEFAULT_ASSURANCE_INPUTS
  );
  const [scenarios, setScenarios] = useState<SavedScenario[]>(() =>
    loadSavedScenarios()
  );

  useEffect(() => {
    saveScenariosToStorage(scenarios);
  }, [scenarios]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const merchantResult = useMemo(
    () => calculateMerchantRoi(merchantInputs, campaignInputs),
    [merchantInputs, campaignInputs]
  );

  const creatorResult = useMemo(
    () => calculateCreatorRoi(creatorInputs, campaignInputs),
    [creatorInputs, campaignInputs]
  );

  const assuranceResult = useMemo(
    () => calculateCostAssurance(assuranceInputs),
    [assuranceInputs]
  );

  const activePresetName =
    CATEGORY_PRESETS.find((p) => p.id === activePresetId)?.name ?? '自定义类目';

  const handleSelectPreset = (presetId: string) => {
    const preset = CATEGORY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setMerchantInputs({ ...preset.inputs });
    setCampaignInputs((prev) => ({ ...prev, actualPaidRoi: preset.defaultRoi }));
  };

  const handleReset = () => {
    if (role === 'merchant') {
      handleSelectPreset(CATEGORY_PRESETS[0].id);
      setCampaignInputs({ ...DEFAULT_CAMPAIGN_INPUTS });
    } else {
      setCreatorInputs({ ...DEFAULT_CREATOR_INPUTS });
      setCampaignInputs({ ...DEFAULT_CAMPAIGN_INPUTS, actualPaidRoi: 6.0 });
    }
    setNotice('已重置为默认示例参数。');
  };

  const handleSaveScenario = (name: string, note: string) => {
    const isMerchant = role === 'merchant';
    const breakEvenPaidRoi = isMerchant
      ? merchantResult.exactBreakEvenPaidRoi
      : creatorResult.breakEvenPaidRoi;
    const breakEvenNetRoi = isMerchant
      ? merchantResult.exactBreakEvenNetRoi
      : creatorResult.breakEvenNetRoi;
    const campaign = isMerchant ? merchantResult.campaign : creatorResult.campaign;
    const totalRefundRatePct = isMerchant
      ? merchantInputs.preShipRefundRate + merchantInputs.postShipRefundRate
      : creatorInputs.totalRefundRate;

    const now = new Date();
    const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(
      2,
      '0'
    )}:${String(now.getMinutes()).padStart(2, '0')}`;

    const entry: SavedScenario = {
      id: `sc-${Date.now()}`,
      name,
      note,
      createdAt: timestamp,
      role,
      categoryLabel: isMerchant ? activePresetName : '达人纯佣',
      merchantInputs: { ...merchantInputs },
      creatorInputs: { ...creatorInputs },
      campaignInputs: { ...campaignInputs },
      snapshot: {
        breakEvenPaidRoi,
        breakEvenNetRoi,
        actualPaidRoi: campaignInputs.actualPaidRoi,
        totalSpend: campaign.totalSpend,
        paidGmv: campaign.paidGmv,
        realCashNetProfit: campaign.realCashNetProfit,
        totalRefundRatePct,
      },
    };

    setScenarios((prev) => [entry, ...prev]);
    setNotice(`已保存方案「${name}」到本地浏览器。`);
  };

  const handleLoadScenario = (scenario: SavedScenario) => {
    setRole(scenario.role);
    setMerchantInputs({ ...scenario.merchantInputs });
    setCreatorInputs({ ...scenario.creatorInputs });
    setCampaignInputs({ ...scenario.campaignInputs });
    setActiveTab('calculator');
    setNotice(`已载入方案「${scenario.name}」。`);
  };

  const handleDeleteScenario = (id: string) => {
    setScenarios((prev) => prev.filter((item) => item.id !== id));
  };

  const handleImportScenarios = (imported: SavedScenario[]) => {
    setScenarios((prev) => {
      const existingIds = new Set(prev.map((i) => i.id));
      const merged = [...prev];
      for (const item of imported) {
        if (!existingIds.has(item.id)) {
          merged.push(item);
        }
      }
      return merged;
    });
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];
  const currentBreakEvenRoi =
    role === 'merchant'
      ? merchantResult.exactBreakEvenPaidRoi
      : creatorResult.breakEvenPaidRoi;

  const defaultScenarioName =
    role === 'merchant'
      ? `${activePresetName} · ¥${merchantInputs.sellingPrice}`
      : `达人带货 · ${creatorInputs.commissionRate}%佣金`;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#111827] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r border-neutral-200 bg-white">
        <div className="h-16 flex items-center px-5 border-b border-neutral-100">
          <span className="text-[15px] font-bold tracking-tight text-neutral-900 whitespace-nowrap">
            随心推 ROI 测算台
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="主导航">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors ${
                  active
                    ? 'bg-rose-50 text-rose-700 font-semibold'
                    : 'text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-rose-600' : 'text-neutral-400'
                    }`}
                  />
                  <span className="text-[13px] whitespace-nowrap truncate">
                    {item.label}
                  </span>
                </span>
                {item.id === 'scenarios' && scenarios.length > 0 && (
                  <span className="font-mono tabular-nums text-[11px] text-neutral-500">
                    {scenarios.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-neutral-100 text-[11px] text-neutral-500 leading-relaxed">
          纯本地离线计算 · 数据仅存浏览器
          <br />
          口径参考：巨量千川与抖音电商官方文档
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-neutral-950/35"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] bg-white border-r border-neutral-200 flex flex-col h-full">
            <div className="h-14 flex items-center justify-between px-4 border-b border-neutral-100">
              <span className="text-sm font-bold text-neutral-900">随心推 ROI 测算台</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="关闭菜单"
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-3 space-y-1" aria-label="移动端导航">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm ${
                      active
                        ? 'bg-rose-50 text-rose-700 font-semibold'
                        : 'text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'scenarios' && scenarios.length > 0 && (
                      <span className="font-mono text-xs text-neutral-500">
                        {scenarios.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        {/* Top Bar (strict single row) */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/95 backdrop-blur-xs border-b border-neutral-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="打开导航菜单"
              className="lg:hidden rounded-lg p-2 -ml-2 text-neutral-600 hover:bg-neutral-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-neutral-900 truncate">
              {currentNav.label}
            </h1>
            <span className="hidden md:inline text-xs text-neutral-400" aria-hidden="true">
              /
            </span>
            <span className="hidden md:inline text-xs text-neutral-500 truncate">
              {currentNav.subtitle}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSaveModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="h-3.5 w-3.5" />
              保存当前方案
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1320px] w-full mx-auto">
          {notice && (
            <div
              role="status"
              className="mb-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-emerald-700 hover:underline ml-4"
              >
                关闭
              </button>
            </div>
          )}

          {activeTab === 'calculator' && (
            <CalculatorView
              role={role}
              onRoleChange={(nextRole) => {
                setRole(nextRole);
                if (nextRole === 'creator' && campaignInputs.actualPaidRoi < 4) {
                  setCampaignInputs((prev) => ({ ...prev, actualPaidRoi: 6.0 }));
                }
              }}
              activePresetId={activePresetId}
              onSelectPreset={handleSelectPreset}
              merchantInputs={merchantInputs}
              onMerchantChange={(next) => {
                setMerchantInputs(next);
                setActivePresetId('custom');
              }}
              creatorInputs={creatorInputs}
              onCreatorChange={setCreatorInputs}
              campaignInputs={campaignInputs}
              onCampaignChange={setCampaignInputs}
              merchantResult={merchantResult}
              creatorResult={creatorResult}
              onReset={handleReset}
              onOpenDocs={() => setActiveTab('docs')}
            />
          )}

          {activeTab === 'assurance' && (
            <AssuranceView
              inputs={assuranceInputs}
              onChange={setAssuranceInputs}
              result={assuranceResult}
            />
          )}

          {activeTab === 'matrix' && (
            <SensitivityView
              role={role}
              merchantInputs={merchantInputs}
              creatorInputs={creatorInputs}
              campaignInputs={campaignInputs}
              breakEvenPaidRoi={currentBreakEvenRoi}
              onApplyRoi={(roi) => {
                setCampaignInputs((prev) => ({ ...prev, actualPaidRoi: roi }));
                setActiveTab('calculator');
                setNotice(`已将预估支付 ROI 设为 ${roi.toFixed(2)}。`);
              }}
            />
          )}

          {activeTab === 'scenarios' && (
            <ScenariosView
              scenarios={scenarios}
              onLoad={handleLoadScenario}
              onDelete={handleDeleteScenario}
              onImport={handleImportScenarios}
              onOpenSaveModal={() => setSaveModalOpen(true)}
            />
          )}

          {activeTab === 'docs' && <OfficialDocsView />}
        </main>
      </div>

      <SaveScenarioModal
        open={saveModalOpen}
        defaultName={defaultScenarioName}
        onClose={() => setSaveModalOpen(false)}
        onSave={handleSaveScenario}
      />
    </div>
  );
}

export default App;
