using HRMS.API.Models;
using System.ComponentModel.DataAnnotations;

namespace HRMS.API.DTOs
{
    public class PayrollGenerateDto
    {
        [Required, Range(1, 12)]
        public int Month { get; set; }

        [Required, Range(2000, 2100)]
        public int Year { get; set; }

        public List<int>? EmployeeIds { get; set; } // null = all employees
    }

    public class PayrollResponseDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string? EmployeeName { get; set; }
        public string? DepartmentName { get; set; }
        public string? Position { get; set; }
        public int Month { get; set; }
        public int Year { get; set; }
        public string MonthName => new DateTime(Year, Month, 1).ToString("MMMM yyyy");
        public decimal BasicSalary { get; set; }
        public decimal TotalAllowances { get; set; }
        public decimal GrossSalary { get; set; }
        public decimal TaxDeduction { get; set; }
        public decimal SocialSecurityDeduction { get; set; }
        public decimal OtherDeductions { get; set; }
        public decimal TotalDeductions { get; set; }
        public decimal Bonus { get; set; }
        public decimal NetSalary { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime ProcessedDate { get; set; }
        public DateTime? PaidDate { get; set; }
        public string? Notes { get; set; }
    }

    public class PayrollSummaryDto
    {
        public int Month { get; set; }
        public int Year { get; set; }
        public string MonthName => new DateTime(Year, Month, 1).ToString("MMMM yyyy");
        public int TotalEmployees { get; set; }
        public decimal TotalGrossSalary { get; set; }
        public decimal TotalDeductions { get; set; }
        public decimal TotalBonus { get; set; }
        public decimal TotalNetSalary { get; set; }
        public string Status { get; set; } = string.Empty;
    }
}