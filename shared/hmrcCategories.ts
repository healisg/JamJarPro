// HMRC Self-Employment category constants for Making Tax Digital (MTD).
// NOTE: Verify these bucket keys against the HMRC Developer Hub
// "Self Employment Business (MTD)" API schema before Item 5 (MTD Submission).
// They are stored as plain text in `transactions.category` so updates are non-breaking.

export const HMRC_INCOME_CATEGORIES = [
  "turnover",
  "other_income",
] as const;

export const HMRC_EXPENSE_CATEGORIES = [
  "cost_of_goods",
  "payments_to_subcontractors",
  "wages_staff",
  "car_van_travel",
  "premises_running",
  "repairs_maintenance",
  "admin_costs",
  "advertising",
  "business_entertainment",
  "interest_on_loans",
  "financial_charges",
  "bad_debt",
  "professional_fees",
  "depreciation",
  "other_expenses",
] as const;

export const HMRC_CATEGORIES = [
  ...HMRC_INCOME_CATEGORIES,
  ...HMRC_EXPENSE_CATEGORIES,
] as const;

export type HmrcCategory = (typeof HMRC_CATEGORIES)[number];

export const HMRC_CATEGORY_LABELS: Record<HmrcCategory, string> = {
  turnover: "Turnover",
  other_income: "Other Income",
  cost_of_goods: "Cost of Goods Sold",
  payments_to_subcontractors: "Payments to Subcontractors",
  wages_staff: "Wages & Staff",
  car_van_travel: "Car, Van & Travel",
  premises_running: "Premises Running Costs",
  repairs_maintenance: "Repairs & Maintenance",
  admin_costs: "Admin Costs",
  advertising: "Advertising & Marketing",
  business_entertainment: "Business Entertainment",
  interest_on_loans: "Interest on Loans",
  financial_charges: "Financial Charges",
  bad_debt: "Bad Debt",
  professional_fees: "Professional Fees",
  depreciation: "Depreciation",
  other_expenses: "Other Expenses",
};

// Which categories belong to which direction
export const INCOME_CATEGORY_SET = new Set<string>(HMRC_INCOME_CATEGORIES);
export const EXPENSE_CATEGORY_SET = new Set<string>(HMRC_EXPENSE_CATEGORIES);

// Mapping from the old expenseCategoryEnum values → HMRC buckets.
// needsReview = true rows are migrated but listed in the backfill reconciliation
// report for manual verification — they are never silently discarded.
export type CategoryMapResult = {
  hmrcCategory: HmrcCategory;
  needsReview: boolean;
  reviewReason?: string;
};

export const EXPENSE_CATEGORY_MAP: Record<string, CategoryMapResult> = {
  travel: {
    hmrcCategory: "car_van_travel",
    needsReview: false,
  },
  transportation: {
    hmrcCategory: "car_van_travel",
    needsReview: false,
  },
  marketing: {
    hmrcCategory: "advertising",
    needsReview: false,
  },
  merchandise: {
    hmrcCategory: "cost_of_goods",
    needsReview: false,
  },
  equipment: {
    hmrcCategory: "repairs_maintenance",
    needsReview: true,
    reviewReason:
      "Could be capital expenditure (depreciation) rather than revenue expense — verify each item",
  },
  lodging: {
    hmrcCategory: "other_expenses",
    needsReview: true,
    reviewReason:
      "Business accommodation: confirm it qualifies under HMRC away-from-home rules",
  },
  food: {
    hmrcCategory: "business_entertainment",
    needsReview: true,
    reviewReason:
      "Food only allowable when away from home on a business trip — verify each item",
  },
  other: {
    hmrcCategory: "other_expenses",
    needsReview: true,
    reviewReason:
      "Unclassified — assign the correct HMRC category manually for each row",
  },
};
