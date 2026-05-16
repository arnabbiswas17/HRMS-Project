using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HRMS.API.Models
{
    public class Employee
    {
        [Key]
        public int Id { get; set; }

        [Required, MaxLength(100)]
        public string FirstName { get; set; } = string.Empty;

        [Required, MaxLength(100)]
        public string LastName { get; set; } = string.Empty;

        [Required, EmailAddress, MaxLength(200)]
        public string Email { get; set; } = string.Empty;

        [MaxLength(20)]
        public string? Phone { get; set; }

        [MaxLength(500)]
        public string? Address { get; set; }

        [MaxLength(20)]
        public string? Gender { get; set; }

        [Required, MaxLength(100)]
        public string Position { get; set; } = string.Empty;

        public int DepartmentId { get; set; }

        [ForeignKey("DepartmentId")]
        public Department? Department { get; set; }

        [MaxLength(30)]
        public string? AccountNumber { get; set; }

        [MaxLength(100)]
        public string? BankName { get; set; }

        public EmploymentStatus Status { get; set; } = EmploymentStatus.Active;

        public DateTime DateOfBirth { get; set; }

        public DateTime DateHired { get; set; } = DateTime.UtcNow;

        public DateTime? DateTerminated { get; set; }

        [MaxLength(20)]
        public string? NationalId { get; set; }

        public string? ProfileImageUrl { get; set; }

        // Navigation
        public ICollection<Salary> Salaries { get; set; } = new List<Salary>();
        public ICollection<Payroll> Payrolls { get; set; } = new List<Payroll>();
        public ICollection<LeaveRequest> LeaveRequests { get; set; } = new List<LeaveRequest>();

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }

    public enum EmploymentStatus
    {
        Active = 1,
        Inactive = 2,
        Terminated = 3,
        OnLeave = 4
    }
}