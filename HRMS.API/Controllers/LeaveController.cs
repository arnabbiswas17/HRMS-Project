using HRMS.API.DTOs;
using HRMS.API.Models;
using HRMS.API.Services;
using HRMS.API.Hubs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using System.Security.Claims;
using System.Threading.Tasks;

namespace HRMS.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class LeaveController : ControllerBase
    {
        private readonly ILeaveService _leaveService;
        private readonly IEmailService _emailService;
        private readonly IEmployeeService _employeeService;
        private readonly IHubContext<NotificationHub> _hubContext;

        public LeaveController(
            ILeaveService leaveService, 
            IEmailService emailService, 
            IEmployeeService employeeService,
            IHubContext<NotificationHub> hubContext)
        {
            _leaveService = leaveService;
            _emailService = emailService;
            _employeeService = employeeService;
            _hubContext = hubContext;
        }

        [HttpGet]
        [Authorize(Roles = "Admin,HR,Manager")]
        public async Task<IActionResult> GetAll([FromQuery] LeaveStatus? status)
        {
            await _leaveService.ProcessExpiredLeavesAsync();
            var result = await _leaveService.GetAllAsync(status);
            return Ok(result);
        }

        [HttpGet("pending-count")]
        [Authorize(Roles = "Admin,HR,Manager")]
        public async Task<IActionResult> GetPendingCount()
        {
            await _leaveService.ProcessExpiredLeavesAsync();
            var leaves = await _leaveService.GetAllAsync(LeaveStatus.Pending);
            return Ok(new { count = leaves.Count });
        }

        [HttpGet("employee/{employeeId}")]
        public async Task<IActionResult> GetByEmployee(int employeeId)
        {
            var result = await _leaveService.GetByEmployeeAsync(employeeId);
            return Ok(result);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] LeaveRequestCreateDto dto)
        {
            if (User.IsInRole("Employee"))
            {
                var email = User.FindFirst(ClaimTypes.Email)?.Value;
                if (string.IsNullOrEmpty(email)) return Unauthorized(new { message = "User email claim missing." });
                
                var employee = await _employeeService.GetByEmailAsync(email);
                if (employee == null) return BadRequest(new { message = "Employee profile not found for this user account." });
                
                dto.EmployeeId = employee.Id;
            }

            var result = await _leaveService.CreateAsync(dto);
            
            // Broadcast notification
            await _hubContext.Clients.All.SendAsync("ReceiveLeaveNotification");

            return Ok(result);
        }

        [HttpPut("{id}/status")]
        [Authorize(Roles = "Admin,HR,Manager")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] LeaveActionDto dto)
        {
            // First, update the status in the database
            var result = await _leaveService.UpdateStatusAsync(id, dto);

            // Fetch the employee to get their email address
            var employee = await _employeeService.GetByIdAsync(result.EmployeeId);

            // Send the unified leave status email
            await _emailService.SendLeaveStatusAsync(
                employee.Email,
                employee.FullName,
                "Time Off", // Change this to result.LeaveType if your DB has a specific type
                dto.Status.ToString(),
                "Processed by HR/Manager" // Change this to dto.Comments if managers leave remarks
            );

            return Ok(result);
        }

        [HttpPut("{id}/cancel")]
        public async Task<IActionResult> Cancel(int id)
        {
            await _leaveService.CancelAsync(id);
            return Ok(new { message = "Leave request cancelled." });
        }
    }
}