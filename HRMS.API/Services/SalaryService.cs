using HRMS.API.Data;
using HRMS.API.DTOs;
using HRMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace HRMS.API.Services
{
    public interface ISalaryService
    {
        Task<List<SalaryResponseDto>> GetByEmployeeAsync(int employeeId);
        Task<SalaryResponseDto> GetCurrentSalaryAsync(int employeeId);
        Task<SalaryResponseDto> SetSalaryAsync(SalaryCreateDto dto);
        Task<SalaryResponseDto> UpdateSalaryAsync(int id, SalaryCreateDto dto);
        Task<bool> DeactivateSalaryAsync(int id);
        Task<List<SalaryResponseDto>> GetAllActiveSalariesAsync();
    }

    public class SalaryService : ISalaryService
    {
        private readonly HRMSDbContext _context;

        public SalaryService(HRMSDbContext context) => _context = context;

        public async Task<List<SalaryResponseDto>> GetByEmployeeAsync(int employeeId)
        {
            var salaries = await _context.Salaries
                .Include(s => s.Employee)
                    .ThenInclude(e => e!.Department)
                .Where(s => s.EmployeeId == employeeId)
                .OrderByDescending(s => s.EffectiveDate)
                .ToListAsync();

            return salaries.Select(MapToDto).ToList();
        }

        public async Task<SalaryResponseDto> GetCurrentSalaryAsync(int employeeId)
        {
            var salary = await _context.Salaries
                .Include(s => s.Employee)
                    .ThenInclude(e => e!.Department)
                .Where(s => s.EmployeeId == employeeId && s.IsActive)
                .OrderByDescending(s => s.EffectiveDate)
                .FirstOrDefaultAsync()
                ?? throw new KeyNotFoundException("No active salary record found.");

            return MapToDto(salary);
        }

        public async Task<SalaryResponseDto> SetSalaryAsync(SalaryCreateDto dto)
        {
            // Deactivate previous salaries
            var existing = await _context.Salaries
                .Where(s => s.EmployeeId == dto.EmployeeId && s.IsActive)
                .ToListAsync();

            foreach (var s in existing)
            {
                s.IsActive = false;
                s.EndDate = dto.EffectiveDate.AddDays(-1);
            }

            var salary = new Salary
            {
                EmployeeId = dto.EmployeeId,
                BasicSalary = dto.BasicSalary,
                HousingAllowance = dto.HousingAllowance,
                TransportAllowance = dto.TransportAllowance,
                MedicalAllowance = dto.MedicalAllowance,
                OtherAllowances = dto.OtherAllowances,
                TaxDeduction = dto.TaxDeduction,
                SocialSecurityDeduction = dto.SocialSecurityDeduction,
                OtherDeductions = dto.OtherDeductions,
                EffectiveDate = dto.EffectiveDate,
                Notes = dto.Notes,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            _context.Salaries.Add(salary);
            await _context.SaveChangesAsync();

            return await GetCurrentSalaryAsync(dto.EmployeeId);
        }

        public async Task<SalaryResponseDto> UpdateSalaryAsync(int id, SalaryCreateDto dto)
        {
            var salary = await _context.Salaries.FindAsync(id)
                ?? throw new KeyNotFoundException("Salary record not found.");

            salary.BasicSalary = dto.BasicSalary;
            salary.HousingAllowance = dto.HousingAllowance;
            salary.TransportAllowance = dto.TransportAllowance;
            salary.MedicalAllowance = dto.MedicalAllowance;
            salary.OtherAllowances = dto.OtherAllowances;
            salary.TaxDeduction = dto.TaxDeduction;
            salary.SocialSecurityDeduction = dto.SocialSecurityDeduction;
            salary.OtherDeductions = dto.OtherDeductions;
            salary.EffectiveDate = dto.EffectiveDate;
            salary.Notes = dto.Notes;

            await _context.SaveChangesAsync();
            return MapToDto(salary);
        }

        public async Task<bool> DeactivateSalaryAsync(int id)
        {
            var salary = await _context.Salaries.FindAsync(id)
                ?? throw new KeyNotFoundException("Salary not found.");
            salary.IsActive = false;
            salary.EndDate = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<List<SalaryResponseDto>> GetAllActiveSalariesAsync()
        {
            var salaries = await _context.Salaries
                .Include(s => s.Employee)
                    .ThenInclude(e => e!.Department)
                .Where(s => s.IsActive && s.Employee!.Status == EmploymentStatus.Active)
                .ToListAsync();

            return salaries.Select(MapToDto).ToList();
        }

        private static SalaryResponseDto MapToDto(Salary s) => new()
        {
            Id = s.Id,
            EmployeeId = s.EmployeeId,
            EmployeeName = s.Employee != null
                ? $"{s.Employee.FirstName} {s.Employee.LastName}" : null,
            DepartmentName = s.Employee?.Department?.Name,
            BasicSalary = s.BasicSalary,
            HousingAllowance = s.HousingAllowance,
            TransportAllowance = s.TransportAllowance,
            MedicalAllowance = s.MedicalAllowance,
            OtherAllowances = s.OtherAllowances,
            GrossSalary = s.GrossSalary,
            TaxDeduction = s.TaxDeduction,
            SocialSecurityDeduction = s.SocialSecurityDeduction,
            OtherDeductions = s.OtherDeductions,
            TotalDeductions = s.TotalDeductions,
            NetSalary = s.NetSalary,
            IsActive = s.IsActive,
            EffectiveDate = s.EffectiveDate,
            Notes = s.Notes,
            CreatedAt = s.CreatedAt
        };
    }
}