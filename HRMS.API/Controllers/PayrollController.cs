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
    public class PayrollController : ControllerBase
    {
        private readonly IPayrollService _payrollService;
        
        // 1. Add the new private readonly fields
        private readonly IEmployeeService _employeeService;
        private readonly IEmailService _emailService;

        // 2. Inject the new services into the constructor
        public PayrollController(
            IPayrollService payrollService, 
            IEmployeeService employeeService, 
            IEmailService emailService)
        {
            _payrollService = payrollService;
            _employeeService = employeeService;
            _emailService = emailService;
        }

        [HttpPost("generate")]
        [Authorize(Roles = "Admin,HR")]
        public async Task<IActionResult> Generate([FromBody] PayrollGenerateDto dto)
        {
            var result = await _payrollService.GeneratePayrollAsync(dto);
            return Ok(result);
        }

        [HttpGet("{year}/{month}")]
        [Authorize(Roles = "Admin,HR")]
        public async Task<IActionResult> GetByMonth(int year, int month)
        {
            var result = await _payrollService.GetPayrollsByMonthAsync(month, year);
            return Ok(result);
        }

        [HttpGet("{year}/{month}/summary")]
        [Authorize(Roles = "Admin,HR")]
        public async Task<IActionResult> GetSummary(int year, int month)
        {
            var result = await _payrollService.GetPayrollSummaryAsync(month, year);
            return Ok(result);
        }

        [HttpPut("approve")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Approve([FromBody] List<int> payrollIds)
        {
            await _payrollService.ApprovePayrollAsync(payrollIds);
            return Ok(new { message = "Payrolls approved." });
        }

        // 3. Update the MarkPaid method with the email logic
        [HttpPut("mark-paid")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> MarkPaid([FromBody] List<int> payrollIds)
        {
            // First, mark the payroll as paid
            await _payrollService.MarkAsPaidAsync(payrollIds);
            
            // Next, retrieve the payrolls so we can notify the employees
            var payrolls = await _payrollService.GetPayrollsByIdsAsync(payrollIds);
            
            foreach (var p in payrolls)
            {
                // Fetch the employee details
                var employee = await _employeeService.GetByIdAsync(p.EmployeeId);
                
                // Send the email
                await _emailService.SendPayslipAsync(
                    employee.Email,
                    employee.FullName,
                    p.Month, 
                    p.Year,
                    p.NetSalary,
                    employee.Id
                );
            }
            
            return Ok(new { message = "Payrolls marked as paid and emails sent successfully." });
        }

        [HttpGet("history")]
        [Authorize(Roles = "Admin,HR")]
        public async Task<IActionResult> GetHistory([FromQuery] int months = 6)
        {
            var result = await _payrollService.GetPayrollHistoryAsync(months);
            return Ok(result);
        }

        [HttpGet("employee/{employeeId}")]
        public async Task<IActionResult> GetEmployeeHistory(int employeeId)
        {
            var userRole = User.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Role)?.Value;
            if (userRole == "Employee")
            {
                var emp = await _employeeService.GetByIdAsync(employeeId);
                var userEmail = User.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;
                if (emp == null || emp.Email != userEmail) return Forbid();
            }

            var result = await _payrollService.GetEmployeePayrollHistoryAsync(employeeId);
            return Ok(result);
        }

        [HttpPost("bonus")]
        [Authorize(Roles = "Admin,HR")]
        public async Task<IActionResult> ApplyBonus([FromBody] BonusDto dto)
        {
            await _payrollService.ApplyBonusAsync(dto);
            return Ok(new { message = "Bonus applied." });
        }

        [HttpPost("delete-multiple")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeletePayrolls([FromBody] List<int> payrollIds)
        {
            await _payrollService.DeletePayrollsAsync(payrollIds);
            return Ok(new { message = "Payrolls deleted successfully." });
        }

        [HttpGet("employee/{employeeId}/{year}/{month}")]
        public async Task<IActionResult> GetEmployeePayroll(int employeeId, int year, int month)
        {
            var userRole = User.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Role)?.Value;
            if (userRole == "Employee")
            {
                var emp = await _employeeService.GetByIdAsync(employeeId);
                var userEmail = User.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;
                if (emp == null || emp.Email != userEmail) return Forbid();
            }

            var result = await _payrollService.GetPayrollAsync(employeeId, month, year);
            if (result == null) return NotFound(new { message = "Payroll not found." });
            return Ok(result);
        }
    }
}