// UK Tax Calculation Utility
// Supports multiple tax years with accurate Income Tax and National Insurance calculations

export interface TaxYearConfig {
  year: string; // e.g., "2024-25"
  startDate: Date;
  endDate: Date;
  personalAllowance: number;
  personalAllowanceTaperThreshold: number; // Income above which PA starts reducing
  basicRateThreshold: number;
  higherRateThreshold: number;
  additionalRateThreshold: number;
  basicRate: number;
  higherRate: number;
  additionalRate: number;
  // National Insurance Class 4 (self-employed)
  niLowerProfitsLimit: number;
  niUpperProfitsLimit: number;
  niMainRate: number; // Rate between lower and upper limits
  niAdditionalRate: number; // Rate above upper limit
  // Class 2 NI (fixed weekly amount if above threshold)
  class2WeeklyRate: number;
  class2Threshold: number;
}

// Tax year configurations - UK tax years run April 6 to April 5
const TAX_YEARS: Record<string, TaxYearConfig> = {
  "2025-26": {
    year: "2025-26",
    startDate: new Date("2025-04-06"),
    endDate: new Date("2026-04-05"),
    personalAllowance: 12570,
    personalAllowanceTaperThreshold: 100000,
    basicRateThreshold: 37700,
    higherRateThreshold: 125140,
    additionalRateThreshold: 125140,
    basicRate: 0.20,
    higherRate: 0.40,
    additionalRate: 0.45,
    niLowerProfitsLimit: 12570,
    niUpperProfitsLimit: 50270,
    niMainRate: 0.06,
    niAdditionalRate: 0.02,
    class2WeeklyRate: 3.45,
    class2Threshold: 12570,
  },
  "2024-25": {
    year: "2024-25",
    startDate: new Date("2024-04-06"),
    endDate: new Date("2025-04-05"),
    personalAllowance: 12570,
    personalAllowanceTaperThreshold: 100000,
    basicRateThreshold: 37700, // Amount taxed at basic rate (after PA)
    higherRateThreshold: 125140, // Total income threshold
    additionalRateThreshold: 125140,
    basicRate: 0.20,
    higherRate: 0.40,
    additionalRate: 0.45,
    niLowerProfitsLimit: 12570,
    niUpperProfitsLimit: 50270,
    niMainRate: 0.06, // Reduced from 9% in 2024-25
    niAdditionalRate: 0.02,
    class2WeeklyRate: 3.45,
    class2Threshold: 12570,
  },
  "2023-24": {
    year: "2023-24",
    startDate: new Date("2023-04-06"),
    endDate: new Date("2024-04-05"),
    personalAllowance: 12570,
    personalAllowanceTaperThreshold: 100000,
    basicRateThreshold: 37700,
    higherRateThreshold: 125140,
    additionalRateThreshold: 125140,
    basicRate: 0.20,
    higherRate: 0.40,
    additionalRate: 0.45,
    niLowerProfitsLimit: 12570,
    niUpperProfitsLimit: 50270,
    niMainRate: 0.09, // Was 9% in 2023-24
    niAdditionalRate: 0.02,
    class2WeeklyRate: 3.45,
    class2Threshold: 12570,
  },
  "2022-23": {
    year: "2022-23",
    startDate: new Date("2022-04-06"),
    endDate: new Date("2023-04-05"),
    personalAllowance: 12570,
    personalAllowanceTaperThreshold: 100000,
    basicRateThreshold: 37700,
    higherRateThreshold: 150000,
    additionalRateThreshold: 150000,
    basicRate: 0.20,
    higherRate: 0.40,
    additionalRate: 0.45,
    niLowerProfitsLimit: 11908, // Different in 2022-23
    niUpperProfitsLimit: 50270,
    niMainRate: 0.1025, // Average of rates that changed mid-year
    niAdditionalRate: 0.0325,
    class2WeeklyRate: 3.15,
    class2Threshold: 11908,
  },
  "2021-22": {
    year: "2021-22",
    startDate: new Date("2021-04-06"),
    endDate: new Date("2022-04-05"),
    personalAllowance: 12570,
    personalAllowanceTaperThreshold: 100000,
    basicRateThreshold: 37700,
    higherRateThreshold: 150000,
    additionalRateThreshold: 150000,
    basicRate: 0.20,
    higherRate: 0.40,
    additionalRate: 0.45,
    niLowerProfitsLimit: 9568,
    niUpperProfitsLimit: 50270,
    niMainRate: 0.09,
    niAdditionalRate: 0.02,
    class2WeeklyRate: 3.05,
    class2Threshold: 6515,
  },
};

export interface TaxBreakdown {
  taxYear: string;
  grossIncome: number;
  deductibleExpenses: number;
  netIncome: number; // Gross - expenses (taxable profit)
  
  // Personal Allowance
  personalAllowance: number;
  personalAllowanceUsed: number;
  
  // Income Tax breakdown
  taxableIncome: number;
  basicRateTax: number;
  basicRateAmount: number; // Amount taxed at basic rate
  higherRateTax: number;
  higherRateAmount: number;
  additionalRateTax: number;
  additionalRateAmount: number;
  totalIncomeTax: number;
  
  // National Insurance
  class2NI: number;
  class4NI: number;
  totalNI: number;
  
  // Totals
  totalTaxLiability: number;
  effectiveTaxRate: number;
  takeHomePay: number;
  
  // Quarterly estimate
  quarterlyPayment: number;
}

export function getTaxYearConfig(taxYear: string): TaxYearConfig | null {
  return TAX_YEARS[taxYear] || null;
}

export function getAllTaxYears(): string[] {
  return Object.keys(TAX_YEARS).sort().reverse();
}

export function getCurrentTaxYear(): string {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 0-indexed
  const currentDay = now.getDate();
  
  // If before April 6, we're in the previous tax year
  if (currentMonth < 4 || (currentMonth === 4 && currentDay < 6)) {
    return `${currentYear - 1}-${String(currentYear).slice(-2)}`;
  }
  return `${currentYear}-${String(currentYear + 1).slice(-2)}`;
}

export function getTaxYearDateRange(taxYear: string): { start: Date; end: Date } | null {
  const config = TAX_YEARS[taxYear];
  if (!config) {
    // Try to parse the tax year string to generate dates
    const match = taxYear.match(/^(\d{4})-(\d{2})$/);
    if (match) {
      const startYear = parseInt(match[1]);
      return {
        start: new Date(`${startYear}-04-06`),
        end: new Date(`${startYear + 1}-04-05`),
      };
    }
    return null;
  }
  return { start: config.startDate, end: config.endDate };
}

export function isDateInTaxYear(date: Date, taxYear: string): boolean {
  const range = getTaxYearDateRange(taxYear);
  if (!range) return false;
  
  const checkDate = new Date(date);
  return checkDate >= range.start && checkDate <= range.end;
}

function calculatePersonalAllowance(netIncome: number, config: TaxYearConfig): number {
  // Personal allowance reduces by £1 for every £2 earned over £100,000
  if (netIncome <= config.personalAllowanceTaperThreshold) {
    return config.personalAllowance;
  }
  
  const excessIncome = netIncome - config.personalAllowanceTaperThreshold;
  const reduction = Math.floor(excessIncome / 2);
  const adjustedAllowance = Math.max(0, config.personalAllowance - reduction);
  
  return adjustedAllowance;
}

export function calculateUKTax(
  grossIncome: number,
  deductibleExpenses: number,
  taxYear: string
): TaxBreakdown {
  const config = TAX_YEARS[taxYear] || TAX_YEARS[getCurrentTaxYear()];
  const netIncome = Math.max(0, grossIncome - deductibleExpenses);
  
  // Calculate personal allowance (may be reduced for high earners)
  const personalAllowance = calculatePersonalAllowance(netIncome, config);
  const personalAllowanceUsed = Math.min(personalAllowance, netIncome);
  
  // Taxable income after personal allowance
  const taxableIncome = Math.max(0, netIncome - personalAllowance);
  
  // Calculate income tax by band
  let basicRateAmount = 0;
  let higherRateAmount = 0;
  let additionalRateAmount = 0;
  
  if (taxableIncome > 0) {
    // Basic rate band
    basicRateAmount = Math.min(taxableIncome, config.basicRateThreshold);
    
    // Higher rate band (from end of basic rate to additional rate threshold)
    const higherRateStart = config.basicRateThreshold;
    const higherRateEnd = config.additionalRateThreshold - config.personalAllowance;
    if (taxableIncome > higherRateStart) {
      higherRateAmount = Math.min(
        taxableIncome - higherRateStart,
        higherRateEnd - higherRateStart
      );
    }
    
    // Additional rate band
    if (taxableIncome > higherRateEnd) {
      additionalRateAmount = taxableIncome - higherRateEnd;
    }
  }
  
  const basicRateTax = basicRateAmount * config.basicRate;
  const higherRateTax = higherRateAmount * config.higherRate;
  const additionalRateTax = additionalRateAmount * config.additionalRate;
  const totalIncomeTax = basicRateTax + higherRateTax + additionalRateTax;
  
  // Calculate National Insurance Class 4
  let class4NI = 0;
  if (netIncome > config.niLowerProfitsLimit) {
    // Main rate on profits between lower and upper limits
    const mainRateAmount = Math.min(
      netIncome - config.niLowerProfitsLimit,
      config.niUpperProfitsLimit - config.niLowerProfitsLimit
    );
    class4NI += mainRateAmount * config.niMainRate;
    
    // Additional rate on profits above upper limit
    if (netIncome > config.niUpperProfitsLimit) {
      const additionalAmount = netIncome - config.niUpperProfitsLimit;
      class4NI += additionalAmount * config.niAdditionalRate;
    }
  }
  
  // Class 2 NI (weekly flat rate if above threshold)
  let class2NI = 0;
  if (netIncome >= config.class2Threshold) {
    class2NI = config.class2WeeklyRate * 52;
  }
  
  const totalNI = class2NI + class4NI;
  const totalTaxLiability = totalIncomeTax + totalNI;
  const effectiveTaxRate = netIncome > 0 ? (totalTaxLiability / netIncome) * 100 : 0;
  const takeHomePay = netIncome - totalTaxLiability;
  const quarterlyPayment = totalTaxLiability / 4;
  
  return {
    taxYear: config.year,
    grossIncome,
    deductibleExpenses,
    netIncome,
    personalAllowance,
    personalAllowanceUsed,
    taxableIncome,
    basicRateAmount,
    basicRateTax,
    higherRateAmount,
    higherRateTax,
    additionalRateAmount,
    additionalRateTax,
    totalIncomeTax,
    class2NI,
    class4NI,
    totalNI,
    totalTaxLiability,
    effectiveTaxRate,
    takeHomePay,
    quarterlyPayment,
  };
}

// For projecting annual tax from partial year data
export function projectAnnualTax(
  ytdIncome: number,
  ytdExpenses: number,
  taxYear: string,
  asOfDate: Date = new Date()
): TaxBreakdown & { projectedAnnualIncome: number; projectedAnnualExpenses: number; daysElapsed: number; daysInYear: number } {
  const range = getTaxYearDateRange(taxYear);
  if (!range) {
    throw new Error(`Invalid tax year: ${taxYear}`);
  }
  
  const daysInYear = Math.ceil((range.end.getTime() - range.start.getTime()) / (1000 * 60 * 60 * 24));
  const daysElapsed = Math.max(1, Math.ceil((asOfDate.getTime() - range.start.getTime()) / (1000 * 60 * 60 * 24)));
  
  // Project annual figures based on current rate
  const projectionFactor = daysInYear / Math.min(daysElapsed, daysInYear);
  const projectedAnnualIncome = ytdIncome * projectionFactor;
  const projectedAnnualExpenses = ytdExpenses * projectionFactor;
  
  const breakdown = calculateUKTax(projectedAnnualIncome, projectedAnnualExpenses, taxYear);
  
  return {
    ...breakdown,
    projectedAnnualIncome,
    projectedAnnualExpenses,
    daysElapsed,
    daysInYear,
  };
}
