import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileCheck2, XCircle } from 'lucide-react';
import { EsiEmployeeRow, SandboxCompany } from '../types';
import { formatINR } from '../utils/formatters';
import { evaluateEsi } from '../utils/taxEngine';
import { StatusBadge } from './StatusBadge';

interface EsiMonthlyViewProps {
  company: SandboxCompany;
  rows: EsiEmployeeRow[];
  validated: boolean;
  onToggleInclude: (id: string) => void;
  onValidateEsi: () => void;
}

export const EsiMonthlyView: React.FC<EsiMonthlyViewProps> = ({
  company,
  rows,
  validated,
  onToggleInclude,
  onValidateEsi,
}) => {
  const [notice, setNotice] = useState<string | null>(null);
  const summary = useMemo(() => evaluateEsi(rows), [rows]);

  const handleValidate = () => {
    if (summary.diagnostics.length > 0) {
      setNotice(
        `ESIC monthly validation failed: Exclude employees above ₹21,000 statutory wage limit.`,
      );
      return;
    }
    onValidateEsi();
    setNotice(`ESIC Monthly Contribution verified for Employer Code ${company.esiCode}.`);
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs font-medium text-primary">ESIC MONTHLY</span>
            <span className="font-mono text-xs text-on-surface-variant">
              Employer Code: {company.esiCode}
            </span>
            <span className="font-body text-xs text-on-surface-variant">
              Period: Nov 2025 · Wage Limit: ₹21,000/month
            </span>
          </div>
          <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface">
            ESI Monthly Contribution Return
          </h1>
        </div>

        <button
          type="button"
          onClick={handleValidate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xs bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-container transition-colors duration-100 whitespace-nowrap"
        >
          <FileCheck2 className="w-4 h-4" aria-hidden="true" />
          <span>Validate ESIC Return</span>
        </button>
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

      <section aria-label="ESIC summary" className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Employee Share (0.75%)
          </h2>
          <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
            {formatINR(summary.totalEmployee)}
          </p>
          <p className="font-body text-xs text-on-surface-variant tabular-nums">
            {summary.eligibleCount} covered insured persons
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Employer Share (3.25%)
          </h2>
          <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
            {formatINR(summary.totalEmployer)}
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            Rounded up to next rupee per ESIC Act
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Total ESIC Challan Payable
          </h2>
          <p className="font-headline text-2xl font-semibold text-secondary tabular-nums">
            {formatINR(summary.totalPayable)}
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            {validated ? 'ESIC Return Validated' : 'Draft Monthly Sheet'}
          </p>
        </article>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  Insured Person / IP No.
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  Gross Wages
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  EE (0.75%)
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  ER (3.25%)
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  Status
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  Return
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {rows.map((row) => {
                const hasErr = Boolean(summary.rowErrors[row.id]);
                return (
                  <tr
                    key={row.id}
                    className={
                      hasErr
                        ? 'bg-error-container/30'
                        : !row.includedInReturn
                          ? 'bg-surface-container-low/60 text-on-surface-variant'
                          : 'hover:bg-surface-container-low'
                    }
                  >
                    <td className="px-4 py-3">
                      <div className="font-body text-sm font-medium text-on-surface">{row.name}</div>
                      <div className="font-mono text-xs text-on-surface-variant">
                        IP {row.ipNumber} · {row.workingDays} days
                      </div>
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-[13px] text-right tabular-nums ${
                        hasErr ? 'text-error font-semibold' : ''
                      }`}
                    >
                      {formatINR(row.grossWages)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] text-right tabular-nums">
                      {row.includedInReturn ? formatINR(row.employeeContrib, false) : '₹0'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] text-right tabular-nums">
                      {row.includedInReturn ? formatINR(row.employerContrib, false) : '₹0'}
                    </td>
                    <td className="px-4 py-3">
                      {hasErr ? (
                        <StatusBadge variant="error">&gt;₹21k Ineligible</StatusBadge>
                      ) : row.includedInReturn ? (
                        <StatusBadge variant="success">Covered</StatusBadge>
                      ) : (
                        <StatusBadge variant="neutral">Excluded</StatusBadge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onToggleInclude(row.id)}
                        className={`px-2.5 py-1 rounded-xs font-label text-xs font-semibold whitespace-nowrap ${
                          hasErr
                            ? 'bg-primary text-on-primary hover:bg-primary-container'
                            : 'border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
                        }`}
                      >
                        {row.includedInReturn ? 'Exclude' : 'Include'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <aside
          aria-label="ESIC automated diagnostics"
          className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <h2 className="font-headline text-base font-semibold text-on-surface">
              ESIC Evaluator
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
                  All ESIC insured person wages comply with the ₹21,000 monthly ceiling.
                </p>
              </div>
            ) : (
              summary.diagnostics.map((flag) => (
                <div
                  key={flag.id}
                  className="p-3 rounded-xs bg-error-container/40 border border-error/30 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-error">
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      {flag.code}
                    </span>
                    <span className="font-label text-[11px] font-semibold text-error">
                      {flag.category}
                    </span>
                  </div>
                  <p className="font-body text-xs text-on-surface">{flag.message}</p>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={handleValidate}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xs bg-secondary text-on-secondary font-label text-[13px] font-semibold hover:bg-tertiary transition-colors duration-100"
          >
            <FileCheck2 className="w-4 h-4" aria-hidden="true" />
            <span>Re-run ESIC Check</span>
          </button>
        </aside>
      </div>
    </div>
  );
};
