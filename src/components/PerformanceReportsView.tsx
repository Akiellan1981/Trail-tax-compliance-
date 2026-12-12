import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { ModuleId, SandboxCompany } from '../types';
import { OverallEvaluation } from '../utils/taxEngine';
import { StatusBadge } from './StatusBadge';

interface PerformanceReportsViewProps {
  company: SandboxCompany;
  evaluation: OverallEvaluation;
  onNavigate: (module: ModuleId) => void;
  onResetSandbox: () => void;
}

export const PerformanceReportsView: React.FC<PerformanceReportsViewProps> = ({
  company,
  evaluation,
  onNavigate,
  onResetSandbox,
}) => {
  const activeIssues = evaluation.allFlags.filter((f) => f.severity !== 'pass');

  const handleExportReport = () => {
    const payload = {
      trainee: 'Ananya Deshmukh (LF-1042)',
      entity: company.name,
      gstin: company.gstin,
      generatedAt: new Date().toISOString(),
      accuracyPercent: evaluation.accuracyPercent,
      passedChecks: evaluation.passedChecks,
      totalChecks: evaluation.totalChecks,
      moduleScores: {
        gst: evaluation.gstScore,
        incomeTaxItr1: evaluation.itrScore,
        payrollTdsPfEsi: evaluation.payrollScore,
      },
      remainingFlags: activeIssues,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledgerforge-assessment-${company.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface">
            Trainee Performance &amp; Compliance Audit Report
          </h1>
          <p className="font-body text-sm text-on-surface-variant">
            Real-time statutory accuracy across GST, Income Tax ITR-1, TDS 26Q, PF ECR, and ESI Monthly workflows.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetSandbox}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xs bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-[13px] font-semibold hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset Sandbox</span>
          </button>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xs bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-container transition-colors duration-100 whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export Assessment JSON</span>
          </button>
        </div>
      </div>

      {/* Module Breakdown Cards */}
      <section aria-label="Module scores" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Overall Accuracy
          </h2>
          <p className="font-headline text-2xl font-semibold text-secondary tabular-nums">
            {evaluation.accuracyPercent}%
          </p>
          <p className="font-body text-xs text-on-surface-variant tabular-nums">
            {evaluation.passedChecks} of {evaluation.totalChecks} checks passed
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            GST Portal (CASE-GST-04)
          </h2>
          <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
            {evaluation.gstScore}/100
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            GSTR-1, E-Way Bill &amp; Sec 17(5) ITC
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Income Tax (CASE-ITR-02)
          </h2>
          <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
            {evaluation.itrScore}/100
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            115BAC Regime &amp; ITR-1 Validation
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            TDS, PF &amp; ESI (CASE-PAY-01)
          </h2>
          <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
            {evaluation.payrollScore}/100
          </p>
          <p className="font-body text-xs text-on-surface-variant">
            26Q Rates, EPFO ₹15k &amp; ESIC ₹21k
          </p>
        </article>
      </section>

      {/* Open Remediation Queue */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-sm overflow-hidden">
        <div className="px-4 py-3 bg-surface-container-low border-b border-outline-variant flex items-center justify-between">
          <h2 className="font-headline text-base font-semibold text-on-surface">
            Statutory Error &amp; Remediation Queue
          </h2>
          <StatusBadge variant={activeIssues.length === 0 ? 'success' : 'warning'}>
            {activeIssues.length === 0
              ? 'All Checks Cleared'
              : `${activeIssues.length} Pending`}
          </StatusBadge>
        </div>

        {activeIssues.length === 0 ? (
          <div className="p-6 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-secondary shrink-0" aria-hidden="true" />
            <p className="font-body text-sm text-on-surface">
              Excellent work. Every seeded statutory discrepancy across GST, Income Tax, TDS, PF, and ESI has been resolved.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant">
            {activeIssues.map((flag) => {
              const isErr = flag.severity === 'error';
              return (
                <div
                  key={flag.id}
                  className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-surface-container-low transition-colors duration-100"
                >
                  <div className="flex flex-col gap-1 min-w-0 max-w-3xl">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-xs font-semibold ${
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
                      <span className="font-label text-xs text-on-surface-variant">
                        · {flag.module.toUpperCase()} · {flag.category}
                      </span>
                    </div>
                    <p className="font-body text-sm text-on-surface">{flag.message}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(flag.module)}
                    className="px-3 py-1.5 rounded-xs bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-container transition-colors duration-100 whitespace-nowrap shrink-0"
                  >
                    Resolve in {flag.module.toUpperCase()}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
