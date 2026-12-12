import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  FileCheck2,
  Plus,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import { GstInvoice, GstPurchaseEntry, SandboxCompany, SupplyTaxType } from '../types';
import { formatINR, getStateNameFromGstin, isValidGstin } from '../utils/formatters';
import { evaluateGst } from '../utils/taxEngine';
import { StatusBadge } from './StatusBadge';

interface GstPortalViewProps {
  company: SandboxCompany;
  invoices: GstInvoice[];
  purchases: GstPurchaseEntry[];
  gstr3bFiledArn: string | null;
  onUpdateInvoice: (id: string, patch: Partial<GstInvoice>) => void;
  onAddInvoice: (invoice: GstInvoice) => void;
  onToggleReversePurchase: (id: string) => void;
  onFileGstr3b: (arn: string) => void;
}

type GstTab = 'gstr1' | 'gstr3b' | 'itc' | 'eway';

export const GstPortalView: React.FC<GstPortalViewProps> = ({
  company,
  invoices,
  purchases,
  gstr3bFiledArn,
  onUpdateInvoice,
  onAddInvoice,
  onToggleReversePurchase,
  onFileGstr3b,
}) => {
  const [activeTab, setActiveTab] = useState<GstTab>('gstr1');
  const [selectedIds, setSelectedIds] = useState<string[]>(['inv-145']);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'errors' | 'valid'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [validationToast, setValidationToast] = useState<string | null>(null);

  // Add invoice form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newInvNo, setNewInvNo] = useState('INV/26-27/0184');
  const [newRecipientName, setNewRecipientName] = useState('Kirloskar Pneumatic Co Ltd');
  const [newGstin, setNewGstin] = useState('27AAACK7312M1Z5');
  const [newHsn, setNewHsn] = useState('8414');
  const [newTaxable, setNewTaxable] = useState('64000');
  const [newSupplyType, setNewSupplyType] = useState<SupplyTaxType>('CGST+SGST');

  // E-Way Bill form state
  const [ewbInvoiceId, setEwbInvoiceId] = useState<string>(invoices[0]?.id ?? 'inv-142');
  const [ewbTransporter, setEwbTransporter] = useState('27AAACB1920F1Z1');
  const [ewbVehicle, setEwbVehicle] = useState('MH12TR4821');
  const [ewbDistance, setEwbDistance] = useState('240');

  const summary = useMemo(
    () => evaluateGst(company, invoices, purchases),
    [company, invoices, purchases],
  );

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((inv) => {
      const hasErr = Boolean(summary.invoiceErrors[inv.id]);
      if (statusFilter === 'errors' && !hasErr) return false;
      if (statusFilter === 'valid' && hasErr) return false;
      if (!q) return true;
      return (
        inv.invoiceNo.toLowerCase().includes(q) ||
        inv.recipientName.toLowerCase().includes(q) ||
        inv.recipientGstin.toLowerCase().includes(q) ||
        inv.hsn.toLowerCase().includes(q)
      );
    });
  }, [invoices, searchQuery, statusFilter, summary.invoiceErrors]);

  const allSelected =
    filteredInvoices.length > 0 &&
    filteredInvoices.every((inv) => selectedIds.includes(inv.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredInvoices.map((i) => i.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleRunValidation = () => {
    const issueCount = summary.diagnostics.filter((d) => d.severity !== 'pass').length;
    if (issueCount === 0) {
      setValidationToast(
        'GSTR-1 & ITC check passed: 0 statutory discrepancies across all 14+ schedules.',
      );
    } else {
      setValidationToast(
        `Validation complete: ${issueCount} statutory ${issueCount === 1 ? 'issue' : 'issues'} flagged in Automated Evaluator.`,
      );
    }
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const taxableNum = Math.max(0, Number(newTaxable) || 0);
    const created: GstInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNo: newInvNo.trim() || `INV/26-27/0${invoices.length + 180}`,
      date: '2025-12-12',
      recipientName: newRecipientName.trim() || 'Industrial Buyer Pvt Ltd',
      recipientGstin: newGstin.trim().toUpperCase(),
      hsn: newHsn.trim() || '8481',
      goodsDescription: 'Precision Machined Assembly',
      taxableValue: taxableNum,
      gstRate: 18,
      supplyType: newSupplyType,
      ewayBillNo: '',
      requiresEwayBill: taxableNum > 50000,
    };
    onAddInvoice(created);
    setShowAddForm(false);
    setValidationToast(`Added ${created.invoiceNo} to Table 4A.`);
  };

  const handleGenerateEwb = (e: React.FormEvent) => {
    e.preventDefault();
    const random12 = `${company.stateCode}${Math.floor(1000000000 + Math.random() * 8999999999)}`;
    onUpdateInvoice(ewbInvoiceId, {
      ewayBillNo: random12,
      transporterId: ewbTransporter.trim().toUpperCase(),
      vehicleNo: ewbVehicle.trim().toUpperCase(),
      distanceKm: Math.max(1, Number(ewbDistance) || 50),
    });
    setValidationToast(`Generated E-Way Bill #${random12} for selected consignment.`);
  };

  const handleFileGstr3b = () => {
    const blockingErrors = summary.diagnostics.filter((d) => d.severity === 'error');
    if (blockingErrors.length > 0) {
      setValidationToast(
        `Cannot file GSTR-3B: Resolve ${blockingErrors.length} blocking GSTR-1 error(s) first.`,
      );
      return;
    }
    const arn = `AA${company.stateCode}1225${Math.floor(1000000 + Math.random() * 8999999)}`;
    onFileGstr3b(arn);
    setValidationToast(`GSTR-3B offset submitted. ARN ${arn} generated.`);
  };

  const selectedEwbInvoice = invoices.find((i) => i.id === ewbInvoiceId) ?? invoices[0];

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-medium text-primary">CASE-GST-04</span>
            <span className="font-body text-xs text-on-surface-variant">
              Return Period: Oct–Dec 2025 (Q3) · Supplier State: {company.state} ({company.stateCode})
            </span>
          </div>
          <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface">
            GST Filing &amp; Reconciliation Portal
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('eway')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xs bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-[13px] font-semibold hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap shrink-0"
          >
            <Truck className="w-4 h-4" aria-hidden="true" />
            <span>Generate E-Way Bill</span>
          </button>
          <button
            type="button"
            onClick={handleRunValidation}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xs bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-container transition-colors duration-100 whitespace-nowrap shrink-0"
          >
            <FileCheck2 className="w-4 h-4" aria-hidden="true" />
            <span>Validate GSTR-1</span>
          </button>
        </div>
      </div>

      {validationToast && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-sm bg-surface-container-low border border-outline-variant flex items-center justify-between gap-4"
        >
          <span className="font-body text-sm text-on-surface">{validationToast}</span>
          <button
            type="button"
            onClick={() => setValidationToast(null)}
            className="font-label text-xs font-semibold text-primary hover:underline whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 3-Column Liability & ITC Summary Strip */}
      <section aria-label="GST tax summary" className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Total Outward Taxable (GSTR-1)
          </h2>
          <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
            {formatINR(summary.totalTaxable)}
          </p>
          <p className="font-body text-xs text-on-surface-variant tabular-nums">
            {invoices.length} B2B Invoices · 2 Credit Notes
          </p>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Output Tax Liability (GSTR-3B)
          </h2>
          <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
            {formatINR(summary.totalOutputTax)}
          </p>
          <p className="font-mono text-xs text-on-surface-variant tabular-nums">
            IGST {formatINR(summary.igstOutput, false)} · CGST/SGST{' '}
            {formatINR(summary.cgstOutput + summary.sgstOutput, false)}
          </p>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-1">
          <h2 className="font-label text-xs font-semibold text-on-surface-variant">
            Eligible ITC (GSTR-2B Match)
          </h2>
          <p className="font-headline text-2xl font-semibold text-secondary tabular-nums">
            {formatINR(summary.totalEligibleItc)}
          </p>
          <p className="font-body text-xs text-error tabular-nums">
            {formatINR(summary.blockedItcTotal)} ineligible u/s 17(5)
          </p>
        </article>
      </section>

      {/* Tabs + Split Grid */}
      <div className="flex flex-col gap-4">
        <div
          role="tablist"
          aria-label="GST Return Schedules"
          className="flex flex-wrap items-center gap-6 border-b border-outline-variant"
        >
          {(
            [
              { id: 'gstr1', label: 'GSTR-1 Outward Invoices' },
              { id: 'gstr3b', label: 'GSTR-3B Offset' },
              { id: 'itc', label: 'ITC Reconciliation (2B vs Books)' },
              { id: 'eway', label: 'E-Way Bill' },
            ] as const
          ).map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`px-2 py-3 border-b-2 font-label text-[13px] font-semibold transition-colors duration-100 whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'border-primary text-primary'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left 8 Cols: Active Schedule */}
          <div className="lg:col-span-8 flex flex-col gap-3">
            {activeTab === 'gstr1' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-headline text-base font-semibold text-on-surface">
                      Table 4A — B2B Supplies (Taxable)
                    </h2>
                    <p className="font-body text-xs text-on-surface-variant tabular-nums">
                      Showing {filteredInvoices.length} of {invoices.length} invoices · Click supply type or Edit to fix discrepancies
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-xs border border-outline-variant bg-surface-container-low p-0.5">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'errors', label: 'Flagged' },
                          { id: 'valid', label: 'Valid' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setStatusFilter(f.id)}
                          className={`px-2.5 py-1 rounded-xs font-label text-xs font-semibold transition-colors duration-100 whitespace-nowrap ${
                            statusFilter === f.id
                              ? 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                              : 'text-on-surface-variant hover:text-on-surface'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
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
                        placeholder="Search invoice, GSTIN..."
                        aria-label="Search GSTR-1 invoices"
                        className="pl-8 pr-3 py-1.5 w-44 rounded-xs bg-surface-container-lowest border border-outline-variant font-body text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAddForm((s) => !s)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xs border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-xs font-semibold hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add Invoice</span>
                    </button>
                  </div>
                </div>

                {showAddForm && (
                  <form
                    onSubmit={handleCreateInvoice}
                    className="bg-surface-container-low border border-outline-variant rounded-sm p-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
                  >
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-xs font-semibold text-on-surface-variant">
                        Invoice No.
                      </span>
                      <input
                        type="text"
                        required
                        value={newInvNo}
                        onChange={(e) => setNewInvNo(e.target.value)}
                        className="px-2.5 py-1.5 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs text-on-surface"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-xs font-semibold text-on-surface-variant">
                        Recipient Name
                      </span>
                      <input
                        type="text"
                        required
                        value={newRecipientName}
                        onChange={(e) => setNewRecipientName(e.target.value)}
                        className="px-2.5 py-1.5 rounded-xs border border-outline-variant bg-surface-container-lowest font-body text-xs text-on-surface"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-xs font-semibold text-on-surface-variant">
                        Recipient GSTIN
                      </span>
                      <input
                        type="text"
                        required
                        maxLength={15}
                        value={newGstin}
                        onChange={(e) => setNewGstin(e.target.value)}
                        className="px-2.5 py-1.5 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs text-on-surface uppercase"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-xs font-semibold text-on-surface-variant">
                        HSN Code
                      </span>
                      <input
                        type="text"
                        required
                        value={newHsn}
                        onChange={(e) => setNewHsn(e.target.value)}
                        className="px-2.5 py-1.5 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs text-on-surface"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-xs font-semibold text-on-surface-variant">
                        Taxable Value (₹)
                      </span>
                      <input
                        type="number"
                        min={1}
                        required
                        value={newTaxable}
                        onChange={(e) => setNewTaxable(e.target.value)}
                        className="px-2.5 py-1.5 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs text-on-surface"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-xs font-semibold text-on-surface-variant">
                        Tax Treatment
                      </span>
                      <select
                        value={newSupplyType}
                        onChange={(e) => setNewSupplyType(e.target.value as SupplyTaxType)}
                        className="px-2.5 py-1.5 rounded-xs border border-outline-variant bg-surface-container-lowest font-label text-xs text-on-surface"
                      >
                        <option value="CGST+SGST">CGST + SGST (Intra-state)</option>
                        <option value="IGST">IGST (Inter-state)</option>
                      </select>
                    </label>
                    <div className="sm:col-span-3 flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAddForm(false)}
                        className="px-3 py-1.5 rounded-xs border border-outline-variant bg-surface-container-lowest font-label text-xs font-semibold text-on-surface"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-xs bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-container"
                      >
                        Save to GSTR-1
                      </button>
                    </div>
                  </form>
                )}

                <div className="w-full bg-surface-container-lowest border border-outline-variant rounded-sm overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-surface-container-low border-b border-outline-variant">
                      <tr>
                        <th scope="col" className="w-10 px-3 py-3">
                          <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={toggleSelectAll}
                            aria-label="Select all invoices"
                            className="rounded-xs border-outline text-primary focus:ring-primary"
                          />
                        </th>
                        <th scope="col" className="px-3 py-3 font-label text-xs font-semibold text-on-surface-variant">
                          Invoice / HSN
                        </th>
                        <th scope="col" className="px-3 py-3 font-label text-xs font-semibold text-on-surface-variant">
                          Recipient GSTIN
                        </th>
                        <th scope="col" className="px-3 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                          Taxable
                        </th>
                        <th scope="col" className="px-3 py-3 font-label text-xs font-semibold text-on-surface-variant text-right">
                          Tax (18%)
                        </th>
                        <th scope="col" className="px-3 py-3 font-label text-xs font-semibold text-on-surface-variant">
                          Check
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {filteredInvoices.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center font-body text-sm text-on-surface-variant">
                            No invoices match the current filter.
                          </td>
                        </tr>
                      ) : (
                        filteredInvoices.map((inv) => {
                          const isChecked = selectedIds.includes(inv.id);
                          const errorMsg = summary.invoiceErrors[inv.id];
                          const hasErr = Boolean(errorMsg);
                          const taxAmt = Math.round((inv.taxableValue * inv.gstRate) / 100);
                          const isEditing = editingId === inv.id;

                          return (
                            <React.Fragment key={inv.id}>
                              <tr
                                className={`transition-colors duration-100 ${
                                  hasErr
                                    ? 'bg-error-container/30 hover:bg-error-container/40'
                                    : 'hover:bg-surface-container-low'
                                }`}
                              >
                                <td className="px-3 py-3 align-top">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => toggleRow(inv.id)}
                                    aria-label={`Select ${inv.invoiceNo}`}
                                    className="rounded-xs border-outline text-primary focus:ring-primary mt-0.5"
                                  />
                                </td>
                                <td className="px-3 py-3 align-top">
                                  <div className="font-mono text-[13px] font-medium text-on-surface">
                                    {inv.invoiceNo}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                    <span className="font-mono text-xs text-on-surface-variant">
                                      HSN {inv.hsn}
                                    </span>
                                    <span aria-hidden="true" className="text-outline">
                                      ·
                                    </span>
                                    <select
                                      aria-label={`Supply type for ${inv.invoiceNo}`}
                                      value={inv.supplyType}
                                      onChange={(e) =>
                                        onUpdateInvoice(inv.id, {
                                          supplyType: e.target.value as SupplyTaxType,
                                        })
                                      }
                                      className={`px-1.5 py-0.5 rounded-xs border font-mono text-xs focus:outline-none focus:border-primary ${
                                        hasErr
                                          ? 'border-error/50 bg-surface-container-lowest text-error font-semibold'
                                          : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
                                      }`}
                                    >
                                      <option value="CGST+SGST">CGST+SGST</option>
                                      <option value="IGST">IGST</option>
                                    </select>
                                    {inv.ewayBillNo && (
                                      <span className="font-mono text-[11px] text-secondary">
                                        · EWB {inv.ewayBillNo.slice(0, 9)}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-3 py-3 align-top">
                                  <div className="font-mono text-xs text-on-surface">
                                    {inv.recipientGstin}
                                  </div>
                                  <div className="font-body text-xs text-on-surface-variant truncate max-w-[180px]">
                                    {inv.recipientName} ({getStateNameFromGstin(inv.recipientGstin)})
                                  </div>
                                </td>
                                <td className="px-3 py-3 align-top font-mono text-[13px] text-on-surface text-right tabular-nums">
                                  {formatINR(inv.taxableValue)}
                                </td>
                                <td
                                  className={`px-3 py-3 align-top font-mono text-[13px] text-right tabular-nums ${
                                    hasErr ? 'text-error font-semibold' : 'text-on-surface'
                                  }`}
                                >
                                  {formatINR(taxAmt)}
                                </td>
                                <td className="px-3 py-3 align-top">
                                  <div className="flex items-center gap-1.5">
                                    {hasErr ? (
                                      <StatusBadge variant="error">Error</StatusBadge>
                                    ) : (
                                      <StatusBadge variant="success">Valid</StatusBadge>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setEditingId(isEditing ? null : inv.id)}
                                      aria-label={`Edit ${inv.invoiceNo}`}
                                      className="p-1 rounded-xs text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                              {isEditing && (
                                <tr className="bg-surface-container-low">
                                  <td colSpan={6} className="px-4 py-3">
                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                                      <label className="flex flex-col gap-1">
                                        <span className="font-label text-xs font-semibold text-on-surface-variant">
                                          Recipient GSTIN
                                        </span>
                                        <input
                                          type="text"
                                          maxLength={15}
                                          value={inv.recipientGstin}
                                          onChange={(e) =>
                                            onUpdateInvoice(inv.id, {
                                              recipientGstin: e.target.value.toUpperCase(),
                                            })
                                          }
                                          className={`px-2 py-1 rounded-xs border bg-surface-container-lowest font-mono text-xs ${
                                            isValidGstin(inv.recipientGstin)
                                              ? 'border-outline-variant'
                                              : 'border-error'
                                          }`}
                                        />
                                      </label>
                                      <label className="flex flex-col gap-1">
                                        <span className="font-label text-xs font-semibold text-on-surface-variant">
                                          HSN Code
                                        </span>
                                        <input
                                          type="text"
                                          value={inv.hsn}
                                          onChange={(e) =>
                                            onUpdateInvoice(inv.id, { hsn: e.target.value })
                                          }
                                          className="px-2 py-1 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs"
                                        />
                                      </label>
                                      <label className="flex flex-col gap-1">
                                        <span className="font-label text-xs font-semibold text-on-surface-variant">
                                          Taxable Value (₹)
                                        </span>
                                        <input
                                          type="number"
                                          min={0}
                                          value={inv.taxableValue}
                                          onChange={(e) =>
                                            onUpdateInvoice(inv.id, {
                                              taxableValue: Math.max(0, Number(e.target.value) || 0),
                                            })
                                          }
                                          className="px-2 py-1 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs tabular-nums"
                                        />
                                      </label>
                                      <div className="flex justify-end">
                                        <button
                                          type="button"
                                          onClick={() => setEditingId(null)}
                                          className="px-3 py-1 rounded-xs bg-primary text-on-primary font-label text-xs font-semibold"
                                        >
                                          Done Editing
                                        </button>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {activeTab === 'gstr3b' && (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-3">
                  <div>
                    <h2 className="font-headline text-base font-semibold text-on-surface">
                      GSTR-3B Liability &amp; Electronic Credit Ledger Offset
                    </h2>
                    <p className="font-body text-xs text-on-surface-variant">
                      Cross-utilization order per Sec 49(5) &amp; Rule 88A (IGST ITC utilized first across IGST, CGST, SGST)
                    </p>
                  </div>
                  {gstr3bFiledArn ? (
                    <StatusBadge variant="success">Filed · ARN {gstr3bFiledArn}</StatusBadge>
                  ) : (
                    <button
                      type="button"
                      onClick={handleFileGstr3b}
                      className="px-4 py-1.5 rounded-xs bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-container transition-colors duration-100 whitespace-nowrap"
                    >
                      Offset &amp; File GSTR-3B
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto border border-outline-variant rounded-sm">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-surface-container-low border-b border-outline-variant">
                      <tr>
                        <th className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                          Tax Head
                        </th>
                        <th className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant text-right">
                          Output Tax
                        </th>
                        <th className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant text-right">
                          Eligible ITC Available
                        </th>
                        <th className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant text-right">
                          Net Cash Payable
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant font-mono text-[13px] tabular-nums">
                      <tr>
                        <td className="px-4 py-3 font-body text-sm font-medium text-on-surface">IGST</td>
                        <td className="px-4 py-3 text-right">{formatINR(summary.igstOutput)}</td>
                        <td className="px-4 py-3 text-right text-secondary">
                          {formatINR(summary.eligibleItcIgst)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {formatINR(summary.netIgstPayable)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-body text-sm font-medium text-on-surface">CGST</td>
                        <td className="px-4 py-3 text-right">{formatINR(summary.cgstOutput)}</td>
                        <td className="px-4 py-3 text-right text-secondary">
                          {formatINR(summary.eligibleItcCgst)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {formatINR(summary.netCgstPayable)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-body text-sm font-medium text-on-surface">SGST</td>
                        <td className="px-4 py-3 text-right">{formatINR(summary.sgstOutput)}</td>
                        <td className="px-4 py-3 text-right text-secondary">
                          {formatINR(summary.eligibleItcSgst)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {formatINR(summary.netSgstPayable)}
                        </td>
                      </tr>
                      <tr className="bg-surface-container-low font-semibold">
                        <td className="px-4 py-3 font-label text-sm text-on-surface">Total</td>
                        <td className="px-4 py-3 text-right">{formatINR(summary.totalOutputTax)}</td>
                        <td className="px-4 py-3 text-right text-secondary">
                          {formatINR(summary.totalEligibleItc)}
                        </td>
                        <td className="px-4 py-3 text-right text-primary">
                          {formatINR(summary.totalNetCashPayable)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'itc' && (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-sm overflow-hidden">
                <div className="px-4 py-3 bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-headline text-base font-semibold text-on-surface">
                      GSTR-2B vs. Purchase Register Reconciliation
                    </h2>
                    <p className="font-body text-xs text-on-surface-variant">
                      Identify and reverse ineligible credits u/s 17(5) before claiming in Table 4(B) of GSTR-3B.
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-surface-container-low border-b border-outline-variant">
                      <tr>
                        <th className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                          Supplier / Invoice
                        </th>
                        <th className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                          Supply Category
                        </th>
                        <th className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant text-right">
                          Total GST
                        </th>
                        <th className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                          ITC Status
                        </th>
                        <th className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant text-right">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {purchases.map((pur) => {
                        const gstAmt = pur.igst + pur.cgst + pur.sgst;
                        const needsReversal = pur.isBlocked17_5 && !pur.reversedByTrainee;
                        return (
                          <tr
                            key={pur.id}
                            className={
                              needsReversal
                                ? 'bg-warning-container/30'
                                : 'hover:bg-surface-container-low'
                            }
                          >
                            <td className="px-4 py-3">
                              <div className="font-mono text-[13px] font-medium text-on-surface">
                                {pur.invoiceNo}
                              </div>
                              <div className="font-body text-xs text-on-surface-variant">
                                {pur.supplierName} · {pur.supplierGstin}
                              </div>
                            </td>
                            <td className="px-4 py-3 font-body text-xs text-on-surface">
                              {pur.category}
                            </td>
                            <td className="px-4 py-3 font-mono text-[13px] text-right tabular-nums">
                              {formatINR(gstAmt)}
                            </td>
                            <td className="px-4 py-3">
                              {pur.isBlocked17_5 ? (
                                pur.reversedByTrainee ? (
                                  <StatusBadge variant="success">Reversed u/s 17(5)</StatusBadge>
                                ) : (
                                  <StatusBadge variant="warning">Blocked u/s 17(5)</StatusBadge>
                                )
                              ) : (
                                <StatusBadge variant="success">Matched in 2B</StatusBadge>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {pur.isBlocked17_5 && (
                                <button
                                  type="button"
                                  onClick={() => onToggleReversePurchase(pur.id)}
                                  className={`px-3 py-1 rounded-xs font-label text-xs font-semibold whitespace-nowrap ${
                                    pur.reversedByTrainee
                                      ? 'border border-outline-variant bg-surface-container-lowest text-on-surface'
                                      : 'bg-primary text-on-primary hover:bg-primary-container'
                                  }`}
                                >
                                  {pur.reversedByTrainee ? 'Undo Reversal' : 'Reverse u/s 17(5)'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'eway' && (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-5 flex flex-col gap-4">
                <div className="border-b border-outline-variant pb-3">
                  <h2 className="font-headline text-base font-semibold text-on-surface">
                    E-Way Bill Part-A &amp; Part-B Generator
                  </h2>
                  <p className="font-body text-xs text-on-surface-variant">
                    Consignments exceeding ₹50,000 require a valid 12-digit EWB, Transporter ID, and Vehicle No. before dispatch.
                  </p>
                </div>

                <form onSubmit={handleGenerateEwb} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1 sm:col-span-2">
                    <span className="font-label text-xs font-semibold text-on-surface-variant">
                      Select Outward Supply Invoice (Table 4A)
                    </span>
                    <select
                      value={ewbInvoiceId}
                      onChange={(e) => setEwbInvoiceId(e.target.value)}
                      className="px-3 py-2 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs text-on-surface"
                    >
                      {invoices.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.invoiceNo} — {inv.recipientName} ({formatINR(inv.taxableValue)})
                          {inv.ewayBillNo ? ` [EWB: ${inv.ewayBillNo}]` : ' [No EWB]'}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-xs font-semibold text-on-surface-variant">
                      Transporter GSTIN / ID
                    </span>
                    <input
                      type="text"
                      required
                      value={ewbTransporter}
                      onChange={(e) => setEwbTransporter(e.target.value)}
                      className="px-3 py-2 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs uppercase"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-xs font-semibold text-on-surface-variant">
                      Vehicle Number (Part-B)
                    </span>
                    <input
                      type="text"
                      required
                      value={ewbVehicle}
                      onChange={(e) => setEwbVehicle(e.target.value)}
                      className="px-3 py-2 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs uppercase"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-xs font-semibold text-on-surface-variant">
                      Approximate Distance (km)
                    </span>
                    <input
                      type="number"
                      min={1}
                      required
                      value={ewbDistance}
                      onChange={(e) => setEwbDistance(e.target.value)}
                      className="px-3 py-2 rounded-xs border border-outline-variant bg-surface-container-lowest font-mono text-xs tabular-nums"
                    />
                  </label>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full px-4 py-2 rounded-xs bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-container transition-colors duration-100"
                    >
                      Generate 12-Digit E-Way Bill
                    </button>
                  </div>
                </form>

                {selectedEwbInvoice && (
                  <div className="p-3 rounded-xs bg-surface-container-low border border-outline-variant flex flex-wrap items-center justify-between gap-3">
                    <div className="font-body text-xs text-on-surface-variant">
                      Active Invoice:{' '}
                      <strong className="font-mono text-on-surface">
                        {selectedEwbInvoice.invoiceNo}
                      </strong>{' '}
                      · Taxable {formatINR(selectedEwbInvoice.taxableValue)}
                    </div>
                    <div className="font-mono text-xs font-semibold text-secondary">
                      {selectedEwbInvoice.ewayBillNo
                        ? `EWB #${selectedEwbInvoice.ewayBillNo}`
                        : 'Pending Generation'}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right 4 Cols: Automated Evaluator */}
          <aside
            aria-label="Automated error diagnostics"
            className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 className="font-headline text-base font-semibold text-on-surface">
                Automated Evaluator
              </h2>
              <StatusBadge
                variant={
                  summary.diagnostics.length === 0 ? 'success' : 'error'
                }
                showIcon={false}
              >
                {summary.diagnostics.length}
              </StatusBadge>
            </div>

            <div className="flex flex-col gap-3">
              {summary.diagnostics.length === 0 ? (
                <div className="p-3 rounded-xs bg-secondary-container/40 border border-secondary/30 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="font-body text-xs text-on-surface">
                    All GSTR-1 outward invoices, Place of Supply rules, E-Way Bills, and Sec 17(5) ITC checks passed.
                  </p>
                </div>
              ) : (
                summary.diagnostics.map((flag) => {
                  const isError = flag.severity === 'error';
                  return (
                    <div
                      key={flag.id}
                      className={`p-3 rounded-xs border flex flex-col gap-1.5 ${
                        isError
                          ? 'bg-error-container/40 border-error/30'
                          : 'bg-warning-container/60 border-warning/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-xs font-medium ${
                            isError ? 'text-error' : 'text-warning'
                          }`}
                        >
                          {isError ? (
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {flag.code}
                        </span>
                        <span
                          className={`font-label text-[11px] font-semibold ${
                            isError ? 'text-error' : 'text-warning'
                          }`}
                        >
                          {flag.category}
                        </span>
                      </div>
                      <p className="font-body text-xs text-on-surface">{flag.message}</p>
                      <button
                        type="button"
                        onClick={() => {
                          if (flag.code.startsWith('ERR-ITC')) {
                            setActiveTab('itc');
                          } else if (flag.code.startsWith('ERR-EWB')) {
                            if (flag.recordId) setEwbInvoiceId(flag.recordId);
                            setActiveTab('eway');
                          } else {
                            setActiveTab('gstr1');
                            setStatusFilter('errors');
                          }
                        }}
                        className="self-start font-label text-xs font-semibold text-primary hover:underline"
                      >
                        Inspect &amp; Fix →
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <button
              type="button"
              onClick={handleRunValidation}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xs bg-secondary text-on-secondary font-label text-[13px] font-semibold hover:bg-tertiary transition-colors duration-100"
            >
              <FileCheck2 className="w-4 h-4" aria-hidden="true" />
              <span>Re-run Error Check</span>
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
};
