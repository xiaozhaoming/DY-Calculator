import { useEffect, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import { CalculatorView } from './components/CalculatorView';
import { SaveScenarioModal } from './components/SaveScenarioModal';
import { ScenariosView } from './components/ScenariosView';
import { SensitivityView } from './components/SensitivityView';
import type {
  CreatorRoiInputs,
  SavedRecord,
  WorkspaceTab,
} from './types/calculator';
import { calculateCreatorRoi, DEFAULT_INPUTS } from './utils/roiCalculator';
import { loadSavedRecords, saveRecordsToStorage } from './utils/storage';

const TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'calculator', label: 'ROI 测算' },
  { id: 'matrix', label: '速查表' },
  { id: 'history', label: '历史记录' },
];

export function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('calculator');
  const [inputs, setInputs] = useState<CreatorRoiInputs>(DEFAULT_INPUTS);
  const [records, setRecords] = useState<SavedRecord[]>(() => loadSavedRecords());
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    saveRecordsToStorage(records);
  }, [records]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const result = useMemo(() => calculateCreatorRoi(inputs), [inputs]);

  const handleSave = (name: string, note: string) => {
    const now = new Date();
    const createdAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')} ${String(
      now.getHours()
    ).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const entry: SavedRecord = {
      id: `rec-${Date.now()}`,
      name,
      note,
      createdAt,
      inputs: { ...inputs },
      snapshot: {
        breakEvenPaidRoi: result.breakEvenPaidRoi,
        breakEvenNetRoi: result.breakEvenNetRoi,
        effectiveCommissionRatePct: result.effectiveCommissionRate * 100,
        paidGmv: result.paidGmv,
        netCommission: result.netCommission,
        netProfit: result.netProfit,
      },
    };
    setRecords((prev) => [entry, ...prev]);
    setNotice(`已保存「${name}」到本地。`);
  };

  const handleLoad = (record: SavedRecord) => {
    setInputs({ ...record.inputs });
    setActiveTab('calculator');
    setNotice(`已载入「${record.name}」。`);
  };

  const handleDelete = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const defaultRecordName = `佣金${inputs.commissionRate}% · 退货${inputs.refundRate}%`;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#111827] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-neutral-200">
        <div className="max-w-5xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-8">
          <span className="text-[13px] sm:text-[15px] font-bold tracking-tight text-neutral-900 whitespace-nowrap shrink-0">
            随心推达人 ROI
          </span>

          <nav
            className="flex items-center gap-3 sm:gap-7 text-sm"
            aria-label="主导航"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative py-4 text-xs sm:text-[13px] transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'font-semibold text-neutral-900'
                      : 'font-medium text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  {tab.label}
                  {tab.id === 'history' && records.length > 0 && (
                    <span className="ml-0.5 sm:ml-1 font-mono tabular-nums text-[11px] text-neutral-400">
                      {records.length}
                    </span>
                  )}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-rose-600"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setSaveModalOpen(true)}
            aria-label="保存记录"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 p-2 sm:px-3.5 sm:py-1.5 text-xs font-medium text-white hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">保存记录</span>
          </button>
        </div>
      </header>

      {/* Main Centered Container */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {notice && (
          <div
            role="status"
            className="mb-5 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800"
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
            inputs={inputs}
            onChange={setInputs}
            result={result}
            onReset={() => {
              setInputs({ ...DEFAULT_INPUTS });
              setNotice('已恢复示例参数（佣金 30% · 退货 20% · 服务费 10%）。');
            }}
          />
        )}

        {activeTab === 'matrix' && (
          <SensitivityView
            inputs={inputs}
            breakEvenPaidRoi={result.breakEvenPaidRoi}
            onApplyPair={(patch) => {
              setInputs((prev) => ({ ...prev, ...patch }));
              setActiveTab('calculator');
              setNotice('已带入选中参数。');
            }}
          />
        )}

        {activeTab === 'history' && (
          <ScenariosView
            records={records}
            onLoad={handleLoad}
            onDelete={handleDelete}
            onOpenSaveModal={() => setSaveModalOpen(true)}
          />
        )}
      </main>

      <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 pb-8 pt-2 text-xs text-neutral-400">
        纯本地离线计算 · 不消耗 Token · 数据仅存当前浏览器
      </footer>

      <SaveScenarioModal
        open={saveModalOpen}
        defaultName={defaultRecordName}
        onClose={() => setSaveModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}

export default App;
