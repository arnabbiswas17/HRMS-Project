using HRMS.API.DTOs;
using HRMS.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Security.Claims;
using System.Threading.Tasks;

namespace HRMS.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class EmployeesController : ControllerBase
    {
        private readonly IEmployeeService _employeeService;
        private readonly IEmailService _emailService;
        private readonly IAuthService _authService;
        private readonly ILeaveService _leaveService;

        public EmployeesController(
            IEmployeeService employeeService, 
            IEmailService emailService,
            IAuthService authService,
            ILeaveService leaveService)
        {
            _employeeService = employeeService;
            _emailService = emailService;
            _authService = authService;
            _leaveService = leaveService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] EmployeeFilterDto filter)
        {
            await _leaveService.ProcessExpiredLeavesAsync();
            var result = await _employeeService.GetAllAsync(filter);
            return Ok(result);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _employeeService.GetByIdAsync(id);
            if (result == null) return NotFound();

            // If the current user is an Employee, hide sensitive fields for other profiles
            if (User.IsInRole("Employee"))
            {
                var userEmail = User.FindFirst(ClaimTypes.Email)?.Value;
                if (!string.Equals(result.Email, userEmail, StringComparison.OrdinalIgnoreCase))
                {
                    result.AccountNumber = null;
                    result.BankName = null;
                    result.CurrentSalary = null;
                    result.Address = null;
                }
            }

            return Ok(result);
        }

        [HttpGet("department/{departmentId}")]
        public async Task<IActionResult> GetByDepartment(int departmentId)
        {
            var result = await _employeeService.GetByDepartmentAsync(departmentId);
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "Admin,HR")]
        public async Task<IActionResult> Create([FromBody] EmployeeCreateDto dto)
        {
            // 1. Create the HR Employee record
            var employeeResult = await _employeeService.CreateAsync(dto);
            
            // 2. Auto-generate a secure temporary password
            var tempPassword = "Temp-" + Guid.NewGuid().ToString().Substring(0, 8) + "!";

            // 3. Create the Login User account
            var registerDto = new RegisterDto 
            {
                Username = $"{dto.FirstName}{employeeResult.Id}", 
                Email = dto.Email,
                Password = tempPassword,
                Role = "Employee" 
            };
            
            try 
            {
                await _authService.RegisterAsync(registerDto);
                
                // 4. Send the Welcome Email with the real generated password
                await _emailService.SendWelcomeEmailAsync(
                    employeeResult.Email, 
                    employeeResult.FullName,
                    tempPassword
                );
            }
            catch (Exception ex)
            {
                // Gracefully handle if creating the login or sending the email fails
                return BadRequest(new { 
                    message = "Employee created, but failed to create login account or send email.", 
                    error = ex.Message 
                });
            }

            return CreatedAtAction(nameof(GetById), new { id = employeeResult.Id }, employeeResult);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,HR,Employee")]
        public async Task<IActionResult> Update(int id, [FromBody] EmployeeUpdateDto dto)
        {
            // If the user is an Employee, they can only update their own profile
            if (User.IsInRole("Employee"))
            {
                var userEmail = User.FindFirst(ClaimTypes.Email)?.Value;
                var existing = await _employeeService.GetByIdAsync(id);
                if (existing == null) return NotFound();

                if (!string.Equals(existing.Email, userEmail, StringComparison.OrdinalIgnoreCase))
                    return Forbid();

                // Employees can only update personal fields — preserve employment/bank fields
                dto.Position = existing.Position;
                dto.DepartmentId = existing.DepartmentId;
                dto.Status = Enum.Parse<Models.EmploymentStatus>(existing.Status);
                dto.DateHired = existing.DateHired;
                dto.AccountNumber = existing.AccountNumber;
                dto.BankName = existing.BankName;
            }

            var result = await _employeeService.UpdateAsync(id, dto);
            return Ok(result);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,HR")]
        public async Task<IActionResult> Delete(int id)
        {
            await _employeeService.DeleteAsync(id);
            return Ok(new { message = "Employee terminated successfully." });
        }
    }
}