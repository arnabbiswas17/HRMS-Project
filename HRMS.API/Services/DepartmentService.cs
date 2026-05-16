using HRMS.API.Data;
using HRMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace HRMS.API.Services
{
    public class DepartmentDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public int? ManagerId { get; set; }
        public int EmployeeCount { get; set; }
    }

    public class DepartmentCreateDto
    {
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public int? ManagerId { get; set; }
    }

    public interface IDepartmentService
    {
        Task<List<DepartmentDto>> GetAllAsync();
        Task<DepartmentDto> GetByIdAsync(int id);
        Task<DepartmentDto> CreateAsync(DepartmentCreateDto dto);
        Task<DepartmentDto> UpdateAsync(int id, DepartmentCreateDto dto);
        Task<bool> DeleteAsync(int id);
    }

    public class DepartmentService : IDepartmentService
    {
        private readonly HRMSDbContext _context;

        public DepartmentService(HRMSDbContext context) => _context = context;

        public async Task<List<DepartmentDto>> GetAllAsync()
        {
            return await _context.Departments
                .Select(d => new DepartmentDto
                {
                    Id = d.Id,
                    Name = d.Name,
                    Description = d.Description,
                    ManagerId = d.ManagerId,
                    EmployeeCount = d.Employees.Count(e =>
                        e.Status == EmploymentStatus.Active)
                })
                .ToListAsync();
        }

        public async Task<DepartmentDto> GetByIdAsync(int id)
        {
            var dept = await _context.Departments
                .Include(d => d.Employees)
                .FirstOrDefaultAsync(d => d.Id == id)
                ?? throw new KeyNotFoundException("Department not found.");

            return new DepartmentDto
            {
                Id = dept.Id,
                Name = dept.Name,
                Description = dept.Description,
                ManagerId = dept.ManagerId,
                EmployeeCount = dept.Employees
                    .Count(e => e.Status == EmploymentStatus.Active)
            };
        }

        public async Task<DepartmentDto> CreateAsync(DepartmentCreateDto dto)
        {
            var dept = new Department
            {
                Name = dto.Name,
                Description = dto.Description,
                ManagerId = dto.ManagerId,
                CreatedAt = DateTime.UtcNow
            };

            _context.Departments.Add(dept);
            await _context.SaveChangesAsync();
            return await GetByIdAsync(dept.Id);
        }

        public async Task<DepartmentDto> UpdateAsync(int id, DepartmentCreateDto dto)
        {
            var dept = await _context.Departments.FindAsync(id)
                ?? throw new KeyNotFoundException("Department not found.");

            dept.Name = dto.Name;
            dept.Description = dto.Description;
            dept.ManagerId = dto.ManagerId;

            await _context.SaveChangesAsync();
            return await GetByIdAsync(id);
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var dept = await _context.Departments
                .Include(d => d.Employees)
                .FirstOrDefaultAsync(d => d.Id == id)
                ?? throw new KeyNotFoundException("Department not found.");

            if (dept.Employees.Any(e => e.Status == EmploymentStatus.Active))
                throw new InvalidOperationException(
                    "Cannot delete a department with active employees.");

            _context.Departments.Remove(dept);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}