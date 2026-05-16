using HRMS.API.Data;
using HRMS.API.DTOs;
using HRMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace HRMS.API.Services
{
    public interface IPayrollService
    {
        Task<List<PayrollResponseDto>> GeneratePayrollAsync(PayrollGenerateDto dto);
        Task<List<PayrollResponseDto>> GetPayrollsByMonthAsync(int month, int year);
        Task<PayrollSummaryDto> GetPayrollSummaryAsync(int month, int year);
        Task<bool> ApprovePayrollAsync(List<int> payrollIds);
        Task<bool> MarkAsPaidAsync(List<int> payrollIds);
        Task<List<PayrollResponseDto>> GetPayrollsByIdsAsync(List<int> payrollIds);
        Task<List<PayrollSummaryDto>> GetPayrollHistoryAsync(int months);
        Task<List<PayrollResponseDto>> GetEmployeePayrollHistoryAsync(int employeeId);
        Task ApplyBonusAsync(BonusDto dto);
        Task DeletePayrollsAsync(List<int> payrollIds);
        Task<PayrollResponseDto?> GetPayrollAsync(int employeeId, int month, int year);
    }

    public class PayrollService : IPayrollService
    {
        private readonly HRMSDbContext _context;
        private readonly ILogger<PayrollService> _logger;

        public PayrollService(HRMSDbContext context, ILogger<PayrollService> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task<List<PayrollResponseDto>> GeneratePayrollAsync(PayrollGenerateDto dto)
        {
            var query = _context.Employees
                .Include(e => e.Department)
                .Include(e => e.Salaries.Where(s => s.IsActive))
                .Where(e => e.Status == EmploymentStatus.Active);

            if (dto.EmployeeIds != null && dto.EmployeeIds.Any())
                query = query.Where(e => dto.EmployeeIds.Contains(e.Id));

            var employees = await query.ToListAsync();
            var result = new List<PayrollResponseDto>();

            foreach (var emp in employees)
            {
                // Skip if payroll already exists
                var existing = await _context.Payrolls
                    .FirstOrDefaultAsync(p =>
                        p.EmployeeId == emp.Id &&
                        p.Month == dto.Month &&
                        p.Year == dto.Year);

                if (existing != null)
                {
                    _logger.LogInformation("Skipping {Employee}: payroll already exists for {Month}/{Year}",
                        $"{emp.FirstName} {emp.LastName}", dto.Month, dto.Year);
                    continue;
                }

                var activeSalary = emp.Salaries.FirstOrDefault(s => s.IsActive);
                if (activeSalary == null)
                {
                    _logger.LogWarning("Skipping {Employee}: no active salary record found",
                        $"{emp.FirstName} {emp.LastName}");
                    continue;
                }

                var payroll = new Payroll
                {
                    EmployeeId = emp.Id,
                    Month = dto.Month,
                    Year = dto.Year,
                    BasicSalary = activeSalary.BasicSalary,
                    TotalAllowances = activeSalary.HousingAllowance +
                                      activeSalary.TransportAllowance +
                                      activeSalary.MedicalAllowance +
                                      activeSalary.OtherAllowances,
                    GrossSalary = activeSalary.GrossSalary,
                    TaxDeduction = activeSalary.TaxDeduction,
                    SocialSecurityDeduction = activeSalary.SocialSecurityDeduction,
                    OtherDeductions = activeSalary.OtherDeductions,
                    TotalDeductions = activeSalary.TotalDeductions,
                    Bonus = 0,
                    NetSalary = activeSalary.NetSalary,
                    Status = PayrollStatus.Processed,
                    ProcessedDate = DateTime.UtcNow
                };

                _context.Payrolls.Add(payroll);
                result.Add(MapToDto(payroll, emp));
            }

            await _context.SaveChangesAsync();
            return result;
        }

        public async Task<List<PayrollResponseDto>> GetPayrollsByMonthAsync(int month, int year)
        {
            var payrolls = await _context.Payrolls
                .Include(p => p.Employee)
                    .ThenInclude(e => e!.Department)
                .Where(p => p.Month == month && p.Year == year)
                .OrderBy(p => p.Employee!.FirstName)
                .ToListAsync();

            return payrolls.Select(p => MapToDto(p, p.Employee!)).ToList();
        }

        public async Task<List<PayrollResponseDto>> GetPayrollsByIdsAsync(List<int> payrollIds)
        {
            var payrolls = await _context.Payrolls
                .Include(p => p.Employee)
                    .ThenInclude(e => e!.Department)
                .Where(p => payrollIds.Contains(p.Id))
                .OrderBy(p => p.Employee!.FirstName)
                .ToListAsync();

            return payrolls.Select(p => MapToDto(p, p.Employee!)).ToList();
        }

        public async Task<PayrollSummaryDto> GetPayrollSummaryAsync(int month, int year)
        {
            var payrolls = await _context.Payrolls
                .Where(p => p.Month == month && p.Year == year)
                .ToListAsync();

            if (!payrolls.Any())
                return new PayrollSummaryDto
                {
                    Month = month, Year = year, Status = "Not Generated"
                };

            return new PayrollSummaryDto
            {
                Month = month,
                Year = year,
                TotalEmployees = payrolls.Count,
                TotalGrossSalary = payrolls.Sum(p => p.GrossSalary),
                TotalDeductions = payrolls.Sum(p => p.TotalDeductions),
                TotalBonus = payrolls.Sum(p => p.Bonus),
                TotalNetSalary = payrolls.Sum(p => p.NetSalary),
                Status = payrolls.Any(p => p.Status == PayrollStatus.Processed || p.Status == PayrollStatus.Draft) ? PayrollStatus.Processed.ToString() :
                         payrolls.Any(p => p.Status == PayrollStatus.Approved) ? PayrollStatus.Approved.ToString() :
                         PayrollStatus.Paid.ToString()
            };
        }

        public async Task<bool> ApprovePayrollAsync(List<int> payrollIds)
        {
            var payrolls = await _context.Payrolls
                .Where(p => payrollIds.Contains(p.Id))
                .ToListAsync();

            foreach (var p in payrolls.Where(p => p.Status == PayrollStatus.Processed || p.Status == PayrollStatus.Draft))
                p.Status = PayrollStatus.Approved;

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> MarkAsPaidAsync(List<int> payrollIds)
        {
            var payrolls = await _context.Payrolls
                .Where(p => payrollIds.Contains(p.Id))
                .ToListAsync();

            foreach (var p in payrolls.Where(p => p.Status == PayrollStatus.Approved))
            {
                p.Status = PayrollStatus.Paid;
                p.PaidDate = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<List<PayrollSummaryDto>> GetPayrollHistoryAsync(int months)
        {
            var from = DateTime.UtcNow.AddMonths(-months);
            var payrolls = await _context.Payrolls
                .Where(p => new DateTime(p.Year, p.Month, 1) >= from)
                .GroupBy(p => new { p.Month, p.Year })
                .Select(g => new PayrollSummaryDto
                {
                    Month = g.Key.Month,
                    Year = g.Key.Year,
                    TotalEmployees = g.Count(),
                    TotalGrossSalary = g.Sum(p => p.GrossSalary),
                    TotalDeductions = g.Sum(p => p.TotalDeductions),
                    TotalBonus = g.Sum(p => p.Bonus),
                    TotalNetSalary = g.Sum(p => p.NetSalary)
                })
                .OrderByDescending(p => p.Year)
                .ThenByDescending(p => p.Month)
                .ToListAsync();

            return payrolls;
        }

        public async Task<List<PayrollResponseDto>> GetEmployeePayrollHistoryAsync(int employeeId)
        {
            var payrolls = await _context.Payrolls
                .Include(p => p.Employee)
                    .ThenInclude(e => e!.Department)
                .Where(p => p.EmployeeId == employeeId)
                .OrderByDescending(p => p.Year)
                .ThenByDescending(p => p.Month)
                .ToListAsync();

            return payrolls.Select(p => MapToDto(p, p.Employee!)).ToList();
        }

        public async Task ApplyBonusAsync(BonusDto dto)
        {
            var payroll = await _context.Payrolls
                .FirstOrDefaultAsync(p =>
                    p.EmployeeId == dto.EmployeeId &&
                    p.Month == dto.Month &&
                    p.Year == dto.Year)
                ?? throw new KeyNotFoundException("Payroll record not found for specified period.");
            
            if (payroll.Status == PayrollStatus.Paid || payroll.Status == PayrollStatus.Approved)
            {
                payroll.Status = PayrollStatus.Processed;
                payroll.PaidDate = null;
            }

            var bonusDifference = dto.Amount - payroll.Bonus;
            payroll.Bonus = dto.Amount;
            payroll.NetSalary += bonusDifference;
            payroll.Notes = string.IsNullOrEmpty(payroll.Notes)
                ? $"Bonus updated: {dto.Reason}"
                : $"{payroll.Notes} | Bonus updated: {dto.Reason}";

            await _context.SaveChangesAsync();
        }

        public async Task DeletePayrollsAsync(List<int> payrollIds)
        {
            var payrolls = await _context.Payrolls
                .Where(p => payrollIds.Contains(p.Id))
                .ToListAsync();

            if (payrolls.Any())
            {
                _context.Payrolls.RemoveRange(payrolls);
                await _context.SaveChangesAsync();
            }
        }

        public async Task<PayrollResponseDto?> GetPayrollAsync(int employeeId, int month, int year)
        {
            var payroll = await _context.Payrolls
                .Include(p => p.Employee)
                    .ThenInclude(e => e!.Department)
                .FirstOrDefaultAsync(p => p.EmployeeId == employeeId && p.Month == month && p.Year == year);

            if (payroll == null) return null;
            return MapToDto(payroll, payroll.Employee!);
        }

        private static PayrollResponseDto MapToDto(Payroll p, Employee emp) => new()
        {
            Id = p.Id,
            EmployeeId = p.EmployeeId,
            EmployeeName = $"{emp.FirstName} {emp.LastName}",
            DepartmentName = emp.Department?.Name,
            Position = emp.Position,
            Month = p.Month,
            Year = p.Year,
            BasicSalary = p.BasicSalary,
            TotalAllowances = p.TotalAllowances,
            GrossSalary = p.GrossSalary,
            TaxDeduction = p.TaxDeduction,
            SocialSecurityDeduction = p.SocialSecurityDeduction,
            OtherDeductions = p.OtherDeductions,
            TotalDeductions = p.TotalDeductions,
            Bonus = p.Bonus,
            NetSalary = p.NetSalary,
            Status = p.Status.ToString(),
            ProcessedDate = p.ProcessedDate,
            PaidDate = p.PaidDate,
            Notes = p.Notes
        };
    }
}