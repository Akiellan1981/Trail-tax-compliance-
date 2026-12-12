import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  FileCheck2,
  FileText,
  PiggyBank,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import { ItrAssesseeDraft, TaxRegime } from '../types';
import { formatINR } from '../utils/formatters';
import { evaluateItr } from '../utils/taxEngine';
import { StatusBadge } from './StatusBadge';

interface IncomeTaxViewProps {
  draft: ItrAssesseeDraft;
  onUpdateDraft: (patch: Partial<ItrAssesseeDraft>) => void;
}

type ItrTab = 'comparison' | 'deductions' | 'preview';

export const IncomeTaxView: React.FC<IncomeTaxViewProps> = ({
  draft,
  onUpdateDraft,
}) => {
  const [activeTab, setActiveTab] = useState<ItrTab>('comparison');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const evalSummary = useMemo(() => evaluateItr(draft), [draft]);

  const handleImport26as = () => {
    onUpdateDraft({ aisSynced: true });
    setStatusNotice(
      `Imported Form 26AS & AIS: Employer TDS u/s 192 (${formatINR(draft.tdsEmployer192)}) and Bank Interest TDS u/s 194A (${formatINR(draft.tdsBank194A)}) reconciled.`,
    );
  };

  const handleValidateJson = () => {
    const blocking = evalSummary.diagnostics.filter((d) => d.severity !== 'pass');
    if (blocking.length > 0) {
      setStatusNotice(
        `Validation flagged ${blocking.length} item(s) in ITR Error Diagnostics. Resolve before generating ITR-V JSON.`,
      );
      return;
    }
    onUpdateDraft({ jsonValidated: true });
    setStatusNotice(
      `ITR-1 (Sahaj) JSON schema validated for ${draft.assesseeName} (${draft.pan}) under ${draft.selectedRegime === 'new' ? 'New Regime 115BAC' : 'Old Regime'}.`,
    );
  };

  const handleNumChange = (key: keyof ItrAssesseeDraft, val: string) => {
    const num = Math.max(0, Number(val) || 0);
    onUpdateDraft({ [key]: num, jsonValidated: false } as Partial<ItrAssesseeDraft>);
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      {/* Assessee Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs font-medium text-primary">{draft.caseId}</span>
            <span className="font-mono text-xs text-on-surface-variant">PAN: {draft.pan}</span>
            <span className="font-body text-xs text-on-surface-variant">
              {draft.assessmentYear} · ITR-1 (Sahaj)
            </span>
          </div>
          <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface">
            Income Tax Computation &amp; ITR Preparation
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleImport26as}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xs bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-[13px] font-semibold hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Import Form 26AS / AIS</span>
          </button>
          <button
            type="button"
            onClick={handleValidateJson}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xs bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-container transition-colors duration-100 whitespace-nowrap shrink-0"
          >
            <FileCheck2 className="w-4 h-4" aria-hidden="true" />
            <span>Validate ITR-1 JSON</span>
          </button>
        </div>
      </div>

      {statusNotice && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-sm bg-surface-container-low border border-outline-variant flex items-center justify-between gap-4"
        >
          <span className="font-body text-sm text-on-surface">{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="font-label text-xs font-semibold text-primary hover:underline whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Regime Recommendation Banner */}
      <section
        aria-label="Optimal tax regime summary"
        className="bg-secondary-container/50 border border-secondary/30 rounded-sm p-4 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <PiggyBank className="w-6 h-6 text-secondary shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-base font-semibold text-on-surface">
              {evalSummary.beneficialRegime === 'new'
                ? 'New Tax Regime (u/s 115BAC) is Beneficial'
                : 'Old Tax Regime (with Ch. VI-A & 24(b)) is Beneficial'}
            </h2>
            <p className="font-body text-sm text-on-surface-variant">
              Assessee <strong>{draft.assesseeName}</strong> saves{' '}
              <strong className="text-secondary tabular-nums">
                {formatINR(evalSummary.savingsAmount)}
              </strong>{' '}
              under the{' '}
              {evalSummary.beneficialRegime === 'new' ? 'New Regime' : 'Old Regime'} for{' '}
              {draft.assessmentYear}.
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="font-label text-[11px] font-semibold text-on-surface-variant">
            Recommended Tax Payable
          </div>
          <div className="font-headline text-xl font-semibold text-secondary tabular-nums">
            {formatINR(
              evalSummary.beneficialRegime === 'new'
                ? evalSummary.newRegime.totalTax
                : evalSummary.oldRegime.totalTax,
            )}
          </div>
        </div>
      </section>

      {/* Tabs + Split Layout */}
      <div className="flex flex-col gap-4">
        <div
          role="tablist"
          aria-label="Income Tax Preparation Views"
          className="flex flex-wrap items-center gap-6 border-b border-outline-variant"
        >
          {(
            [
              { id: 'comparison', label: 'Regime Comparison', Icon: ArrowLeftRight },
              { id: 'deductions', label: 'Deductions (Ch. VI-A)', Icon: Receipt },
              { id: 'preview', label: 'ITR-1 Schedule Summary', Icon: FileText },
            ] as const
          ).map(({ id, label, Icon }) => {
            const isSelected = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 px-2 py-3 border-b-2 font-label text-[13px] font-semibold transition-colors duration-100 whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'border-primary text-primary'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left 8 Cols */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {activeTab === 'comparison' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-container-lowest border border-outline-variant rounded-sm px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-label text-xs font-semibold text-on-surface-variant">
                      Selected Filing Regime:
                    </span>
                    <div className="inline-flex rounded-xs border border-outline-variant bg-surface-container-low p-0.5">
                      {(['new', 'old'] as TaxRegime[]).map((regime) => (
                        <button
                          key={regime}
                          type="button"
                          onClick={() =>
                            onUpdateDraft({ selectedRegime: regime, jsonValidated: false })
                          }
                          className={`px-3 py-1 rounded-xs font-label text-xs font-semibold transition-colors duration-100 whitespace-nowrap ${
                            draft.selectedRegime === regime
                              ? 'bg-primary text-on-primary'
                              : 'text-on-surface-variant hover:text-on-surface'
                          }`}
                        >
                          {regime === 'new' ? 'New Regime (115BAC)' : 'Old Regime'}
                        </button>
                      ))}
                    </div>
                  </div>
                  {draft.selectedRegime === 'new' && draft.housePropertyInterestClaimed > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDraft({ housePropertyInterestClaimed: 0, jsonValidated: false })
                      }
                      className="px-3 py-1 rounded-xs bg-warning-container text-on-warning-container font-label text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      Clear Disallowed Sec 24(b) Claim
                    </button>
                  )}
                </div>

                <div className="w-full bg-surface-container-lowest border border-outline-variant rounded-sm overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-surface-container-low border-b border-outline-variant">
                      <tr>
                        <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                          Computation Head
                        </th>
                        <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                          Old Regime
                        </th>
                        <th className="px-4 py-3 font-label text-xs font-semibold text-secondary text-right">
                          New Regime (115BAC)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      <tr className="hover:bg-surface-container-low">
                        <td className="px-4 py-3">
                          <div className="font-body text-sm text-on-surface">
                            Gross Salary (Form 16 Part B)
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <label className="font-label text-[11px] text-on-surface-variant">
                              Edit Gross (₹):
                              <input
                                type="number"
                                step={10000}
                                value={draft.grossSalary}
                                onChange={(e) => handleNumChange('grossSalary', e.target.value)}
                                className="ml-2 w-32 px-2 py-0.5 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs tabular-nums"
                              />
                            </label>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                          {formatINR(evalSummary.oldRegime.grossSalary)}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                          {formatINR(evalSummary.newRegime.grossSalary)}
                        </td>
                      </tr>

                      <tr className="hover:bg-surface-container-low">
                        <td className="px-4 py-3 font-body text-sm text-on-surface">
                          Standard Deduction u/s 16(ia)
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-on-surface-variant text-right tabular-nums">
                          -{formatINR(evalSummary.oldRegime.standardDeduction)}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-secondary text-right tabular-nums">
                          -{formatINR(evalSummary.newRegime.standardDeduction)}
                        </td>
                      </tr>

                      <tr
                        className={
                          draft.selectedRegime === 'new' && draft.housePropertyInterestClaimed > 0
                            ? 'bg-warning-container/30'
                            : 'hover:bg-surface-container-low'
                        }
                      >
                        <td className="px-4 py-3">
                          <div className="font-body text-sm text-on-surface">
                            Self-Occupied House Property u/s 24(b)
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <label className="font-label text-[11px] text-on-surface-variant">
                              Draft Claim (₹):
                              <input
                                type="number"
                                step={10000}
                                value={draft.housePropertyInterestClaimed}
                                onChange={(e) =>
                                  handleNumChange('housePropertyInterestClaimed', e.target.value)
                                }
                                className="ml-2 w-32 px-2 py-0.5 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs tabular-nums"
                              />
                            </label>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-on-surface-variant text-right tabular-nums">
                          -{formatINR(evalSummary.oldRegime.housePropertyDeduction)}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-warning text-right tabular-nums">
                          {draft.housePropertyInterestClaimed > 0
                            ? `₹0.00 (Ineligible)`
                            : `₹0.00`}
                        </td>
                      </tr>

                      <tr className="hover:bg-surface-container-low">
                        <td className="px-4 py-3 font-body text-sm text-on-surface">
                          Income from Other Sources (SB + FD Interest)
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                          {formatINR(evalSummary.oldRegime.otherSources)}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                          {formatINR(evalSummary.newRegime.otherSources)}
                        </td>
                      </tr>

                      <tr className="hover:bg-surface-container-low">
                        <td className="px-4 py-3 font-body text-sm text-on-surface">
                          Chapter VI-A (80C + 80D + 80CCD(1B))
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-on-surface-variant text-right tabular-nums">
                          -{formatINR(evalSummary.oldRegime.chapterViaTotal)}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-on-surface-variant text-right tabular-nums">
                          ₹0.00
                        </td>
                      </tr>

                      <tr className="bg-surface-container-low font-semibold">
                        <td className="px-4 py-3 font-label text-sm text-on-surface">
                          Net Taxable Income
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                          {formatINR(evalSummary.oldRegime.netTaxableIncome)}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                          {formatINR(evalSummary.newRegime.netTaxableIncome)}
                        </td>
                      </tr>

                      <tr className="bg-surface-container-lowest">
                        <td className="px-4 py-3 font-headline text-[15px] font-semibold text-on-surface">
                          Total Tax + 4% Health &amp; Education Cess
                        </td>
                        <td className="px-4 py-3 font-headline text-[15px] font-semibold text-on-surface text-right tabular-nums">
                          {formatINR(evalSummary.oldRegime.totalTax)}
                        </td>
                        <td className="px-4 py-3 font-headline text-[15px] font-semibold text-secondary text-right tabular-nums">
                          {formatINR(evalSummary.newRegime.totalTax)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Slab-by-Slab Audit Breakdown */}
                <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4">
                  <h3 className="font-headline text-sm font-semibold text-on-surface mb-2">
                    Active Slab Breakdown ({draft.selectedRegime === 'new' ? 'AY 2026-27 Sec 115BAC' : 'Old Regime'})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(draft.selectedRegime === 'new'
                      ? evalSummary.newRegime.slabs
                      : evalSummary.oldRegime.slabs
                    ).map((s) => (
                      <div
                        key={s.label}
                        className="px-3 py-2 rounded-xs bg-surface-container-low flex items-center justify-between text-xs"
                      >
                        <span className="font-body text-on-surface-variant">
                          {s.label} ({s.rate})
                        </span>
                        <span className="font-mono font-medium text-on-surface tabular-nums">
                          {formatINR(s.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'deductions' && (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-5 flex flex-col gap-4">
                <div className="border-b border-outline-variant pb-3">
                  <h2 className="font-headline text-base font-semibold text-on-surface">
                    Chapter VI-A Deductions Workbench
                  </h2>
                  <p className="font-body text-xs text-on-surface-variant">
                    Applicable only under Old Regime. Statutory caps are enforced automatically in computation.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-xs font-semibold text-on-surface-variant">
                      Section 80C (Cap ₹1,50,000)
                    </span>
                    <input
                      type="number"
                      step={5000}
                      value={draft.deduction80C}
                      onChange={(e) => handleNumChange('deduction80C', e.target.value)}
                      className="px-3 py-2 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs tabular-nums"
                    />
                    <span className="font-body text-[11px] text-on-surface-variant">
                      EPF, PPF, ELSS &amp; LIC Premium
                    </span>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-xs font-semibold text-on-surface-variant">
                      Section 80D (Cap ₹25,000 / ₹50,000)
                    </span>
                    <input
                      type="number"
                      step={2500}
                      value={draft.deduction80D}
                      onChange={(e) => handleNumChange('deduction80D', e.target.value)}
                      className="px-3 py-2 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs tabular-nums"
                    />
                    <span className="font-body text-[11px] text-on-surface-variant">
                      Medical Insurance Self &amp; Family
                    </span>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-xs font-semibold text-on-surface-variant">
                      Section 80CCD(1B) (Cap ₹50,000)
                    </span>
                    <input
                      type="number"
                      step={5000}
                      value={draft.deduction80CCD1B}
                      onChange={(e) => handleNumChange('deduction80CCD1B', e.target.value)}
                      className="px-3 py-2 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs tabular-nums"
                    />
                    <span className="font-body text-[11px] text-on-surface-variant">
                      Additional NPS Tier-I Contribution
                    </span>
                  </label>
                </div>
              </div>
            )}

            {activeTab === 'preview' && (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                  <div>
                    <h2 className="font-headline text-base font-semibold text-on-surface">
                      ITR-1 Verification &amp; TDS Credit (Form 26AS)
                    </h2>
                    <p className="font-body text-xs text-on-surface-variant">
                      Final Tax Reconciliation for {draft.assesseeName} ({draft.pan})
                    </p>
                  </div>
                  {draft.jsonValidated ? (
                    <StatusBadge variant="success">JSON Validated</StatusBadge>
                  ) : (
                    <StatusBadge variant="neutral">Draft Return</StatusBadge>
                  )}
                </div>

                <div className="divide-y divide-outline-variant border border-outline-variant rounded-sm font-body text-sm">
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-on-surface-variant">
                      Gross Tax Liability ({draft.selectedRegime === 'new' ? 'New Regime 115BAC' : 'Old Regime'})
                    </span>
                    <span className="font-mono font-medium tabular-nums">
                      {formatINR(evalSummary.activeRegimeTax)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-on-surface-variant">TDS Deducted by Employer (u/s 192)</span>
                    <span className="font-mono text-secondary tabular-nums">
                      -{formatINR(draft.tdsEmployer192)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-on-surface-variant">TDS on FD Interest (u/s 194A · AIS)</span>
                    <span className="font-mono text-secondary tabular-nums">
                      -{formatINR(draft.aisSynced ? draft.tdsBank194A : 0)}
                    </span>
                  </div>
                  <div className="px-4 py-3 bg-surface-container-low flex justify-between font-semibold">
                    <span className="text-on-surface">
                      {evalSummary.netPayableOrRefund <= 0 ? 'Net Tax Refund Due' : 'Self-Assessment Tax Payable'}
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        evalSummary.netPayableOrRefund <= 0 ? 'text-secondary' : 'text-primary'
                      }`}
                    >
                      {formatINR(Math.abs(evalSummary.netPayableOrRefund))}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right 4 Cols: ITR Error Diagnostics */}
          <aside
            aria-label="ITR validation diagnostics"
            className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 className="font-headline text-base font-semibold text-on-surface">
                ITR Error Diagnostics
              </h2>
              <StatusBadge
                variant={
                  evalSummary.diagnostics.some((d) => d.severity === 'error')
                    ? 'error'
                    : evalSummary.diagnostics.some((d) => d.severity === 'warning')
                      ? 'warning'
                      : 'success'
                }
                showIcon={false}
              >
                {evalSummary.diagnostics.filter((d) => d.severity !== 'pass').length} Flag
              </StatusBadge>
            </div>

            <div className="flex flex-col gap-3">
              {evalSummary.diagnostics.map((flag) => {
                const isPass = flag.severity === 'pass';
                const isErr = flag.severity === 'error';
                return (
                  <div
                    key={flag.id}
                    className={`p-3 rounded-xs border flex flex-col gap-1.5 ${
                      isPass
                        ? 'bg-secondary-container/40 border-secondary/30'
                        : isErr
                          ? 'bg-error-container/40 border-error/30'
                          : 'bg-warning-container/60 border-warning/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-xs font-medium ${
                          isPass
                            ? 'text-secondary'
                            : isErr
                              ? 'text-error'
                              : 'text-warning'
                        }`}
                      >
                        {isPass ? (
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {flag.code}
                      </span>
                      <span
                        className={`font-label text-[11px] font-semibold ${
                          isPass
                            ? 'text-secondary'
                            : isErr
                              ? 'text-error'
                              : 'text-warning'
                        }`}
                      >
                        {flag.category}
                      </span>
                    </div>
                    <p className="font-body text-xs text-on-surface">{flag.message}</p>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleValidateJson}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xs bg-secondary text-on-secondary font-label text-[13px] font-semibold hover:bg-tertiary transition-colors duration-100"
            >
              <FileCheck2 className="w-4 h-4" aria-hidden="true" />
              <span>Run ITR Validation</span>
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
};
