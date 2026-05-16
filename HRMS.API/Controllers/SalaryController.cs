using System.Security.Claims;
using HRMS.API.DTOs;
using HRMS.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRMS.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class SalaryController : ControllerBase
    {
        private readonly ISalaryService _salaryService;
        private readonly IEmployeeService _employeeService;

        public SalaryController(ISalaryService salaryService, IEmployeeService employeeService)
        {
            _salaryService = salaryService;
            _employeeService = employeeService;
        }

        [HttpGet]
        [Authorize(Roles = "Admin,HR")]
        public async Task<IActionResult> GetAllActive()
        {
            var result = await _salaryService.GetAllActiveSalariesAsync();
            return Ok(result);
        }

        [HttpGet("employee/{employeeId}")]
        public async Task<IActionResult> GetByEmployee(int employeeId)
        {
            var userRole = User.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Role)?.Value;
            if (userRole == "Employee")
            {
                var emp = await _employeeService.GetByIdAsync(employeeId);
                var userEmail = User.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;
                if (emp == null || emp.Email != userEmail) return Forbid();
            }

            var result = await _salaryService.GetByEmployeeAsync(employeeId);
            return Ok(result);
        }

        [HttpGet("employee/{employeeId}/current")]
        public async Task<IActionResult> GetCurrent(int employeeId)
        {
            var userRole = User.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Role)?.Value;
            if (userRole == "Employee")
            {
                var emp = await _employeeService.GetByIdAsync(employeeId);
                var userEmail = User.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;
                if (emp == null || emp.Email != userEmail) return Forbid();
            }

            var result = await _salaryService.GetCurrentSalaryAsync(employeeId);
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "Admin,HR")]
        public async Task<IActionResult> SetSalary([FromBody] SalaryCreateDto dto)
        {
            var result = await _salaryService.SetSalaryAsync(dto);
            return Ok(result);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,HR")]
        public async Task<IActionResult> UpdateSalary(int id, [FromBody] SalaryCreateDto dto)
        {
            var result = await _salaryService.UpdateSalaryAsync(id, dto);
            return Ok(result);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Deactivate(int id)
        {
            await _salaryService.DeactivateSalaryAsync(id);
            return Ok(new { message = "Salary deactivated." });
        }    
    }
}