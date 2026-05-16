using HRMS.API.Models;
using System.ComponentModel.DataAnnotations;

namespace HRMS.API.DTOs
{
    public class EmployeeCreateDto
    {
        [Required, MaxLength(100)]
        public string FirstName { get; set; } = string.Empty;

        [Required, MaxLength(100)]
        public string LastName { get; set; } = string.Empty;

        [Required, EmailAddress]
        public string Email { get; set; } = string.Empty;

        public string? Phone { get; set; }
        public string? Address { get; set; }
        public string? Gender { get; set; }

        [Required]
        public string Position { get; set; } = string.Empty;

        [Required]
        public int DepartmentId { get; set; }

        public string? AccountNumber { get; set; }
        public string? BankName { get; set; }
        public EmploymentStatus Status { get; set; } = EmploymentStatus.Active;
        public DateTime DateOfBirth { get; set; }
        [Required]
        public DateTime DateHired { get; set; }
        public string? NationalId { get; set; }
    }

    public class EmployeeUpdateDto : EmployeeCreateDto
    {
        public int Id { get; set; }
    }

    public class EmployeeResponseDto
    {
        public int Id { get; set; }
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string FullName => $"{FirstName} {LastName}";
        public string Email { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public string? Address { get; set; }
        public string? Gender { get; set; }
        public string Position { get; set; } = string.Empty;
        public int DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public string? AccountNumber { get; set; }
        public string? BankName { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime DateOfBirth { get; set; }
        public DateTime DateHired { get; set; }
        public string? NationalId { get; set; }
        public decimal? CurrentSalary { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class EmployeeFilterDto
    {
        public string? SearchTerm { get; set; }
        public int? DepartmentId { get; set; }
        public EmploymentStatus? Status { get; set; }
        public string? Position { get; set; }
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 10;
        public string SortBy { get; set; } = "FirstName";
        public bool SortDescending { get; set; } = false;
    }
}