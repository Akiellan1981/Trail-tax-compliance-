import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileCheck2, FileCode2, XCircle } from 'lucide-react';
import { PfEmployeeRow, SandboxCompany } from '../types';
import { formatINR } from '../utils/formatters';
import { evaluatePf } from '../utils/taxEngine';
import { StatusBadge } from './StatusBadge';

interface PfEcrViewProps {
  company: SandboxCompany;
  rows: PfEmployeeRow[];
  validated: boolean;
  onUpdateRow: (id: string, patch: Partial<PfEmployeeRow>) => void;
  onValidateEcr: () => void;
}

export const PfEcrView: React.FC<PfEcrViewProps> = ({
  company,
  rows,
  validated,
  onUpdateRow,
  onValidateEcr,
}) => {
  const [showEcrPreview, setShowEcrPreview] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const summary = useMemo(() => evaluatePf(rows), [rows]);

  const handleCapEps = (row: PfEmployeeRow) => {
    const cappedEpsWages = Math.min(15000, row.epfWages);
    const eps833 = Math.round(cappedEpsWages * 0.0833);
    const epf12 = Math.round(row.epfWages * 0.12);
    const diff = Math.max(0, epf12 - eps833);
    onUpdateRow(row.id, {
      epsWages: cappedEpsWages,
      epfEmployee12: epf12,
      epsEmployer833: eps833,
      epfEmployerDiff: diff,
    });
  };

  const handleUpdateEpsWages = (row: PfEmployeeRow, rawValue: number) => {
    const epsWages = Math.max(0, rawValue);
    const eps833 = Math.round(epsWages * 0.0833);
    const epf12 = Math.round(row.epfWages * 0.12);
    const diff = Math.max(0, epf12 - eps833);
    onUpdateRow(row.id, {
      epsWages,
      epfEmployee12: epf12,
      epsEmployer833: eps833,
      epfEmployerDiff: diff,
    });
  };

  const handleValidate = () => {
    if (summary.diagnostics.length > 0) {
      setNotice(
        `EPFO ECR validation failed: ${summary.diagnostics.length} statutory ceiling/UAN issue(s) remain.`,
      );
      return;
    }
    onValidateEcr();
    setNotice(`EPFO ECR validated for Establishment ${company.pfCode}.`);
  };

  const ecrLines = rows
    .map(
      (r) =>
        `${r.uan}#~#${r.name}#~#${r.grossWages}#~#${r.epfWages}#~#${r.epsWages}#~#${r.epsWages}#~#${r.epfEmployee12}#~#${r.epsEmployer833}#~#${r.epfEmployerDiff}#~#${r.ncpDays}#~#0`,
    )
    .join('\n');

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs font-medium text-primary">EPFO ECR</span>
            <span className="font-mono text-xs text-on-surface-variant">
              Est. Code: {company.pfCode}
            </span>
            <span className="font-body text-xs text-on-surface-variant">
              Wage Month: Nov 2025 · Due Date: 15 Dec 2025
            </span>
          </div>
          <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface">
            Provident Fund &amp; Electronic Challan-cum-Return (ECR)
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEcrPreview((s) => !s)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xs bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-[13px] font-semibold hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap"
          >
            <FileCode2 className="w-4 h-4" aria-hidden="true" />
            <span>{showEcrPreview ? 'Hide ECR Text' : 'Preview ECR File'}</span>
          </button>
          <button
            type="button"
            onClick={handleValidate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xs bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-container transition-colors duration-100 whitespace-nowrap"
          >
            <FileCheck2 className="w-4 h-4" aria-hidden="true" />
            <span>Validate EPFO ECR</span>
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

      <section aria-label="EPFO summary" className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Employee EPF (A/c 1 · 12%)
          </h2>
          <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
            {formatINR(summary.totalEpfEmployee)}
          </p>
          <p className="font-body text-xs text-on-surface-variant">Deducted from payroll</p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Employer EPS (A/c 10 · 8.33%)
          </h2>
          <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
            {formatINR(summary.totalEpsEmployer)}
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            Statutory ceiling: ₹15,000 wage (₹1,250/head)
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Total EPFO Challan Payable
          </h2>
          <p className="font-headline text-2xl font-semibold text-secondary tabular-nums">
            {formatINR(
              summary.totalEpfEmployee +
                summary.totalEpsEmployer +
                summary.totalEpfEmployerDiff +
                summary.adminCharges,
            )}
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            Includes A/c 2 &amp; 22 Admin ({formatINR(summary.adminCharges, false)}) ·{' '}
            {validated ? 'ECR Validated' : 'Draft'}
          </p>
        </article>
      </section>

      {showEcrPreview && (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-sm font-semibold text-on-surface">
              EPFO Unified Portal ECR Text Format (#~# Delimited)
            </h2>
            <span className="font-mono text-xs text-on-surface-variant">
              UAN#~#Name#~#Gross#~#EPF#~#EPS#~#EDLI#~#EE12%#~#EPS8.33%#~#ER_Diff#~#NCP#~#Refund
            </span>
          </div>
          <pre className="p-3 rounded-xs bg-surface-container-low border border-outline-variant font-mono text-xs text-on-surface overflow-x-auto">
            {ecrLines}
          </pre>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  Employee / UAN
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  EPF Wages
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  EPS Wages
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  EE (12%)
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  EPS (8.33%)
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  ER Diff
                </th>
                <th className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                  Action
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
                        : 'hover:bg-surface-container-low transition-colors duration-100'
                    }
                  >
                    <td className="px-4 py-3">
                      <div className="font-body text-sm font-medium text-on-surface">{row.name}</div>
                      <div className="font-mono text-xs text-on-surface-variant">
                        UAN {row.uan} · NCP {row.ncpDays}d
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] text-right tabular-nums">
                      {formatINR(row.epfWages, false)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        aria-label={`EPS wages for ${row.name}`}
                        value={row.epsWages}
                        onChange={(e) => handleUpdateEpsWages(row, Number(e.target.value) || 0)}
                        className={`w-24 px-2 py-1 rounded-xs border font-mono text-xs text-right tabular-nums bg-surface-container-lowest ${
                          hasErr ? 'border-error text-error font-semibold' : 'border-outline-variant'
                        }`}
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] text-right tabular-nums">
                      {formatINR(row.epfEmployee12, false)}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-[13px] text-right tabular-nums ${
                        hasErr ? 'text-error font-semibold' : 'text-on-surface'
                      }`}
                    >
                      {formatINR(row.epsEmployer833, false)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] text-right tabular-nums">
                      {formatINR(row.epfEmployerDiff, false)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {row.epsWages > 15000 ? (
                        <button
                          type="button"
                          onClick={() => handleCapEps(row)}
                          className="px-2.5 py-1 rounded-xs bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-container whitespace-nowrap"
                        >
                          Cap ₹15k
                        </button>
                      ) : (
                        <StatusBadge variant="success">Valid</StatusBadge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <aside
          aria-label="EPFO automated diagnostics"
          className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <h2 className="font-headline text-base font-semibold text-on-surface">
              ECR Evaluator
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
                  All EPFO UAN numbers and ₹15,000 EPS statutory ceilings verified.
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
            <span>Re-run ECR Check</span>
          </button>
        </aside>
      </div>
    </div>
  );
};
