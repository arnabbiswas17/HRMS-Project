using System.ComponentModel.DataAnnotations;

namespace HRMS.API.DTOs
{
    public class SalaryCreateDto
    {
        [Required]
        public int EmployeeId { get; set; }

        [Required, Range(0, double.MaxValue)]
        public decimal BasicSalary { get; set; }

        public decimal HousingAllowance { get; set; }
        public decimal TransportAllowance { get; set; }
        public decimal MedicalAllowance { get; set; }
        public decimal OtherAllowances { get; set; }
        public decimal TaxDeduction { get; set; }
        public decimal SocialSecurityDeduction { get; set; }
        public decimal OtherDeductions { get; set; }

        [Required]
        public DateTime EffectiveDate { get; set; }

        public string? Notes { get; set; }
    }

    public class SalaryResponseDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string? EmployeeName { get; set; }
        public string? DepartmentName { get; set; }
        public decimal BasicSalary { get; set; }
        public decimal HousingAllowance { get; set; }
        public decimal TransportAllowance { get; set; }
        public decimal MedicalAllowance { get; set; }
        public decimal OtherAllowances { get; set; }
        public decimal GrossSalary { get; set; }
        public decimal TaxDeduction { get; set; }
        public decimal SocialSecurityDeduction { get; set; }
        public decimal OtherDeductions { get; set; }
        public decimal TotalDeductions { get; set; }
        public decimal NetSalary { get; set; }
        public bool IsActive { get; set; }
        public DateTime EffectiveDate { get; set; }
        public string? Notes { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class BonusDto
    {
        [Required]
        public int EmployeeId { get; set; }

        [Required, Range(0, double.MaxValue)]
        public decimal Amount { get; set; }

        public string? Reason { get; set; }
        public int Month { get; set; }
        public int Year { get; set; }
    }
}