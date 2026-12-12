import React from 'react';
import { Building2, Check, X } from 'lucide-react';
import { SANDBOX_COMPANIES } from '../data/sandboxData';
import { SandboxCompany } from '../types';

interface SwitchCompanyModalProps {
  isOpen: boolean;
  activeCompanyId: string;
  onSelect: (companyId: string) => void;
  onClose: () => void;
}

export const SwitchCompanyModal: React.FC<SwitchCompanyModalProps> = ({
  isOpen,
  activeCompanyId,
  onSelect,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="switch-company-title"
    >
      <div className="w-full max-w-2xl bg-surface-container-lowest border border-outline-variant rounded-sm overflow-hidden">
        <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-primary" aria-hidden="true" />
            <h2
              id="switch-company-title"
              className="font-headline text-lg font-semibold text-on-surface"
            >
              Switch Sandbox Entity
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close entity switcher"
            className="p-1.5 rounded-xs text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-3">
          <p className="font-body text-sm text-on-surface-variant">
            Select a pre-seeded Indian entity to update the active GSTIN, State Place-of-Supply rules, TAN, and statutory applicability across all filing workflows.
          </p>

          <div className="flex flex-col divide-y divide-outline-variant border border-outline-variant rounded-sm">
            {SANDBOX_COMPANIES.map((company: SandboxCompany) => {
              const isSelected = company.id === activeCompanyId;
              return (
                <button
                  key={company.id}
                  type="button"
                  onClick={() => {
                    onSelect(company.id);
                    onClose();
                  }}
                  className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-4 transition-colors duration-100 ${
                    isSelected
                      ? 'bg-surface-variant/60'
                      : 'bg-surface-container-lowest hover:bg-surface-container-low'
                  }`}
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-label text-sm font-semibold text-on-surface truncate">
                        {company.name}
                      </span>
                      <span className="font-body text-xs text-on-surface-variant whitespace-nowrap">
                        · {company.state} ({company.stateCode})
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-on-surface-variant">
                      <span>GSTIN: {company.gstin}</span>
                      <span>TAN: {company.tan}</span>
                      <span>{company.employeeCount} Staff</span>
                      <span className="font-body text-secondary font-medium">
                        {company.applicabilityLabel}
                      </span>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary whitespace-nowrap shrink-0">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Active
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
