import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckSquare,
  Database,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { MASTER_EMPLOYEES, SANDBOX_COMPANIES } from '../data/sandboxData';
import { ModuleId, SandboxCompany } from '../types';
import { formatINR } from '../utils/formatters';
import { OverallEvaluation } from '../utils/taxEngine';
import { StatusBadge } from './StatusBadge';

interface DashboardViewProps {
  activeCompany: SandboxCompany;
  evaluation: OverallEvaluation;
  onNavigate: (module: ModuleId) => void;
  onSwitchCompany: (companyId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeCompany,
  evaluation,
  onNavigate,
  onSwitchCompany,
}) => {
  const [masterTab, setMasterTab] = useState<'companies' | 'employees'>('companies');
  const [searchQuery, setSearchQuery] = useState('');

  const gstErrors = evaluation.allFlags.filter(
    (f) => f.module === 'gst' && f.severity !== 'pass',
  ).length;
  const itrErrors = evaluation.allFlags.filter(
    (f) => f.module === 'itr' && f.severity !== 'pass',
  ).length;
  const payErrors = evaluation.allFlags.filter(
    (f) =>
      (f.module === 'tds' || f.module === 'pf' || f.module === 'esi') &&
      f.severity !== 'pass',
  ).length;

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SANDBOX_COMPANIES;
    return SANDBOX_COMPANIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.gstin.toLowerCase().includes(q) ||
        c.tan.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MASTER_EMPLOYEES.filter((e) => {
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.pan.toLowerCase().includes(q) ||
        e.uan.toLowerCase().includes(q) ||
        e.designation.toLowerCase().includes(q)
      );
    });
  }, [searchQuery]);

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface text-balance">
            Training Dashboard &amp; Case Studies
          </h1>
          <p className="font-body text-sm text-on-surface-variant max-w-2xl">
            Select a statutory workflow or industry case study to practice filings against pre-seeded company and employee ledgers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xs bg-secondary text-on-secondary font-label text-[13px] font-semibold hover:bg-tertiary transition-colors duration-100 whitespace-nowrap shrink-0"
        >
          <CheckSquare className="w-4 h-4" aria-hidden="true" />
          <span>View Performance Report</span>
        </button>
      </div>

      {/* 4-Column KPI Summary */}
      <section
        aria-label="Training metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
      >
        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-xs font-semibold text-on-surface-variant">
              Evaluation Score
            </h2>
            <ShieldCheck className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
              {evaluation.accuracyPercent}%
            </p>
            <p className="font-body text-xs text-on-surface-variant tabular-nums">
              {evaluation.passedChecks} of {evaluation.totalChecks} statutory checks passed
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-xs font-semibold text-on-surface-variant">
              Active Case Studies
            </h2>
            <Briefcase className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
              5 / 5
            </p>
            <p className="font-body text-xs text-on-surface-variant">
              GST, ITR-1, TDS 26Q, PF &amp; ESI live
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-xs font-semibold text-on-surface-variant">
              Flagged Errors
            </h2>
            <AlertCircle className="w-4 h-4 text-error shrink-0" aria-hidden="true" />
          </header>
          <div>
            <p
              className={`font-headline text-2xl font-semibold tabular-nums ${
                evaluation.totalFlaggedErrors > 0 ? 'text-error' : 'text-secondary'
              }`}
            >
              {evaluation.totalFlaggedErrors}
            </p>
            <p className="font-body text-xs text-on-surface-variant tabular-nums">
              {gstErrors} in GST · {itrErrors} in ITR-1 · {payErrors} in Payroll/TDS
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-xs font-semibold text-on-surface-variant">
              Sandbox Database
            </h2>
            <Database className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
              4 Entities
            </p>
            <p className="font-body text-xs text-on-surface-variant tabular-nums">
              130 employee &amp; vendor records
            </p>
          </div>
        </article>
      </section>

      {/* Assigned Industry Case Studies */}
      <section aria-labelledby="cases-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 id="cases-heading" className="font-headline text-xl font-semibold text-on-surface">
            Assigned Industry Case Studies
          </h2>
          <span className="font-body text-xs text-on-surface-variant">
            Assessment Cycle: Dec 2025
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          {/* Case 1: GST */}
          <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-2">
              <header className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-primary">CASE-GST-04</span>
                  {gstErrors > 0 ? (
                    <StatusBadge variant="error">
                      {gstErrors} {gstErrors === 1 ? 'Error Flagged' : 'Errors Flagged'}
                    </StatusBadge>
                  ) : (
                    <StatusBadge variant="success">Passed · 100%</StatusBadge>
                  )}
                </div>
                <h3 className="font-headline text-base font-semibold text-on-surface text-balance">
                  {activeCompany.name.split(' ')[0]} Precision — Q3 GSTR-1 &amp; ITC
                </h3>
                <p className="font-body text-xs text-on-surface-variant">
                  {activeCompany.industry} · {activeCompany.state}
                </p>
              </header>
              <p className="font-body text-sm text-on-surface-variant">
                Validate 14 outward B2B invoices, generate an E-Way Bill above ₹50,000, and reconcile GSTR-2B blocked credit u/s 17(5).
              </p>
            </div>
            <footer className="pt-3 border-t border-outline-variant flex items-center justify-between gap-2">
              <span className="font-body text-xs text-outline tabular-nums">
                Score: {evaluation.gstScore}/100
              </span>
              <button
                type="button"
                onClick={() => onNavigate('gst')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xs bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-container transition-colors duration-100 whitespace-nowrap shrink-0"
              >
                Open GST Portal
              </button>
            </footer>
          </article>

          {/* Case 2: Income Tax */}
          <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-2">
              <header className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-primary">CASE-ITR-02</span>
                  {itrErrors > 0 ? (
                    <StatusBadge variant="warning">
                      {itrErrors} {itrErrors === 1 ? 'Warning' : 'Warnings'}
                    </StatusBadge>
                  ) : (
                    <StatusBadge variant="success">Passed · 100%</StatusBadge>
                  )}
                </div>
                <h3 className="font-headline text-base font-semibold text-on-surface text-balance">
                  Rohan Mehta — Regime Comparison &amp; ITR-1
                </h3>
                <p className="font-body text-xs text-on-surface-variant">
                  Salaried Assessee · AY 2026-27
                </p>
              </header>
              <p className="font-body text-sm text-on-surface-variant">
                Compare Old vs. New Tax Regime u/s 115BAC with Form 16, housing loan interest u/s 24(b), and Chapter VI-A deductions.
              </p>
            </div>
            <footer className="pt-3 border-t border-outline-variant flex items-center justify-between gap-2">
              <span className="font-body text-xs text-outline tabular-nums">
                Score: {evaluation.itrScore}/100
              </span>
              <button
                type="button"
                onClick={() => onNavigate('itr')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xs bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-container transition-colors duration-100 whitespace-nowrap shrink-0"
              >
                Prepare ITR-1
              </button>
            </footer>
          </article>

          {/* Case 3: TDS / PF / ESI */}
          <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-2">
              <header className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-primary">CASE-PAY-01</span>
                  {payErrors > 0 ? (
                    <StatusBadge variant="error">
                      {payErrors} Payroll {payErrors === 1 ? 'Issue' : 'Issues'}
                    </StatusBadge>
                  ) : (
                    <StatusBadge variant="success">Passed · 100%</StatusBadge>
                  )}
                </div>
                <h3 className="font-headline text-base font-semibold text-on-surface text-balance">
                  Statutory Payroll — TDS 26Q, PF ECR &amp; ESI
                </h3>
                <p className="font-body text-xs text-on-surface-variant">
                  Quarterly TDS &amp; Monthly Payroll Returns
                </p>
              </header>
              <p className="font-body text-sm text-on-surface-variant">
                Verify Sec 194C/194J rates, cap EPFO EPS wages at ₹15,000, and enforce the ₹21,000 gross ceiling in ESIC monthly filings.
              </p>
            </div>
            <footer className="pt-3 border-t border-outline-variant flex items-center justify-between gap-2">
              <span className="font-body text-xs text-outline tabular-nums">
                Score: {evaluation.payrollScore}/100
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigate('tds')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xs bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-xs font-semibold hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap shrink-0"
                >
                  Open TDS 26Q
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('pf')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xs bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-xs font-semibold hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap shrink-0"
                >
                  PF / ESI
                </button>
              </div>
            </footer>
          </article>
        </div>
      </section>

      {/* Dummy Company & Employee Master Database */}
      <section aria-labelledby="db-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="db-heading" className="font-headline text-xl font-semibold text-on-surface">
              Sandbox Company &amp; Employee Master Database
            </h2>
            <p className="font-body text-xs text-on-surface-variant">
              Pre-seeded statutory identifiers for practical exercises
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xs border border-outline-variant bg-surface-container-low p-0.5">
              <button
                type="button"
                onClick={() => setMasterTab('companies')}
                className={`px-3 py-1 rounded-xs font-label text-xs font-semibold transition-colors duration-100 whitespace-nowrap ${
                  masterTab === 'companies'
                    ? 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Companies (4)
              </button>
              <button
                type="button"
                onClick={() => setMasterTab('employees')}
                className={`px-3 py-1 rounded-xs font-label text-xs font-semibold transition-colors duration-100 whitespace-nowrap ${
                  masterTab === 'employees'
                    ? 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Employee Master ({MASTER_EMPLOYEES.length})
              </button>
            </div>

            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-outline absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter GSTIN, PAN, name..."
                aria-label="Filter master records"
                className="pl-8 pr-3 py-1.5 w-56 rounded-xs bg-surface-container-lowest border border-outline-variant font-body text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        <div className="w-full bg-surface-container-lowest border border-outline-variant rounded-sm overflow-x-auto">
          {masterTab === 'companies' ? (
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                    Company Name
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                    GSTIN
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                    TAN (TDS)
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                    Employees
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                    PF / ESI Applicability
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                    Sandbox
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredCompanies.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center font-body text-sm text-on-surface-variant">
                      No matching company records found.
                    </td>
                  </tr>
                ) : (
                  filteredCompanies.map((company) => {
                    const isActive = company.id === activeCompany.id;
                    return (
                      <tr
                        key={company.id}
                        className={`transition-colors duration-100 ${
                          isActive ? 'bg-surface-variant/40' : 'hover:bg-surface-container-low'
                        }`}
                      >
                        <td className="px-4 py-3 font-body text-sm text-on-surface">
                          <div className="font-medium">{company.name}</div>
                          <div className="text-xs text-on-surface-variant">
                            {company.industry} · {company.state}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-on-surface">
                          {company.gstin}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-on-surface-variant">
                          {company.tan}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                          {company.employeeCount}
                        </td>
                        <td className="px-4 py-3 font-body text-xs text-secondary font-medium">
                          {company.applicabilityLabel}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {isActive ? (
                            <span className="font-label text-xs font-semibold text-primary">
                              Active Entity
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSwitchCompany(company.id)}
                              className="px-2.5 py-1 rounded-xs border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-xs font-semibold hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap"
                            >
                              Set Active
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                    Employee
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                    PAN
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                    EPFO UAN
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                    ESIC IP No.
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                    Gross / Month
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-surface-container-low transition-colors duration-100">
                    <td className="px-4 py-3 font-body text-sm text-on-surface">
                      <div className="font-medium">{emp.name}</div>
                      <div className="text-xs text-on-surface-variant">{emp.designation}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-on-surface">{emp.pan}</td>
                    <td className="px-4 py-3 font-mono text-xs text-on-surface-variant">{emp.uan}</td>
                    <td className="px-4 py-3 font-mono text-xs text-on-surface-variant">{emp.esicNo}</td>
                    <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                      {formatINR(emp.grossMonthly)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};
