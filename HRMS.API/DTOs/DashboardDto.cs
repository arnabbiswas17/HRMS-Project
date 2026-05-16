namespace HRMS.API.DTOs
{
    public class DashboardDto
    {
        public int TotalEmployees { get; set; }
        public int ActiveEmployees { get; set; }
        public int OnLeaveEmployees { get; set; }
        public int NewEmployeesThisMonth { get; set; }
        public int PendingLeaveRequests { get; set; }
        public decimal TotalMonthlyPayroll { get; set; }
        public decimal AverageSalary { get; set; }
        public List<DepartmentStatsDto> DepartmentStats { get; set; } = new();
        public List<MonthlyPayrollTrendDto> PayrollTrend { get; set; } = new();
        public List<RecentActivityDto> RecentActivities { get; set; } = new();
    }

    public class DepartmentStatsDto
    {
        public string DepartmentName { get; set; } = string.Empty;
        public int EmployeeCount { get; set; }
        public decimal TotalSalaryCost { get; set; }
    }

    public class MonthlyPayrollTrendDto
    {
        public string Month { get; set; } = string.Empty;
        public decimal TotalPayroll { get; set; }
        public int EmployeeCount { get; set; }
    }

    public class RecentActivityDto
    {
        public string Action { get; set; } = string.Empty;
        public string Entity { get; set; } = string.Empty;
        public string PerformedBy { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; }
    }
}