export type ModuleId =
  | 'dashboard'
  | 'gst'
  | 'itr'
  | 'tds'
  | 'pf'
  | 'esi'
  | 'reports';

export interface SandboxCompany {
  id: string;
  name: string;
  industry: string;
  state: string;
  stateCode: string;
  gstin: string;
  tan: string;
  pan: string;
  employeeCount: number;
  pfApplicable: boolean;
  esiApplicable: boolean;
  pfCode: string;
  esiCode: string;
  applicabilityLabel: string;
}

export interface MasterEmployee {
  id: string;
  companyId: string;
  name: string;
  designation: string;
  pan: string;
  uan: string;
  esicNo: string;
  grossMonthly: number;
  basicDaMonthly: number;
  tdsSection: string;
}

export type SupplyTaxType = 'IGST' | 'CGST+SGST';

export interface GstInvoice {
  id: string;
  invoiceNo: string;
  date: string;
  recipientName: string;
  recipientGstin: string;
  hsn: string;
  goodsDescription: string;
  taxableValue: number;
  gstRate: number;
  supplyType: SupplyTaxType;
  ewayBillNo: string;
  transporterId?: string;
  vehicleNo?: string;
  distanceKm?: number;
  requiresEwayBill: boolean;
}

export interface GstPurchaseEntry {
  id: string;
  invoiceNo: string;
  date: string;
  supplierName: string;
  supplierGstin: string;
  category: string;
  taxableValue: number;
  igst: number;
  cgst: number;
  sgst: number;
  inGstr2B: boolean;
  claimedInBooks: boolean;
  isBlocked17_5: boolean;
  reversedByTrainee: boolean;
}

export type TaxRegime = 'old' | 'new';

export interface ItrAssesseeDraft {
  caseId: string;
  assesseeName: string;
  pan: string;
  assessmentYear: string;
  selectedRegime: TaxRegime;
  grossSalary: number;
  housePropertyInterestClaimed: number;
  otherSourcesIncome: number;
  deduction80C: number;
  deduction80D: number;
  deduction80CCD1B: number;
  tdsEmployer192: number;
  tdsBank194A: number;
  aisSynced: boolean;
  jsonValidated: boolean;
}

export interface TdsEntry {
  id: string;
  deducteeName: string;
  pan: string;
  section: '194C' | '194J' | '194I' | '192';
  deducteeType: 'Individual' | 'Company';
  paymentDate: string;
  grossAmount: number;
  appliedRate: number;
  tdsDeducted: number;
  challanNo: string;
  challanDeposited: boolean;
}

export interface PfEmployeeRow {
  id: string;
  empCode: string;
  name: string;
  uan: string;
  grossWages: number;
  epfWages: number;
  epsWages: number;
  ncpDays: number;
  epfEmployee12: number;
  epsEmployer833: number;
  epfEmployerDiff: number;
}

export interface EsiEmployeeRow {
  id: string;
  empCode: string;
  name: string;
  ipNumber: string;
  grossWages: number;
  workingDays: number;
  includedInReturn: boolean;
  employeeContrib: number;
  employerContrib: number;
}

export interface DiagnosticFlag {
  id: string;
  code: string;
  module: ModuleId;
  severity: 'error' | 'warning' | 'pass';
  category: string;
  title: string;
  message: string;
  recordId?: string;
}

export interface SandboxState {
  activeCompanyId: string;
  invoices: GstInvoice[];
  purchases: GstPurchaseEntry[];
  gstr3bFiledArn: string | null;
  itrDraft: ItrAssesseeDraft;
  tdsEntries: TdsEntry[];
  tds26qValidated: boolean;
  pfRows: PfEmployeeRow[];
  pfEcrValidated: boolean;
  esiRows: EsiEmployeeRow[];
  esiValidated: boolean;
}
