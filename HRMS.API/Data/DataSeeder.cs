using HRMS.API.Models;
using BCrypt.Net;

namespace HRMS.API.Data
{
    public static class DataSeeder
    {
        public static async Task SeedAsync(HRMSDbContext context)
        {
            // Seed Departments
            if (!context.Departments.Any())
            {
                context.Departments.AddRange(
                    new Department { Name = "Human Resources", Description = "HR Department" },
                    new Department { Name = "Information Technology", Description = "IT Department" },
                    new Department { Name = "Finance", Description = "Finance Department" },
                    new Department { Name = "Operations", Description = "Operations Department" },
                    new Department { Name = "Marketing", Description = "Marketing Department" }
                );
                await context.SaveChangesAsync();
            }

            // Seed Admin User
            if (!context.Users.Any())
            {
                context.Users.AddRange(
                    new User
                    {
                        Username = "admin",
                        Email = "admin@hrms.com",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                        Role = UserRole.Admin,
                        IsActive = true
                    },
                    new User
                    {
                        Username = "hrmanager",
                        Email = "hr@hrms.com",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Hr@123456"),
                        Role = UserRole.HR,
                        IsActive = true
                    },
                    // Employee login accounts
                    new User
                    {
                        Username = "john.smith",
                        Email = "john.smith@company.com",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Employee@123"),
                        Role = UserRole.Employee,
                        IsActive = true
                    },
                    new User
                    {
                        Username = "sarah.johnson",
                        Email = "sarah.johnson@company.com",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Employee@123"),
                        Role = UserRole.Employee,
                        IsActive = true
                    },
                    new User
                    {
                        Username = "michael.brown",
                        Email = "michael.brown@company.com",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Employee@123"),
                        Role = UserRole.Employee,
                        IsActive = true
                    }
                );
                await context.SaveChangesAsync();
            }

            // Seed Sample Employees
            if (!context.Employees.Any())
            {
                var itDept = context.Departments.First(d => d.Name == "Information Technology");
                var hrDept = context.Departments.First(d => d.Name == "Human Resources");
                var finDept = context.Departments.First(d => d.Name == "Finance");

                var employees = new List<Employee>
                {
                    new Employee
                    {
                        FirstName = "John", LastName = "Smith",
                        Email = "john.smith@company.com", Phone = "+1-555-0101",
                        Gender = "Male",
                        Position = "Senior Developer", DepartmentId = itDept.Id,
                        AccountNumber = "1234567890", BankName = "Chase Bank",
                        Status = EmploymentStatus.Active,
                        DateOfBirth = new DateTime(1990, 5, 15),
                        DateHired = new DateTime(2020, 1, 10)
                    },
                    new Employee
                    {
                        FirstName = "Sarah", LastName = "Johnson",
                        Email = "sarah.johnson@company.com", Phone = "+1-555-0102",
                        Gender = "Female",
                        Position = "HR Specialist", DepartmentId = hrDept.Id,
                        AccountNumber = "0987654321", BankName = "Bank of America",
                        Status = EmploymentStatus.Active,
                        DateOfBirth = new DateTime(1988, 3, 22),
                        DateHired = new DateTime(2019, 6, 1)
                    },
                    new Employee
                    {
                        FirstName = "Michael", LastName = "Brown",
                        Email = "michael.brown@company.com", Phone = "+1-555-0103",
                        Gender = "Male",
                        Position = "Financial Analyst", DepartmentId = finDept.Id,
                        AccountNumber = "1122334455", BankName = "Wells Fargo",
                        Status = EmploymentStatus.Active,
                        DateOfBirth = new DateTime(1992, 11, 8),
                        DateHired = new DateTime(2021, 3, 15)
                    }
                };

                context.Employees.AddRange(employees);
                await context.SaveChangesAsync();

                // Seed Salaries
                foreach (var emp in employees)
                {
                    context.Salaries.Add(new Salary
                    {
                        EmployeeId = emp.Id,
                        BasicSalary = emp.Position.Contains("Senior") ? 8000 : 5000,
                        HousingAllowance = 1000,
                        TransportAllowance = 500,
                        MedicalAllowance = 300,
                        OtherAllowances = 200,
                        TaxDeduction = emp.Position.Contains("Senior") ? 1200 : 750,
                        SocialSecurityDeduction = 250,
                        OtherDeductions = 0,
                        EffectiveDate = DateTime.UtcNow.AddMonths(-6),
                        IsActive = true
                    });
                }
                await context.SaveChangesAsync();
            }
        }
    }
}