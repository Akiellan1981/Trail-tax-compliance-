import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Landmark,
  XCircle,
} from 'lucide-react';
import { SandboxCompany, TdsEntry } from '../types';
import { formatINR } from '../utils/formatters';
import { evaluateTds } from '../utils/taxEngine';
import { StatusBadge } from './StatusBadge';

interface TdsReturnsViewProps {
  company: SandboxCompany;
  entries: TdsEntry[];
  validated: boolean;
  onUpdateEntry: (id: string, patch: Partial<TdsEntry>) => void;
  onValidate26q: () => void;
}

export const TdsReturnsView: React.FC<TdsReturnsViewProps> = ({
  company,
  entries,
  validated,
  onUpdateEntry,
  onValidate26q,
}) => {
  const [notice, setNotice] = useState<string | null>(null);
  const summary = useMemo(() => evaluateTds(entries), [entries]);

  const handleRateChange = (entry: TdsEntry, rate: number) => {
    const newTds = Math.round((entry.grossAmount * rate) / 100);
    onUpdateEntry(entry.id, { appliedRate: rate, tdsDeducted: newTds });
  };

  const handleValidate = () => {
    const blocking = summary.diagnostics.filter((d) => d.severity === 'error');
    if (blocking.length > 0) {
      setNotice(
        `Form 26Q FVU validation failed: ${blocking.length} rate/PAN error(s) must be corrected.`,
      );
      return;
    }
    onValidate26q();
    setNotice(`Form 26Q quarterly statement validated for TAN ${company.tan}.`);
  };

  const handleDepositAllChallans = () => {
    entries.forEach((e) => {
      if (!e.challanDeposited) {
        onUpdateEntry(e.id, { challanDeposited: true });
      }
    });
    setNotice('Recorded Challan 281 BSR code and payment dates for all pending entries.');
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs font-medium text-primary">FORM 26Q</span>
            <span className="font-mono text-xs text-on-surface-variant">TAN: {company.tan}</span>
            <span className="font-body text-xs text-on-surface-variant">
              Q3 FY 2025-26 · Non-Salary Deductions
            </span>
          </div>
          <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface">
            TDS Returns (Form 26Q) &amp; Challan 281
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDepositAllChallans}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xs bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-[13px] font-semibold hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap"
          >
            <Landmark className="w-4 h-4" aria-hidden="true" />
            <span>Record Challan 281</span>
          </button>
          <button
            type="button"
            onClick={handleValidate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xs bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-container transition-colors duration-100 whitespace-nowrap"
          >
            <FileCheck2 className="w-4 h-4" aria-hidden="true" />
            <span>Validate Form 26Q</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-sm bg-surface-container-low border border-outline-variant flex items-center justify-between gap-4"
        >
          <span className="font-body text-sm text-on-surface">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-label text-xs font-semibold text-primary hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 3-Column Summary */}
      <section aria-label="TDS summary" className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Total Gross Payments
          </h2>
          <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
            {formatINR(summary.totalGross)}
          </p>
          <p className="font-body text-xs text-on-surface-variant tabular-nums">
            {entries.length} Deductee Vouchers (194C / 194J / 194I)
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Total TDS Deducted
          </h2>
          <p className="font-headline text-2xl font-semibold text-secondary tabular-nums">
            {formatINR(summary.totalDeducted)}
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            {validated ? '26Q FVU Validated' : 'Pending 26Q FVU Check'}
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Short Deduction Exposure
          </h2>
          <p
            className={`font-headline text-2xl font-semibold tabular-nums ${
              summary.totalShortfall > 0 ? 'text-error' : 'text-secondary'
            }`}
          >
            {formatINR(summary.totalShortfall)}
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            Sec 201(1A) interest applies on short deductions
          </p>
        </article>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  Deductee / PAN
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  Section
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  Gross Paid
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  TDS Rate
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  TDS Deducted
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  Challan 281
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {entries.map((entry) => {
                const hasErr = Boolean(summary.rowErrors[entry.id]);
                return (
                  <tr
                    key={entry.id}
                    className={
                      hasErr
                        ? 'bg-error-container/30'
                        : 'hover:bg-surface-container-low transition-colors duration-100'
                    }
                  >
                    <td className="px-4 py-3">
                      <div className="font-body text-sm font-medium text-on-surface">
                        {entry.deducteeName}
                      </div>
                      <div className="font-mono text-xs text-on-surface-variant">
                        {entry.pan} · {entry.deducteeType}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                      {entry.section}
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] text-right tabular-nums">
                      {formatINR(entry.grossAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`TDS rate for ${entry.deducteeName}`}
                        value={entry.appliedRate}
                        onChange={(e) => handleRateChange(entry, Number(e.target.value))}
                        className={`px-2 py-1 rounded-xs border font-mono text-xs bg-surface-container-lowest ${
                          hasErr ? 'border-error text-error font-semibold' : 'border-outline-variant'
                        }`}
                      >
                        <option value={1}>1%</option>
                        <option value={2}>2%</option>
                        <option value={10}>10%</option>
                        <option value={20}>20% (206AA)</option>
                      </select>
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-[13px] text-right tabular-nums ${
                        hasErr ? 'text-error font-semibold' : 'text-on-surface'
                      }`}
                    >
                      {formatINR(entry.tdsDeducted)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateEntry(entry.id, {
                            challanDeposited: !entry.challanDeposited,
                          })
                        }
                        className="text-left"
                      >
                        {entry.challanDeposited ? (
                          <StatusBadge variant="success">Paid · {entry.challanNo.slice(-4)}</StatusBadge>
                        ) : (
                          <StatusBadge variant="warning">Pending 281</StatusBadge>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <aside
          aria-label="TDS automated diagnostics"
          className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <h2 className="font-headline text-base font-semibold text-on-surface">
              26Q Evaluator
            </h2>
            <StatusBadge
              variant={summary.diagnostics.length === 0 ? 'success' : 'error'}
              showIcon={false}
            >
              {summary.diagnostics.length}
            </StatusBadge>
          </div>

          <div className="flex flex-col gap-3">
            {summary.diagnostics.length === 0 ? (
              <div className="p-3 rounded-xs bg-secondary-container/40 border border-secondary/30 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                <p className="font-body text-xs text-on-surface">
                  All TDS rates, PAN checks, and Challan 281 deposits verified for Form 26Q.
                </p>
              </div>
            ) : (
              summary.diagnostics.map((flag) => {
                const isErr = flag.severity === 'error';
                return (
                  <div
                    key={flag.id}
                    className={`p-3 rounded-xs border flex flex-col gap-1 ${
                      isErr
                        ? 'bg-error-container/40 border-error/30'
                        : 'bg-warning-container/60 border-warning/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-xs font-medium ${
                          isErr ? 'text-error' : 'text-warning'
                        }`}
                      >
                        {isErr ? (
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {flag.code}
                      </span>
                      <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                        {flag.category}
                      </span>
                    </div>
                    <p className="font-body text-xs text-on-surface">{flag.message}</p>
                  </div>
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={handleValidate}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xs bg-secondary text-on-secondary font-label text-[13px] font-semibold hover:bg-tertiary transition-colors duration-100"
          >
            <FileCheck2 className="w-4 h-4" aria-hidden="true" />
            <span>Re-run 26Q Check</span>
          </button>
        </aside>
      </div>
    </div>
  );
};
