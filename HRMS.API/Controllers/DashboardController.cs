using HRMS.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRMS.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class DashboardController : ControllerBase
    {
        private readonly IDashboardService _dashboardService;
        private readonly ILeaveService _leaveService;

        public DashboardController(IDashboardService dashboardService, ILeaveService leaveService)
        {
            _dashboardService = dashboardService;
            _leaveService = leaveService;
        }

        [HttpGet]
        public async Task<IActionResult> GetDashboard()
        {
            await _leaveService.ProcessExpiredLeavesAsync();
            var result = await _dashboardService.GetDashboardAsync();
            return Ok(result);
        }
    }
}