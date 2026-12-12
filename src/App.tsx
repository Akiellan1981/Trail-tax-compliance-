/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  HeartPulse,
  Landmark,
  LayoutDashboard,
  Menu,
  ReceiptText,
  Users,
  WalletCards,
  X,
} from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { EsiMonthlyView } from './components/EsiMonthlyView';
import { GstPortalView } from './components/GstPortalView';
import { IncomeTaxView } from './components/IncomeTaxView';
import { PerformanceReportsView } from './components/PerformanceReportsView';
import { PfEcrView } from './components/PfEcrView';
import { StatusBadge } from './components/StatusBadge';
import { SwitchCompanyModal } from './components/SwitchCompanyModal';
import { TdsReturnsView } from './components/TdsReturnsView';
import { createInitialSandboxState, SANDBOX_COMPANIES } from './data/sandboxData';
import {
  GstInvoice,
  ItrAssesseeDraft,
  ModuleId,
  PfEmployeeRow,
  SandboxState,
  TdsEntry,
} from './types';
import { evaluateOverall } from './utils/taxEngine';

const STORAGE_KEY = 'ledgerforge_sandbox_v1';

function loadInitialState(): SandboxState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SandboxState;
      if (parsed && parsed.activeCompanyId && Array.isArray(parsed.invoices)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors and fall back to seeded sandbox
  }
  return createInitialSandboxState();
}

const NAV_ITEMS: Array<{
  id: ModuleId;
  label: string;
  tag?: string;
  Icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard & Cases', Icon: LayoutDashboard },
  { id: 'gst', label: 'GST Portal', Icon: ReceiptText },
  { id: 'itr', label: 'Income Tax & ITR', Icon: Landmark },
  { id: 'tds', label: 'TDS Returns', tag: '26Q', Icon: WalletCards },
  { id: 'pf', label: 'PF & ECR', tag: 'EPFO', Icon: Users },
  { id: 'esi', label: 'ESI Monthly', tag: 'ESIC', Icon: HeartPulse },
  { id: 'reports', label: 'Performance Reports', Icon: BarChart3 },
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [sandbox, setSandbox] = useState<SandboxState>(loadInitialState);
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sandbox));
    } catch {
      // Ignore storage quota errors
    }
  }, [sandbox]);

  const activeCompany = useMemo(
    () =>
      SANDBOX_COMPANIES.find((c) => c.id === sandbox.activeCompanyId) ??
      SANDBOX_COMPANIES[0],
    [sandbox.activeCompanyId],
  );

  const evaluation = useMemo(
    () => evaluateOverall(activeCompany, sandbox),
    [activeCompany, sandbox],
  );

  const handleNavigate = (module: ModuleId) => {
    setActiveModule(module);
    setMobileNavOpen(false);
  };

  const handleSwitchCompany = (companyId: string) => {
    setSandbox((prev) => ({
      ...prev,
      activeCompanyId: companyId,
      gstr3bFiledArn: null,
    }));
  };

  const handleUpdateInvoice = (id: string, patch: Partial<GstInvoice>) => {
    setSandbox((prev) => ({
      ...prev,
      gstr3bFiledArn: null,
      invoices: prev.invoices.map((inv) =>
        inv.id === id ? { ...inv, ...patch } : inv,
      ),
    }));
  };

  const handleAddInvoice = (invoice: GstInvoice) => {
    setSandbox((prev) => ({
      ...prev,
      gstr3bFiledArn: null,
      invoices: [invoice, ...prev.invoices],
    }));
  };

  const handleToggleReversePurchase = (id: string) => {
    setSandbox((prev) => ({
      ...prev,
      gstr3bFiledArn: null,
      purchases: prev.purchases.map((p) =>
        p.id === id ? { ...p, reversedByTrainee: !p.reversedByTrainee } : p,
      ),
    }));
  };

  const handleUpdateItrDraft = (patch: Partial<ItrAssesseeDraft>) => {
    setSandbox((prev) => ({
      ...prev,
      itrDraft: { ...prev.itrDraft, ...patch },
    }));
  };

  const handleUpdateTdsEntry = (id: string, patch: Partial<TdsEntry>) => {
    setSandbox((prev) => ({
      ...prev,
      tds26qValidated: false,
      tdsEntries: prev.tdsEntries.map((t) =>
        t.id === id ? { ...t, ...patch } : t,
      ),
    }));
  };

  const handleUpdatePfRow = (id: string, patch: Partial<PfEmployeeRow>) => {
    setSandbox((prev) => ({
      ...prev,
      pfEcrValidated: false,
      pfRows: prev.pfRows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const handleToggleEsiInclude = (id: string) => {
    setSandbox((prev) => ({
      ...prev,
      esiValidated: false,
      esiRows: prev.esiRows.map((r) =>
        r.id === id ? { ...r, includedInReturn: !r.includedInReturn } : r,
      ),
    }));
  };

  const handleResetSandbox = () => {
    const fresh = createInitialSandboxState();
    setSandbox(fresh);
  };

  const SidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col">
        <div className="h-14 px-4 border-b border-outline-variant flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xs bg-primary text-on-primary flex items-center justify-center font-headline text-[15px] font-semibold">
              LF
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-[15px] font-semibold text-on-surface leading-none">
                LedgerForge
              </span>
              <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                Compliance Lab
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1 rounded-xs text-on-surface-variant hover:bg-surface-container"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Simulation modules" className="p-3 flex flex-col gap-1">
          {NAV_ITEMS.map(({ id, label, tag, Icon }) => {
            const isActive = activeModule === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavigate(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xs font-label text-[13px] font-semibold transition-colors duration-100 whitespace-nowrap ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </span>
                {tag && (
                  <span
                    className={`font-mono text-xs ${
                      isActive ? 'text-on-primary/90' : 'text-on-surface-variant'
                    }`}
                  >
                    {tag}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-outline-variant flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-surface-container-highest text-on-surface flex items-center justify-center font-label text-xs font-semibold shrink-0">
          AD
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-label text-xs font-semibold text-on-surface truncate">
            Ananya Deshmukh
          </span>
          <span className="font-mono text-xs text-on-surface-variant truncate">
            Trainee · LF-1042
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {/* Desktop Persistent Left Rail */}
      <aside className="hidden lg:flex w-60 shrink-0 min-h-screen bg-surface-container-low border-r border-outline-variant flex-col">
        {SidebarContent}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-on-surface/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-full bg-surface-container-low border-r border-outline-variant flex flex-col">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Top Bar */}
        <header className="h-14 bg-surface-container-lowest border-b border-outline-variant px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-xs border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>

            <span className="hidden sm:inline font-label text-xs font-semibold text-on-surface-variant whitespace-nowrap">
              Sandbox Entity:
            </span>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xs bg-surface-container-low border border-outline-variant min-w-0">
              <span className="font-label text-xs font-semibold text-on-surface truncate max-w-[200px] sm:max-w-none">
                {activeCompany.name}
              </span>
              <span className="hidden md:inline font-mono text-xs font-medium text-primary whitespace-nowrap">
                {activeCompany.gstin}
              </span>
            </div>
            <span className="hidden md:inline font-mono text-xs text-on-surface-variant whitespace-nowrap">
              FY 2025-26
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <StatusBadge variant="success" showIcon={false}>
              {evaluation.accuracyPercent}% Accuracy
            </StatusBadge>
            <button
              type="button"
              onClick={() => setCompanyModalOpen(true)}
              className="inline-flex items-center justify-center px-3 py-1.5 rounded-xs bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-xs font-semibold hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap shrink-0"
            >
              Switch Company
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 lg:p-6">
          {activeModule === 'dashboard' && (
            <DashboardView
              activeCompany={activeCompany}
              evaluation={evaluation}
              onNavigate={handleNavigate}
              onSwitchCompany={handleSwitchCompany}
            />
          )}
          {activeModule === 'gst' && (
            <GstPortalView
              company={activeCompany}
              invoices={sandbox.invoices}
              purchases={sandbox.purchases}
              gstr3bFiledArn={sandbox.gstr3bFiledArn}
              onUpdateInvoice={handleUpdateInvoice}
              onAddInvoice={handleAddInvoice}
              onToggleReversePurchase={handleToggleReversePurchase}
              onFileGstr3b={(arn) =>
                setSandbox((prev) => ({ ...prev, gstr3bFiledArn: arn }))
              }
            />
          )}
          {activeModule === 'itr' && (
            <IncomeTaxView
              draft={sandbox.itrDraft}
              onUpdateDraft={handleUpdateItrDraft}
            />
          )}
          {activeModule === 'tds' && (
            <TdsReturnsView
              company={activeCompany}
              entries={sandbox.tdsEntries}
              validated={sandbox.tds26qValidated}
              onUpdateEntry={handleUpdateTdsEntry}
              onValidate26q={() =>
                setSandbox((prev) => ({ ...prev, tds26qValidated: true }))
              }
            />
          )}
          {activeModule === 'pf' && (
            <PfEcrView
              company={activeCompany}
              rows={sandbox.pfRows}
              validated={sandbox.pfEcrValidated}
              onUpdateRow={handleUpdatePfRow}
              onValidateEcr={() =>
                setSandbox((prev) => ({ ...prev, pfEcrValidated: true }))
              }
            />
          )}
          {activeModule === 'esi' && (
            <EsiMonthlyView
              company={activeCompany}
              rows={sandbox.esiRows}
              validated={sandbox.esiValidated}
              onToggleInclude={handleToggleEsiInclude}
              onValidateEsi={() =>
                setSandbox((prev) => ({ ...prev, esiValidated: true }))
              }
            />
          )}
          {activeModule === 'reports' && (
            <PerformanceReportsView
              company={activeCompany}
              evaluation={evaluation}
              onNavigate={handleNavigate}
              onResetSandbox={handleResetSandbox}
            />
          )}
        </main>
      </div>

      <SwitchCompanyModal
        isOpen={companyModalOpen}
        activeCompanyId={sandbox.activeCompanyId}
        onSelect={handleSwitchCompany}
        onClose={() => setCompanyModalOpen(false)}
      />
    </div>
  );
}
