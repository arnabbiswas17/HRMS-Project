using HRMS.API.Data;
using HRMS.API.DTOs;
using HRMS.API.Helpers;
using HRMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace HRMS.API.Services
{
    public class EmployeeService : IEmployeeService
    {
        private readonly HRMSDbContext _context;

        public EmployeeService(HRMSDbContext context)
        {
            _context = context;
        }

        public async Task<PagedResult<EmployeeResponseDto>> GetAllAsync(EmployeeFilterDto filter)
        {
            var query = _context.Employees
                .Include(e => e.Department)
                .Include(e => e.Salaries.Where(s => s.IsActive))
                .AsQueryable();

            // Filtering
            if (!string.IsNullOrWhiteSpace(filter.SearchTerm))
            {
                var term = filter.SearchTerm.ToLower();
                query = query.Where(e =>
                    e.FirstName.ToLower().Contains(term) ||
                    e.LastName.ToLower().Contains(term) ||
                    e.Email.ToLower().Contains(term) ||
                    e.Position.ToLower().Contains(term));
            }

            if (filter.DepartmentId.HasValue)
                query = query.Where(e => e.DepartmentId == filter.DepartmentId.Value);

            if (filter.Status.HasValue)
                query = query.Where(e => e.Status == filter.Status.Value);

            if (!string.IsNullOrWhiteSpace(filter.Position))
                query = query.Where(e => e.Position.ToLower()
                    .Contains(filter.Position.ToLower()));

            // Sorting
            query = filter.SortBy?.ToLower() switch
            {
                "lastname" => filter.SortDescending
                    ? query.OrderByDescending(e => e.LastName)
                    : query.OrderBy(e => e.LastName),
                "email" => filter.SortDescending
                    ? query.OrderByDescending(e => e.Email)
                    : query.OrderBy(e => e.Email),
                "datehired" => filter.SortDescending
                    ? query.OrderByDescending(e => e.DateHired)
                    : query.OrderBy(e => e.DateHired),
                _ => filter.SortDescending
                    ? query.OrderByDescending(e => e.FirstName)
                    : query.OrderBy(e => e.FirstName)
            };

            var projected = query.Select(e => new EmployeeResponseDto
            {
                Id = e.Id,
                FirstName = e.FirstName,
                LastName = e.LastName,
                Email = e.Email,
                Phone = e.Phone,
                Address = e.Address,
                Gender = e.Gender,
                Position = e.Position,
                DepartmentId = e.DepartmentId,
                DepartmentName = e.Department != null ? e.Department.Name : null,
                AccountNumber = e.AccountNumber,
                BankName = e.BankName,
                Status = e.Status.ToString(),
                DateOfBirth = e.DateOfBirth,
                DateHired = e.DateHired,
                NationalId = e.NationalId,
                // NOTE: This formula must match Salary.NetSalary (GrossSalary - TotalDeductions).
                // We inline it here because [NotMapped] properties can't be used in EF LINQ-to-SQL projections.
                CurrentSalary = e.Salaries
                    .Where(s => s.IsActive)
                    .Select(s => (decimal?)(s.BasicSalary + s.HousingAllowance +
                        s.TransportAllowance + s.MedicalAllowance + s.OtherAllowances -
                        s.TaxDeduction - s.SocialSecurityDeduction - s.OtherDeductions))
                    .FirstOrDefault(),
                CreatedAt = e.CreatedAt
            });

            return await PaginationHelper.CreateAsync(projected, filter.Page, filter.PageSize);
        }

        public async Task<EmployeeResponseDto> GetByIdAsync(int id)
        {
            var employee = await _context.Employees
                .Include(e => e.Department)
                .Include(e => e.Salaries.Where(s => s.IsActive))
                .FirstOrDefaultAsync(e => e.Id == id)
                ?? throw new KeyNotFoundException($"Employee with ID {id} not found.");

            return MapToDto(employee);
        }

        public async Task<EmployeeResponseDto?> GetByEmailAsync(string email)
        {
            var employee = await _context.Employees
                .Include(e => e.Department)
                .Include(e => e.Salaries.Where(s => s.IsActive))
                .FirstOrDefaultAsync(e => e.Email == email);

            return employee == null ? null : MapToDto(employee);
        }

        public async Task<EmployeeResponseDto> CreateAsync(EmployeeCreateDto dto)
        {
            if (await _context.Employees.AnyAsync(e => e.Email == dto.Email))
                throw new InvalidOperationException("An employee with this email already exists.");

            var employee = new Employee
            {
                FirstName = dto.FirstName,
                LastName = dto.LastName,
                Email = dto.Email,
                Phone = dto.Phone,
                Address = dto.Address,
                Gender = dto.Gender,
                Position = dto.Position,
                DepartmentId = dto.DepartmentId,
                AccountNumber = dto.AccountNumber,
                BankName = dto.BankName,
                Status = dto.Status,
                DateOfBirth = dto.DateOfBirth,
                DateHired = dto.DateHired,
                NationalId = dto.NationalId,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _context.Employees.Add(employee);
            await _context.SaveChangesAsync();

            return await GetByIdAsync(employee.Id);
        }

        public async Task<EmployeeResponseDto> UpdateAsync(int id, EmployeeUpdateDto dto)
        {
            var employee = await _context.Employees.FindAsync(id)
                ?? throw new KeyNotFoundException($"Employee with ID {id} not found.");

            if (await _context.Employees.AnyAsync(e => e.Email == dto.Email && e.Id != id))
                throw new InvalidOperationException("An employee with this email already exists.");

            employee.FirstName = dto.FirstName;
            employee.LastName = dto.LastName;
            employee.Email = dto.Email;
            employee.Phone = dto.Phone;
            employee.Address = dto.Address;
            employee.Gender = dto.Gender;
            employee.Position = dto.Position;
            employee.DepartmentId = dto.DepartmentId;
            employee.AccountNumber = dto.AccountNumber;
            employee.BankName = dto.BankName;
            employee.Status = dto.Status;
            employee.DateOfBirth = dto.DateOfBirth;
            employee.DateHired = dto.DateHired;
            employee.NationalId = dto.NationalId;
            employee.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return await GetByIdAsync(id);
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var employee = await _context.Employees.FindAsync(id)
                ?? throw new KeyNotFoundException($"Employee with ID {id} not found.");

            // Soft delete
            employee.Status = EmploymentStatus.Terminated;
            employee.DateTerminated = DateTime.UtcNow;
            employee.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<List<EmployeeResponseDto>> GetByDepartmentAsync(int departmentId)
        {
            var employees = await _context.Employees
                .Include(e => e.Department)
                .Include(e => e.Salaries.Where(s => s.IsActive))
                .Where(e => e.DepartmentId == departmentId)
                .ToListAsync();

            return employees.Select(MapToDto).ToList();
        }

        public async Task<bool> EmployeeExistsAsync(int id)
            => await _context.Employees.AnyAsync(e => e.Id == id);

        private static EmployeeResponseDto MapToDto(Employee e) => new()
        {
            Id = e.Id,
            FirstName = e.FirstName,
            LastName = e.LastName,
            Email = e.Email,
            Phone = e.Phone,
            Address = e.Address,
            Gender = e.Gender,
            Position = e.Position,
            DepartmentId = e.DepartmentId,
            DepartmentName = e.Department?.Name,
            AccountNumber = e.AccountNumber,
            BankName = e.BankName,
            Status = e.Status.ToString(),
            DateOfBirth = e.DateOfBirth,
            DateHired = e.DateHired,
            NationalId = e.NationalId,
            CurrentSalary = e.Salaries.FirstOrDefault(s => s.IsActive)?.NetSalary,
            CreatedAt = e.CreatedAt
        };
    }
}