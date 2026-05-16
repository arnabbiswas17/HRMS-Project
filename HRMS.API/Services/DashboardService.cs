using HRMS.API.Data;
using HRMS.API.DTOs;
using HRMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace HRMS.API.Services
{
    public interface IDashboardService
    {
        Task<DashboardDto> GetDashboardAsync();
    }

    public class DashboardService : IDashboardService
    {
        private readonly HRMSDbContext _context;

        public DashboardService(HRMSDbContext context) => _context = context;

        public async Task<DashboardDto> GetDashboardAsync()
        {
            var now = DateTime.UtcNow;
            var startOfMonth = new DateTime(now.Year, now.Month, 1);

            var totalEmployees = await _context.Employees.CountAsync();
            var activeEmployees = await _context.Employees
                .CountAsync(e => e.Status == EmploymentStatus.Active);
            var onLeaveEmployees = await _context.Employees
                .CountAsync(e => e.Status == EmploymentStatus.OnLeave);
            var newThisMonth = await _context.Employees
                .CountAsync(e => e.DateHired >= startOfMonth);
            var pendingLeaves = await _context.LeaveRequests
                .CountAsync(l => l.Status == LeaveStatus.Pending);

            var currentPayroll = await _context.Payrolls
                .Where(p => p.Month == now.Month && p.Year == now.Year)
                .SumAsync(p => (decimal?)p.NetSalary) ?? 0;

            var avgSalary = await _context.Salaries
                .Where(s => s.IsActive)
                .AverageAsync(s => (decimal?)(s.BasicSalary +
                    s.HousingAllowance + s.TransportAllowance +
                    s.MedicalAllowance + s.OtherAllowances -
                    s.TaxDeduction - s.SocialSecurityDeduction -
                    s.OtherDeductions)) ?? 0;

            // Department stats
            var deptStats = await _context.Departments
                .Select(d => new DepartmentStatsDto
                {
                    DepartmentName = d.Name,
                    EmployeeCount = d.Employees.Count(e =>
                        e.Status == EmploymentStatus.Active || e.Status == EmploymentStatus.OnLeave),
                    TotalSalaryCost = d.Employees
                        .Where(e => e.Status == EmploymentStatus.Active || e.Status == EmploymentStatus.OnLeave)
                        .SelectMany(e => e.Salaries.Where(s => s.IsActive))
                        .Sum(s => (decimal?)(s.BasicSalary + s.HousingAllowance +
                            s.TransportAllowance + s.MedicalAllowance +
                            s.OtherAllowances)) ?? 0
                })
                .ToListAsync();

            // Payroll trend (last 6 months)
            var trend = new List<MonthlyPayrollTrendDto>();
            for (int i = 5; i >= 0; i--)
            {
                var date = now.AddMonths(-i);
                var monthPayrolls = await _context.Payrolls
                    .Where(p => p.Month == date.Month && p.Year == date.Year)
                    .ToListAsync();

                trend.Add(new MonthlyPayrollTrendDto
                {
                    Month = date.ToString("MMM yyyy"),
                    TotalPayroll = monthPayrolls.Sum(p => p.NetSalary),
                    EmployeeCount = monthPayrolls.Count
                });
            }

            // Recent activities
            var recentActivities = await _context.AuditLogs
                .OrderByDescending(a => a.Timestamp)
                .Take(10)
                .Select(a => new RecentActivityDto
                {
                    Action = a.Action,
                    Entity = a.Entity,
                    PerformedBy = a.PerformedBy ?? "System",
                    Timestamp = a.Timestamp
                })
                .ToListAsync();

            return new DashboardDto
            {
                TotalEmployees = totalEmployees,
                ActiveEmployees = activeEmployees,
                OnLeaveEmployees = onLeaveEmployees,
                NewEmployeesThisMonth = newThisMonth,
                PendingLeaveRequests = pendingLeaves,
                TotalMonthlyPayroll = currentPayroll,
                AverageSalary = avgSalary,
                DepartmentStats = deptStats,
                PayrollTrend = trend,
                RecentActivities = recentActivities
            };
        }
    }
}