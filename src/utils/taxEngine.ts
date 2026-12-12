import {
  DiagnosticFlag,
  EsiEmployeeRow,
  GstInvoice,
  GstPurchaseEntry,
  ItrAssesseeDraft,
  PfEmployeeRow,
  SandboxCompany,
  SandboxState,
  TdsEntry,
} from '../types';
import { getStateNameFromGstin, isValidGstin, isValidPan, isValidUan } from './formatters';

export interface GstComputationSummary {
  totalTaxable: number;
  igstOutput: number;
  cgstOutput: number;
  sgstOutput: number;
  totalOutputTax: number;
  eligibleItcIgst: number;
  eligibleItcCgst: number;
  eligibleItcSgst: number;
  totalEligibleItc: number;
  blockedItcTotal: number;
  netIgstPayable: number;
  netCgstPayable: number;
  netSgstPayable: number;
  totalNetCashPayable: number;
  diagnostics: DiagnosticFlag[];
  invoiceErrors: Record<string, string>;
}

export function evaluateGst(
  company: SandboxCompany,
  invoices: GstInvoice[],
  purchases: GstPurchaseEntry[],
): GstComputationSummary {
  const supplierState = company.gstin.slice(0, 2);
  let totalTaxable = 0;
  let igstOutput = 0;
  let cgstOutput = 0;
  let sgstOutput = 0;
  const diagnostics: DiagnosticFlag[] = [];
  const invoiceErrors: Record<string, string> = {};

  for (const inv of invoices) {
    totalTaxable += inv.taxableValue;
    const tax = Math.round((inv.taxableValue * inv.gstRate) / 100);
    if (inv.supplyType === 'IGST') {
      igstOutput += tax;
    } else {
      cgstOutput += Math.round(tax / 2);
      sgstOutput += tax - Math.round(tax / 2);
    }

    if (!isValidGstin(inv.recipientGstin)) {
      const msg = `${inv.invoiceNo}: Invalid 15-character GSTIN "${inv.recipientGstin}".`;
      invoiceErrors[inv.id] = msg;
      diagnostics.push({
        id: `gstin-${inv.id}`,
        code: 'ERR-GST-101',
        module: 'gst',
        severity: 'error',
        category: 'GSTIN Format',
        title: inv.invoiceNo,
        message: msg,
        recordId: inv.id,
      });
      continue;
    }

    const recipientState = inv.recipientGstin.slice(0, 2);
    const isInterState = recipientState !== supplierState;

    if (isInterState && inv.supplyType !== 'IGST') {
      const msg = `${inv.invoiceNo}: Recipient GSTIN starts with ${recipientState} (${getStateNameFromGstin(inv.recipientGstin)}). Interstate supply from ${getStateNameFromGstin(company.gstin)} (${supplierState}) requires IGST ${inv.gstRate}%, not CGST+SGST.`;
      invoiceErrors[inv.id] = msg;
      diagnostics.push({
        id: `pos-${inv.id}`,
        code: 'ERR-GST-104',
        module: 'gst',
        severity: 'error',
        category: 'Place of Supply',
        title: inv.invoiceNo,
        message: msg,
        recordId: inv.id,
      });
    } else if (!isInterState && inv.supplyType === 'IGST') {
      const msg = `${inv.invoiceNo}: Recipient GSTIN (${recipientState}) matches supplier state (${supplierState}). Intrastate supply requires CGST+SGST.`;
      invoiceErrors[inv.id] = msg;
      diagnostics.push({
        id: `pos-${inv.id}`,
        code: 'ERR-GST-105',
        module: 'gst',
        severity: 'error',
        category: 'Place of Supply',
        title: inv.invoiceNo,
        message: msg,
        recordId: inv.id,
      });
    }

    if (inv.taxableValue > 50000 && !inv.ewayBillNo.trim()) {
      const msg = `${inv.invoiceNo}: Consignment exceeds ₹50,000.00 threshold and requires a generated E-Way Bill before dispatch.`;
      invoiceErrors[inv.id] = invoiceErrors[inv.id] || msg;
      diagnostics.push({
        id: `ewb-${inv.id}`,
        code: 'ERR-EWB-301',
        module: 'gst',
        severity: 'warning',
        category: 'E-Way Bill',
        title: inv.invoiceNo,
        message: msg,
        recordId: inv.id,
      });
    }
  }

  let eligibleItcIgst = 0;
  let eligibleItcCgst = 0;
  let eligibleItcSgst = 0;
  let blockedItcTotal = 0;

  for (const pur of purchases) {
    const entryTax = pur.igst + pur.cgst + pur.sgst;
    if (pur.isBlocked17_5) {
      blockedItcTotal += entryTax;
      if (!pur.reversedByTrainee) {
        diagnostics.push({
          id: `itc-${pur.id}`,
          code: 'ERR-ITC-208',
          module: 'gst',
          severity: 'warning',
          category: 'Sec 17(5) Blocked',
          title: pur.invoiceNo,
          message: `${pur.invoiceNo}: ${pur.category} (₹${entryTax.toLocaleString('en-IN')} GST) is ineligible for Input Tax Credit under Section 17(5)(ab). Mark for reversal.`,
          recordId: pur.id,
        });
      }
      continue;
    }

    if (pur.inGstr2B && pur.claimedInBooks) {
      eligibleItcIgst += pur.igst;
      eligibleItcCgst += pur.cgst;
      eligibleItcSgst += pur.sgst;
    }
  }

  // Electronic Credit Ledger offset rules (Sec 49(5)):
  // 1. IGST ITC sets off IGST first, then CGST, then SGST.
  let remIgstItc = eligibleItcIgst;
  const igstPaidByIgst = Math.min(igstOutput, remIgstItc);
  remIgstItc -= igstPaidByIgst;
  let netIgstPayable = igstOutput - igstPaidByIgst;

  const cgstPaidByIgst = Math.min(cgstOutput, remIgstItc);
  remIgstItc -= cgstPaidByIgst;
  let remCgstOutput = cgstOutput - cgstPaidByIgst;

  const sgstPaidByIgst = Math.min(sgstOutput, remIgstItc);
  remIgstItc -= sgstPaidByIgst;
  let remSgstOutput = sgstOutput - sgstPaidByIgst;

  // 2. CGST ITC offsets CGST, then IGST (if any remaining)
  const cgstPaidByCgst = Math.min(remCgstOutput, eligibleItcCgst);
  remCgstOutput -= cgstPaidByCgst;
  const remCgstItc = eligibleItcCgst - cgstPaidByCgst;
  const igstPaidByCgst = Math.min(netIgstPayable, remCgstItc);
  netIgstPayable -= igstPaidByCgst;

  // 3. SGST ITC offsets SGST, then IGST
  const sgstPaidBySgst = Math.min(remSgstOutput, eligibleItcSgst);
  remSgstOutput -= sgstPaidBySgst;
  const remSgstItc = eligibleItcSgst - sgstPaidBySgst;
  const igstPaidBySgst = Math.min(netIgstPayable, remSgstItc);
  netIgstPayable -= igstPaidBySgst;

  const totalOutputTax = igstOutput + cgstOutput + sgstOutput;
  const totalEligibleItc = eligibleItcIgst + eligibleItcCgst + eligibleItcSgst;
  const totalNetCashPayable = netIgstPayable + remCgstOutput + remSgstOutput;

  return {
    totalTaxable,
    igstOutput,
    cgstOutput,
    sgstOutput,
    totalOutputTax,
    eligibleItcIgst,
    eligibleItcCgst,
    eligibleItcSgst,
    totalEligibleItc,
    blockedItcTotal,
    netIgstPayable,
    netCgstPayable: remCgstOutput,
    netSgstPayable: remSgstOutput,
    totalNetCashPayable,
    diagnostics,
    invoiceErrors,
  };
}

export interface RegimeBreakdown {
  grossSalary: number;
  standardDeduction: number;
  housePropertyDeduction: number;
  otherSources: number;
  chapterViaTotal: number;
  netTaxableIncome: number;
  slabTax: number;
  rebate87A: number;
  cess4: number;
  totalTax: number;
  slabs: Array<{ label: string; rate: string; amount: number }>;
}

export interface ItrEvaluationSummary {
  oldRegime: RegimeBreakdown;
  newRegime: RegimeBreakdown;
  beneficialRegime: 'old' | 'new';
  savingsAmount: number;
  activeRegimeTax: number;
  totalTdsCredits: number;
  netPayableOrRefund: number; // positive = payable, negative = refund
  diagnostics: DiagnosticFlag[];
}

function computeOldRegimeTax(draft: ItrAssesseeDraft): RegimeBreakdown {
  const standardDeduction = Math.min(50000, draft.grossSalary);
  const housePropertyDeduction = Math.min(200000, Math.max(0, draft.housePropertyInterestClaimed));
  const capped80C = Math.min(150000, Math.max(0, draft.deduction80C));
  const capped80D = Math.min(50000, Math.max(0, draft.deduction80D));
  const capped80CCD1B = Math.min(50000, Math.max(0, draft.deduction80CCD1B));
  const chapterViaTotal = capped80C + capped80D + capped80CCD1B;

  const netTaxableIncome = Math.max(
    0,
    draft.grossSalary -
      standardDeduction -
      housePropertyDeduction +
      draft.otherSourcesIncome -
      chapterViaTotal,
  );

  const slabs: Array<{ label: string; rate: string; amount: number }> = [];
  let slabTax = 0;

  const s1 = Math.min(netTaxableIncome, 250000);
  slabs.push({ label: 'Up to ₹2,50,000', rate: '0%', amount: 0 });

  if (netTaxableIncome > 250000) {
    const taxable = Math.min(netTaxableIncome, 500000) - 250000;
    const t = Math.round(taxable * 0.05);
    slabTax += t;
    slabs.push({ label: '₹2,50,001 – ₹5,00,000', rate: '5%', amount: t });
  }
  if (netTaxableIncome > 500000) {
    const taxable = Math.min(netTaxableIncome, 1000000) - 500000;
    const t = Math.round(taxable * 0.2);
    slabTax += t;
    slabs.push({ label: '₹5,00,001 – ₹10,00,000', rate: '20%', amount: t });
  }
  if (netTaxableIncome > 1000000) {
    const taxable = netTaxableIncome - 1000000;
    const t = Math.round(taxable * 0.3);
    slabTax += t;
    slabs.push({ label: 'Above ₹10,00,000', rate: '30%', amount: t });
  }
  void s1;

  const rebate87A = netTaxableIncome <= 500000 ? Math.min(12500, slabTax) : 0;
  const taxAfterRebate = Math.max(0, slabTax - rebate87A);
  const cess4 = Math.round(taxAfterRebate * 0.04);
  const totalTax = taxAfterRebate + cess4;

  return {
    grossSalary: draft.grossSalary,
    standardDeduction,
    housePropertyDeduction,
    otherSources: draft.otherSourcesIncome,
    chapterViaTotal,
    netTaxableIncome,
    slabTax,
    rebate87A,
    cess4,
    totalTax,
    slabs,
  };
}

function computeNewRegimeTax(draft: ItrAssesseeDraft): RegimeBreakdown {
  const standardDeduction = Math.min(75000, draft.grossSalary);
  const netTaxableIncome = Math.max(
    0,
    draft.grossSalary - standardDeduction + draft.otherSourcesIncome,
  );

  // Finance Act 2025 (AY 2026-27) Sec 115BAC Slabs
  const slabs: Array<{ label: string; rate: string; amount: number }> = [];
  let slabTax = 0;

  slabs.push({ label: 'Up to ₹4,00,000', rate: '0%', amount: 0 });
  const brackets: Array<[number, number, number, string]> = [
    [400000, 800000, 0.05, '₹4,00,001 – ₹8,00,000'],
    [800000, 1200000, 0.1, '₹8,00,001 – ₹12,00,000'],
    [1200000, 1600000, 0.15, '₹12,00,001 – ₹16,00,000'],
    [1600000, 2000000, 0.2, '₹16,00,001 – ₹20,00,000'],
    [2000000, 2400000, 0.25, '₹20,00,001 – ₹24,00,000'],
    [2400000, Infinity, 0.3, 'Above ₹24,00,000'],
  ];

  for (const [low, high, rate, label] of brackets) {
    if (netTaxableIncome > low) {
      const taxable = Math.min(netTaxableIncome, high) - low;
      const t = Math.round(taxable * rate);
      slabTax += t;
      slabs.push({ label, rate: `${Math.round(rate * 100)}%`, amount: t });
    }
  }

  // Sec 87A Rebate under 115BAC for AY 2026-27 up to ₹12,00,000 taxable income
  const rebate87A = netTaxableIncome <= 1200000 ? Math.min(60000, slabTax) : 0;
  const taxAfterRebate = Math.max(0, slabTax - rebate87A);
  const cess4 = Math.round(taxAfterRebate * 0.04);
  const totalTax = taxAfterRebate + cess4;

  return {
    grossSalary: draft.grossSalary,
    standardDeduction,
    housePropertyDeduction: 0,
    otherSources: draft.otherSourcesIncome,
    chapterViaTotal: 0,
    netTaxableIncome,
    slabTax,
    rebate87A,
    cess4,
    totalTax,
    slabs,
  };
}

export function evaluateItr(draft: ItrAssesseeDraft): ItrEvaluationSummary {
  const oldRegime = computeOldRegimeTax(draft);
  const newRegime = computeNewRegimeTax(draft);
  const beneficialRegime: 'old' | 'new' =
    newRegime.totalTax <= oldRegime.totalTax ? 'new' : 'old';
  const savingsAmount = Math.abs(oldRegime.totalTax - newRegime.totalTax);

  const activeRegimeTax =
    draft.selectedRegime === 'new' ? newRegime.totalTax : oldRegime.totalTax;
  const totalTdsCredits = draft.tdsEmployer192 + (draft.aisSynced ? draft.tdsBank194A : 0);
  const netPayableOrRefund = activeRegimeTax - totalTdsCredits;

  const diagnostics: DiagnosticFlag[] = [];

  if (draft.selectedRegime === 'new' && draft.housePropertyInterestClaimed > 0) {
    diagnostics.push({
      id: 'itr-24b',
      code: 'ERR-ITR-09',
      module: 'itr',
      severity: 'warning',
      category: 'Sec 24(b)',
      title: 'Disallowed Housing Loss',
      message: `Trainee draft retains ₹${draft.housePropertyInterestClaimed.toLocaleString('en-IN')} housing loan interest claim under New Regime. Self-occupied loss is disallowed u/s 115BAC(2) — clear claim to ₹0 or switch regime.`,
    });
  }

  if (draft.selectedRegime !== beneficialRegime && savingsAmount > 0) {
    diagnostics.push({
      id: 'itr-regime-opt',
      code: 'WARN-REG-12',
      module: 'itr',
      severity: 'warning',
      category: 'Tax Optimization',
      title: 'Sub-optimal Regime Selected',
      message: `${beneficialRegime === 'new' ? 'New Regime (115BAC)' : 'Old Regime'} saves ₹${savingsAmount.toLocaleString('en-IN')} compared to current selection.`,
    });
  }

  if (draft.deduction80C > 150000) {
    diagnostics.push({
      id: 'itr-80c-cap',
      code: 'ERR-ITR-80C',
      module: 'itr',
      severity: 'error',
      category: 'Sec 80C Limit',
      title: 'Chapter VI-A Cap Exceeded',
      message: `Section 80C deduction claimed (₹${draft.deduction80C.toLocaleString('en-IN')}) exceeds the ₹1,50,000 statutory ceiling.`,
    });
  }

  if (draft.aisSynced) {
    diagnostics.push({
      id: 'itr-26as-ok',
      code: 'CHK-26AS-OK',
      module: 'itr',
      severity: 'pass',
      category: 'Verified',
      title: '26AS / AIS Match',
      message: `TDS u/s 192 (₹${draft.tdsEmployer192.toLocaleString('en-IN')}) and 194A (₹${draft.tdsBank194A.toLocaleString('en-IN')}) match Form 26AS & AIS statement.`,
    });
  }

  return {
    oldRegime,
    newRegime,
    beneficialRegime,
    savingsAmount,
    activeRegimeTax,
    totalTdsCredits,
    netPayableOrRefund,
    diagnostics,
  };
}

export function getExpectedTdsRate(entry: TdsEntry): number {
  if (!isValidPan(entry.pan)) return 20; // Sec 206AA
  switch (entry.section) {
    case '194C':
      return entry.deducteeType === 'Individual' ? 1 : 2;
    case '194J':
      return 10;
    case '194I':
      return 10;
    case '192':
      return 10;
  }
}

export function evaluateTds(entries: TdsEntry[]): {
  totalGross: number;
  totalDeducted: number;
  totalShortfall: number;
  diagnostics: DiagnosticFlag[];
  rowErrors: Record<string, string>;
} {
  let totalGross = 0;
  let totalDeducted = 0;
  let totalShortfall = 0;
  const diagnostics: DiagnosticFlag[] = [];
  const rowErrors: Record<string, string> = {};

  for (const e of entries) {
    totalGross += e.grossAmount;
    totalDeducted += e.tdsDeducted;
    const expectedRate = getExpectedTdsRate(e);
    const expectedTds = Math.round((e.grossAmount * expectedRate) / 100);

    if (!isValidPan(e.pan)) {
      const msg = `${e.deducteeName}: Missing/invalid PAN requires 20% deduction u/s 206AA.`;
      rowErrors[e.id] = msg;
      totalShortfall += Math.max(0, expectedTds - e.tdsDeducted);
      diagnostics.push({
        id: `tds-pan-${e.id}`,
        code: 'ERR-TDS-206AA',
        module: 'tds',
        severity: 'error',
        category: 'PAN Missing',
        title: e.deducteeName,
        message: msg,
        recordId: e.id,
      });
    } else if (e.appliedRate !== expectedRate || Math.abs(e.tdsDeducted - expectedTds) > 1) {
      const msg = `${e.deducteeName}: Sec ${e.section} (${e.deducteeType}) requires ${expectedRate}% TDS (₹${expectedTds.toLocaleString('en-IN')}), currently ${e.appliedRate}% (₹${e.tdsDeducted.toLocaleString('en-IN')}).`;
      rowErrors[e.id] = msg;
      totalShortfall += Math.max(0, expectedTds - e.tdsDeducted);
      diagnostics.push({
        id: `tds-rate-${e.id}`,
        code: 'ERR-TDS-194',
        module: 'tds',
        severity: 'error',
        category: `Sec ${e.section} Rate`,
        title: e.deducteeName,
        message: msg,
        recordId: e.id,
      });
    }

    if (!e.challanDeposited) {
      diagnostics.push({
        id: `tds-ch-${e.id}`,
        code: 'WARN-TDS-281',
        module: 'tds',
        severity: 'warning',
        category: 'Challan 281',
        title: e.challanNo,
        message: `${e.deducteeName}: Challan ${e.challanNo} pending payment before 7th of succeeding month.`,
        recordId: e.id,
      });
    }
  }

  return { totalGross, totalDeducted, totalShortfall, diagnostics, rowErrors };
}

export function evaluatePf(rows: PfEmployeeRow[]): {
  totalEpfEmployee: number;
  totalEpsEmployer: number;
  totalEpfEmployerDiff: number;
  adminCharges: number;
  diagnostics: DiagnosticFlag[];
  rowErrors: Record<string, string>;
} {
  let totalEpfEmployee = 0;
  let totalEpsEmployer = 0;
  let totalEpfEmployerDiff = 0;
  let totalEpfWages = 0;
  const diagnostics: DiagnosticFlag[] = [];
  const rowErrors: Record<string, string> = {};

  for (const r of rows) {
    totalEpfWages += r.epfWages;
    totalEpfEmployee += r.epfEmployee12;
    totalEpsEmployer += r.epsEmployer833;
    totalEpfEmployerDiff += r.epfEmployerDiff;

    if (!isValidUan(r.uan)) {
      const msg = `${r.name}: Invalid 12-digit EPFO UAN.`;
      rowErrors[r.id] = msg;
      diagnostics.push({
        id: `pf-uan-${r.id}`,
        code: 'ERR-EPF-101',
        module: 'pf',
        severity: 'error',
        category: 'UAN Invalid',
        title: r.name,
        message: msg,
        recordId: r.id,
      });
    }

    if (r.epsWages > 15000 || r.epsEmployer833 > 1250) {
      const msg = `${r.name}: EPS wage ceiling is capped at ₹15,000.00 (max EPS 8.33% = ₹1,250.00). Excess employer contribution goes to EPF A/c 1.`;
      rowErrors[r.id] = msg;
      diagnostics.push({
        id: `pf-cap-${r.id}`,
        code: 'ERR-EPF-15K',
        module: 'pf',
        severity: 'error',
        category: 'EPS Ceiling',
        title: r.name,
        message: msg,
        recordId: r.id,
      });
    }
  }

  const adminCharges = Math.max(500, Math.round(totalEpfWages * 0.005));

  return {
    totalEpfEmployee,
    totalEpsEmployer,
    totalEpfEmployerDiff,
    adminCharges,
    diagnostics,
    rowErrors,
  };
}

export function evaluateEsi(rows: EsiEmployeeRow[]): {
  eligibleCount: number;
  totalEmployee: number;
  totalEmployer: number;
  totalPayable: number;
  diagnostics: DiagnosticFlag[];
  rowErrors: Record<string, string>;
} {
  let eligibleCount = 0;
  let totalEmployee = 0;
  let totalEmployer = 0;
  const diagnostics: DiagnosticFlag[] = [];
  const rowErrors: Record<string, string> = {};

  for (const r of rows) {
    if (r.includedInReturn) {
      eligibleCount += 1;
      totalEmployee += r.employeeContrib;
      totalEmployer += r.employerContrib;

      if (r.grossWages > 21000) {
        const msg = `${r.name}: Gross monthly wage ₹${r.grossWages.toLocaleString('en-IN')} exceeds ₹21,000.00 ESIC statutory wage ceiling. Exclude from monthly ECR.`;
        rowErrors[r.id] = msg;
        diagnostics.push({
          id: `esi-cap-${r.id}`,
          code: 'ERR-ESI-21K',
          module: 'esi',
          severity: 'error',
          category: 'Wage Ceiling',
          title: r.name,
          message: msg,
          recordId: r.id,
        });
      }
    }
  }

  return {
    eligibleCount,
    totalEmployee,
    totalEmployer,
    totalPayable: totalEmployee + totalEmployer,
    diagnostics,
    rowErrors,
  };
}

export interface OverallEvaluation {
  accuracyPercent: number;
  passedChecks: number;
  totalChecks: number;
  totalFlaggedErrors: number;
  gstScore: number;
  itrScore: number;
  payrollScore: number;
  allFlags: DiagnosticFlag[];
}

export function evaluateOverall(
  company: SandboxCompany,
  state: SandboxState,
): OverallEvaluation {
  const gst = evaluateGst(company, state.invoices, state.purchases);
  const itr = evaluateItr(state.itrDraft);
  const tds = evaluateTds(state.tdsEntries);
  const pf = evaluatePf(state.pfRows);
  const esi = evaluateEsi(state.esiRows);

  const gstIssues = gst.diagnostics.filter((d) => d.severity !== 'pass');
  const itrIssues = itr.diagnostics.filter((d) => d.severity !== 'pass');
  const tdsIssues = tds.diagnostics.filter((d) => d.severity !== 'pass');
  const pfIssues = pf.diagnostics.filter((d) => d.severity !== 'pass');
  const esiIssues = esi.diagnostics.filter((d) => d.severity !== 'pass');

  const totalChecks = 19;
  const activeIssuesCount =
    gstIssues.length +
    itrIssues.length +
    tdsIssues.length +
    pfIssues.length +
    esiIssues.length;

  const passedChecks = Math.max(0, totalChecks - activeIssuesCount);
  const accuracyPercent = Number(((passedChecks / totalChecks) * 100).toFixed(1));

  const gstScore = Math.max(40, 100 - gstIssues.length * 8);
  const itrScore = Math.max(40, 100 - itrIssues.length * 9);
  const payrollScore = Math.max(
    40,
    100 - (tdsIssues.length + pfIssues.length + esiIssues.length) * 10,
  );

  return {
    accuracyPercent,
    passedChecks,
    totalChecks,
    totalFlaggedErrors: activeIssuesCount,
    gstScore,
    itrScore,
    payrollScore,
    allFlags: [
      ...gst.diagnostics,
      ...itr.diagnostics,
      ...tds.diagnostics,
      ...pf.diagnostics,
      ...esi.diagnostics,
    ],
  };
}
