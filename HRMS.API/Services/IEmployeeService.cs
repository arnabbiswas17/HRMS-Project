using HRMS.API.DTOs;
using HRMS.API.Helpers;

namespace HRMS.API.Services
{
    public interface IEmployeeService
    {
        Task<PagedResult<EmployeeResponseDto>> GetAllAsync(EmployeeFilterDto filter);
        Task<EmployeeResponseDto> GetByIdAsync(int id);
        Task<EmployeeResponseDto?> GetByEmailAsync(string email);
        Task<EmployeeResponseDto> CreateAsync(EmployeeCreateDto dto);
        Task<EmployeeResponseDto> UpdateAsync(int id, EmployeeUpdateDto dto);
        Task<bool> DeleteAsync(int id);
        Task<List<EmployeeResponseDto>> GetByDepartmentAsync(int departmentId);
        Task<bool> EmployeeExistsAsync(int id);
    }
}