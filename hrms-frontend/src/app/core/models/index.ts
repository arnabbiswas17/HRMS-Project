// ── Auth ─────────────────────────────────────────────────
export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  username: string;
  email: string;
  role: string;
  expiresAt: string;
}

export interface CurrentUser {
  id: string;
  username: string;
  email: string;
  role: string;
}

// ── Employee ──────────────────────────────────────────────
export interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone?: string;
  address?: string;
  gender?: string;
  position: string;
  departmentId: number;
  departmentName?: string;
  accountNumber?: string;
  bankName?: string;
  status: string;
  dateOfBirth: string;
  dateHired: string;
  nationalId?: string;
  currentSalary?: number;
  createdAt: string;
}

export interface EmployeeFilter {
  searchTerm?: string;
  departmentId?: number;
  status?: string;
  position?: string;
  page: number;
  pageSize: number;
  sortBy: string;
  sortDescending: boolean;
}

export interface PagedResult<T> {
  data: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

// ── Department ────────────────────────────────────────────
export interface Department {
  id: number;
  name: string;
  description?: string;
  managerId?: number;
  employeeCount: number;
}

// ── Salary ────────────────────────────────────────────────
export interface Salary {
  id: number;
  employeeId: number;
  employeeName?: string;
  departmentName?: string;
  basicSalary: number;
  housingAllowance: number;
  transportAllowance: number;
  medicalAllowance: number;
  otherAllowances: number;
  grossSalary: number;
  taxDeduction: number;
  socialSecurityDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  netSalary: number;
  isActive: boolean;
  effectiveDate: string;
  notes?: string;
  createdAt: string;
}

// ── Payroll ───────────────────────────────────────────────
export interface Payroll {
  id: number;
  employeeId: number;
  employeeName?: string;
  departmentName?: string;
  position?: string;
  month: number;
  year: number;
  monthName: string;
  basicSalary: number;
  totalAllowances: number;
  grossSalary: number;
  taxDeduction: number;
  socialSecurityDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  bonus: number;
  netSalary: number;
  status: string;
  processedDate: string;
  paidDate?: string;
  notes?: string;
}

export interface PayrollSummary {
  month: number;
  year: number;
  monthName: string;
  totalEmployees: number;
  totalGrossSalary: number;
  totalDeductions: number;
  totalBonus: number;
  totalNetSalary: number;
  status: string;
}

// ── Leave ─────────────────────────────────────────────────
export interface LeaveRequest {
  id: number;
  employeeId: number;
  employeeName?: string;
  departmentName?: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason?: string;
  status: string;
  approverComments?: string;
  createdAt: string;
  approvedAt?: string;
}

// ── Dashboard ─────────────────────────────────────────────
export interface Dashboard {
  totalEmployees: number;
  activeEmployees: number;
  onLeaveEmployees: number;
  newEmployeesThisMonth: number;
  pendingLeaveRequests: number;
  totalMonthlyPayroll: number;
  averageSalary: number;
  departmentStats: DepartmentStats[];
  payrollTrend: PayrollTrend[];
  recentActivities: RecentActivity[];
}

export interface DepartmentStats {
  departmentName: string;
  employeeCount: number;
  totalSalaryCost: number;
}

export interface PayrollTrend {
  month: string;
  totalPayroll: number;
  employeeCount: number;
}

export interface RecentActivity {
  action: string;
  entity: string;
  performedBy: string;
  timestamp: string;
}