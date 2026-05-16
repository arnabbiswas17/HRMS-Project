using HRMS.API.Data;
using HRMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace HRMS.API.Services
{
    public class LeaveRequestCreateDto
    {
        public int EmployeeId { get; set; }
        public LeaveType LeaveType { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public string? Reason { get; set; }
    }

    public class LeaveRequestResponseDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string? EmployeeName { get; set; }
        public string? DepartmentName { get; set; }
        public string LeaveType { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public int TotalDays { get; set; }
        public string? Reason { get; set; }
        public string Status { get; set; } = string.Empty;
        public string? ApproverComments { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? ApprovedAt { get; set; }
    }

    public class LeaveActionDto
    {
        public LeaveStatus Status { get; set; }
        public string? Comments { get; set; }
    }

    public interface ILeaveService
    {
        Task<List<LeaveRequestResponseDto>> GetAllAsync(LeaveStatus? status = null);
        Task<List<LeaveRequestResponseDto>> GetByEmployeeAsync(int employeeId);
        Task<LeaveRequestResponseDto> CreateAsync(LeaveRequestCreateDto dto);
        Task<LeaveRequestResponseDto> UpdateStatusAsync(int id, LeaveActionDto dto);
        Task<bool> CancelAsync(int id);
        Task ProcessExpiredLeavesAsync();
    }

    public class LeaveService : ILeaveService
    {
        private readonly HRMSDbContext _context;

        public LeaveService(HRMSDbContext context) => _context = context;

        public async Task<List<LeaveRequestResponseDto>> GetAllAsync(LeaveStatus? status = null)
        {
            await ProcessExpiredLeavesAsync();

            var query = _context.LeaveRequests
                .Include(l => l.Employee)
                    .ThenInclude(e => e!.Department)
                .AsQueryable();

            if (status.HasValue)
                query = query.Where(l => l.Status == status.Value);

            var leaves = await query
                .OrderByDescending(l => l.CreatedAt)
                .ToListAsync();

            return leaves.Select(MapToDto).ToList();
        }

        public async Task<List<LeaveRequestResponseDto>> GetByEmployeeAsync(int employeeId)
        {
            await ProcessExpiredLeavesAsync();

            var leaves = await _context.LeaveRequests
                .Include(l => l.Employee)
                    .ThenInclude(e => e!.Department)
                .Where(l => l.EmployeeId == employeeId)
                .OrderByDescending(l => l.CreatedAt)
                .ToListAsync();

            return leaves.Select(MapToDto).ToList();
        }

        public async Task<LeaveRequestResponseDto> CreateAsync(LeaveRequestCreateDto dto)
        {
            if (dto.EndDate < dto.StartDate)
                throw new ArgumentException("End date must be after start date.");

            // Check for overlapping approved leaves
            var hasOverlap = await _context.LeaveRequests
                .AnyAsync(l => l.EmployeeId == dto.EmployeeId &&
                               l.Status == LeaveStatus.Approved &&
                               l.StartDate.Date <= dto.EndDate.Date &&
                               l.EndDate.Date >= dto.StartDate.Date);

            if (hasOverlap)
            {
                throw new ArgumentException("Employee already has an approved leave during the requested date range.");
            }

            var leave = new LeaveRequest
            {
                EmployeeId = dto.EmployeeId,
                LeaveType = dto.LeaveType,
                StartDate = dto.StartDate,
                EndDate = dto.EndDate,
                Reason = dto.Reason,
                Status = LeaveStatus.Pending,
                CreatedAt = DateTime.UtcNow
            };

            _context.LeaveRequests.Add(leave);
            await _context.SaveChangesAsync();

            await _context.Entry(leave)
                .Reference(l => l.Employee)
                .LoadAsync();

            return MapToDto(leave);
        }

        public async Task<LeaveRequestResponseDto> UpdateStatusAsync(int id, LeaveActionDto dto)
        {
            var leave = await _context.LeaveRequests
                .Include(l => l.Employee)
                    .ThenInclude(e => e!.Department)
                .FirstOrDefaultAsync(l => l.Id == id)
                ?? throw new KeyNotFoundException("Leave request not found.");

            leave.Status = dto.Status;
            leave.ApproverComments = dto.Comments;

            if (dto.Status == LeaveStatus.Approved)
            {
                leave.ApprovedAt = DateTime.UtcNow;

                // Set employee status to OnLeave ONLY if the leave is currently active
                var today = DateTime.UtcNow.AddHours(6).Date;
                if (leave.Employee != null && leave.StartDate.Date <= today && leave.EndDate.Date >= today)
                    leave.Employee.Status = EmploymentStatus.OnLeave;
            }
            else if (dto.Status == LeaveStatus.Rejected && leave.Employee != null)
            {
                // Restore employee status to Active if no other approved leaves are still ongoing
                var hasOtherActiveLeaves = await _context.LeaveRequests
                    .AnyAsync(l => l.EmployeeId == leave.EmployeeId
                        && l.Id != leave.Id
                        && l.Status == LeaveStatus.Approved
                        && l.EndDate >= DateTime.UtcNow);

                if (!hasOtherActiveLeaves)
                    leave.Employee.Status = EmploymentStatus.Active;
            }

            await _context.SaveChangesAsync();
            return MapToDto(leave);
        }

        public async Task<bool> CancelAsync(int id)
        {
            var leave = await _context.LeaveRequests
                .Include(l => l.Employee)
                .FirstOrDefaultAsync(l => l.Id == id)
                ?? throw new KeyNotFoundException("Leave request not found.");

            if (leave.Status == LeaveStatus.Approved)
            {
                // When cancelling an approved leave, restore employee status if no other active leaves
                if (leave.Employee != null)
                {
                    var hasOtherActiveLeaves = await _context.LeaveRequests
                        .AnyAsync(l => l.EmployeeId == leave.EmployeeId
                            && l.Id != leave.Id
                            && l.Status == LeaveStatus.Approved
                            && l.EndDate >= DateTime.UtcNow);

                    if (!hasOtherActiveLeaves)
                        leave.Employee.Status = EmploymentStatus.Active;
                }
            }

            leave.Status = LeaveStatus.Cancelled;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task ProcessExpiredLeavesAsync()
        {
            // Using UTC+6 to match user's local day
            var today = DateTime.UtcNow.AddHours(6).Date;

            // 1. Mark expired approved leaves as Completed
            var expiredLeaves = await _context.LeaveRequests
                .Where(l => l.Status == LeaveStatus.Approved && l.EndDate.Date < today)
                .ToListAsync();

            foreach (var leave in expiredLeaves)
            {
                leave.Status = LeaveStatus.Completed;
            }

            // 2. Synchronize ALL employee statuses based on their current approved leaves
            // We only fetch employees who are either Active or OnLeave to avoid touching Terminated ones
            var employees = await _context.Employees
                .Include(e => e.LeaveRequests)
                .Where(e => e.Status == EmploymentStatus.Active || e.Status == EmploymentStatus.OnLeave)
                .ToListAsync();

            foreach (var emp in employees)
            {
                var isCurrentlyOnLeave = emp.LeaveRequests.Any(l =>
                    l.Status == LeaveStatus.Approved &&
                    l.StartDate.Date <= today &&
                    l.EndDate.Date >= today);

                var targetStatus = isCurrentlyOnLeave ? EmploymentStatus.OnLeave : EmploymentStatus.Active;

                if (emp.Status != targetStatus)
                {
                    emp.Status = targetStatus;
                }
            }

            await _context.SaveChangesAsync();
        }

        private static LeaveRequestResponseDto MapToDto(LeaveRequest l) => new()
        {
            Id = l.Id,
            EmployeeId = l.EmployeeId,
            EmployeeName = l.Employee != null
                ? $"{l.Employee.FirstName} {l.Employee.LastName}" : null,
            DepartmentName = l.Employee?.Department?.Name,
            LeaveType = l.LeaveType.ToString(),
            StartDate = l.StartDate,
            EndDate = l.EndDate,
            TotalDays = l.TotalDays,
            Reason = l.Reason,
            Status = l.Status.ToString(),
            ApproverComments = l.ApproverComments,
            CreatedAt = l.CreatedAt,
            ApprovedAt = l.ApprovedAt
        };
    }
}