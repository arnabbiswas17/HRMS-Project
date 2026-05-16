using HRMS.API.Models;
using Microsoft.Extensions.Options;
using System.Net;
using System.Net.Mail;

namespace HRMS.API.Services
{
    public interface IEmailService
    {
        Task SendPayslipAsync(string toEmail, string employeeName, 
                              int month, int year, decimal netSalary, int employeeId);
        Task SendLeaveStatusAsync(string toEmail, string employeeName,
                                  string leaveType, string status, string? comments);
        Task SendWelcomeEmailAsync(string toEmail, string employeeName,
                                   string tempPassword);
        Task SendPasswordResetAsync(string toEmail, string resetLink);
        Task SendCustomAsync(string toEmail, string subject, string body);
        
    }

    public class EmailService : IEmailService
    {
        private readonly EmailSettings _settings;
        private readonly ILogger<EmailService> _logger;

        public EmailService(
            IOptions<EmailSettings> settings,
            ILogger<EmailService> logger)
        {
            _settings = settings.Value;
            _logger = logger;
        }

        // ── Core Send Method ─────────────────────────────
        private async Task SendEmailAsync(
            string toEmail,
            string toName,
            string subject,
            string htmlBody)
        {
            try
            {
                using var client = new SmtpClient(_settings.SmtpHost, _settings.SmtpPort)
                {
                    EnableSsl = true,
                    Credentials = new NetworkCredential(
                        _settings.SenderEmail,
                        _settings.AppPassword)
                };

                var message = new MailMessage
                {
                    From = new MailAddress(
                        _settings.SenderEmail,
                        _settings.SenderName),
                    Subject = subject,
                    Body = htmlBody,
                    IsBodyHtml = true
                };

                message.To.Add(new MailAddress(toEmail, toName));

                await client.SendMailAsync(message);
                _logger.LogInformation("Email sent to {Email}", toEmail);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send email to {Email}", toEmail);
                throw;
            }
        }

        // ── Payslip Notification ─────────────────────────
        public async Task SendPayslipAsync(
            string toEmail,
            string employeeName,
            int month,
            int year,
            decimal netSalary,
            int employeeId)
        {
            var monthName = new DateTime(year, month, 1).ToString("MMMM yyyy");
            var subject = $"Your Payslip for {monthName}";
            var body = $@"
                <div style='font-family: ""Inter"", ""Roboto"", ""Segoe UI"", sans-serif; max-width: 600px; margin: 0 auto; color: #1A1F36;'>
                    <div style='background: #1A1F36; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; border-bottom: 4px solid #2563EB;'>
                        <h1 style='color: white; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;'>HRMS</h1>
                        <p style='color: #9CA3AF; margin: 5px 0 0; font-size: 14px;'>
                            Payslip Notification
                        </p>
                    </div>
                    <div style='background: #ffffff; padding: 30px; border: 1px solid #E5E7EB; border-top: none;'>
                        <p style='font-size: 16px; margin-top: 0;'>Dear <strong>{employeeName}</strong>,</p>
                        <p style='color: #4B5563; line-height: 1.5;'>Your payslip for <strong>{monthName}</strong> is ready.</p>

                        <div style='background: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 8px;
                                    padding: 24px; margin: 24px 0; text-align: center;'>
                            <p style='color: #166534; font-size: 14px; font-weight: 600; margin: 0; text-transform: uppercase; letter-spacing: 0.5px;'>Net Salary</p>
                            <h2 style='color: #15803D; font-size: 36px; font-weight: 800; margin: 10px 0;'>
                                ${netSalary:N0}
                            </h2>
                            <p style='color: #166534; margin: 0; font-size: 14px; opacity: 0.8;'>{monthName}</p>
                        </div>

                        <p style='color: #4B5563; line-height: 1.5;'>Please log in to HRMS to view your full payslip details.</p>
                        <div style='text-align: center; margin-top: 30px; margin-bottom: 10px;'>
                            <a href='http://localhost:4200/employees/{employeeId}?tab=payroll'
                               style='display: inline-block; background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
                                      color: white; padding: 14px 28px; border-radius: 8px;
                                      text-decoration: none; font-weight: 600; font-size: 15px; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);'>
                                View Payslip
                            </a>
                        </div>
                    </div>
                    <div style='background: #F9FAFB; padding: 20px; text-align: center;
                                border-radius: 0 0 10px 10px; border: 1px solid #E5E7EB; border-top: none;'>
                        <p style='color: #9CA3AF; font-size: 12px; margin: 0;'>
                            This is an automated message from HRMS. Please do not reply.
                        </p>
                    </div>
                </div>";

            await SendEmailAsync(toEmail, employeeName, subject, body);
        }

        // ── Leave Status Notification ────────────────────
        public async Task SendLeaveStatusAsync(
            string toEmail,
            string employeeName,
            string leaveType,
            string status,
            string? comments)
        {
            var isApproved = status == "Approved";
            var statusColor = isApproved ? "#15803D" : "#DC2626";
            var statusBg = isApproved ? "#F0FDF4" : "#FEF2F2";
            var statusBorder = isApproved ? "#BBF7D0" : "#FECACA";
            var statusText = status.ToUpper();
            var subject = $"Leave Request {status}";

            var body = $@"
                <div style='font-family: ""Inter"", ""Roboto"", ""Segoe UI"", sans-serif; max-width: 600px; margin: 0 auto; color: #1A1F36;'>
                    <div style='background: #1A1F36; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; border-bottom: 4px solid #2563EB;'>
                        <h1 style='color: white; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;'>HRMS</h1>
                        <p style='color: #9CA3AF; margin: 5px 0 0; font-size: 14px;'>
                            Leave Request Update
                        </p>
                    </div>
                    <div style='background: #ffffff; padding: 30px; border: 1px solid #E5E7EB; border-top: none;'>
                        <p style='font-size: 16px; margin-top: 0;'>Dear <strong>{employeeName}</strong>,</p>
                        <p style='color: #4B5563; line-height: 1.5;'>Your <strong>{leaveType}</strong> leave request has been reviewed.</p>

                        <div style='background: {statusBg}; border: 1px solid {statusBorder}; border-radius: 8px;
                                    padding: 24px; margin: 24px 0; text-align: center;'>
                            <p style='color: {statusColor}; font-size: 13px; font-weight: 600; margin: 0; text-transform: uppercase; letter-spacing: 0.5px;'>Status</p>
                            <h3 style='color: {statusColor}; font-size: 24px; font-weight: 700; margin: 8px 0 0 0;'>{statusText}</h3>
                        </div>

                        {(string.IsNullOrEmpty(comments) ? "" : $@"
                        <div style='background: #F9FAFB; border-left: 4px solid #2563EB;
                                    padding: 16px; border-radius: 0 8px 8px 0; margin-bottom: 24px;'>
                            <strong style='color: #374151; font-size: 14px;'>Manager Comments:</strong>
                            <p style='color: #4B5563; margin: 8px 0 0 0; line-height: 1.5;'>{comments}</p>
                        </div>")}

                        <div style='text-align: center; margin-top: 30px; margin-bottom: 10px;'>
                            <a href='http://localhost:4200/leaves'
                               style='display: inline-block; background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
                                      color: white; padding: 14px 28px; border-radius: 8px;
                                      text-decoration: none; font-weight: 600; font-size: 15px; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);'>
                                View Leave Details
                            </a>
                        </div>
                    </div>
                    <div style='background: #F9FAFB; padding: 20px; text-align: center;
                                border-radius: 0 0 10px 10px; border: 1px solid #E5E7EB; border-top: none;'>
                        <p style='color: #9CA3AF; font-size: 12px; margin: 0;'>
                            This is an automated message from HRMS. Please do not reply.
                        </p>
                    </div>
                </div>";

            await SendEmailAsync(toEmail, employeeName, subject, body);
        }

        // ── Welcome Email ────────────────────────────────
        public async Task SendWelcomeEmailAsync(
            string toEmail,
            string employeeName,
            string tempPassword)
        {
            var subject = "Welcome to HRMS";
            var body = $@"
                <div style='font-family: ""Inter"", ""Roboto"", ""Segoe UI"", sans-serif; max-width: 600px; margin: 0 auto; color: #1A1F36;'>
                    <div style='background: #1A1F36; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; border-bottom: 4px solid #2563EB;'>
                        <h1 style='color: white; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;'>HRMS</h1>
                        <p style='color: #9CA3AF; margin: 5px 0 0; font-size: 14px;'>
                            Welcome Aboard
                        </p>
                    </div>
                    <div style='background: #ffffff; padding: 30px; border: 1px solid #E5E7EB; border-top: none;'>
                        <h2 style='color: #111827; margin-top: 0; font-size: 20px;'>Hello {employeeName},</h2>
                        <p style='color: #4B5563; line-height: 1.5;'>Your HRMS account has been created. Here are your credentials to get started:</p>

                        <div style='background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px;
                                    padding: 24px; margin: 24px 0;'>
                            <div style='margin-bottom: 12px;'>
                                <span style='color: #64748B; font-size: 13px; font-weight: 600; text-transform: uppercase;'>Email</span>
                                <p style='margin: 4px 0 0 0; font-size: 15px; font-weight: 500; color: #0F172A;'>{toEmail}</p>
                            </div>
                            <div>
                                <span style='color: #64748B; font-size: 13px; font-weight: 600; text-transform: uppercase;'>Temporary Password</span>
                                <p style='margin: 4px 0 0 0; font-size: 15px;'>
                                    <code style='background: #E2E8F0; padding: 4px 10px; border-radius: 4px; color: #0F172A; font-family: monospace; font-size: 14px;'>{tempPassword}</code>
                                </p>
                            </div>
                        </div>

                        <div style='background: #FEF2F2; border-left: 4px solid #EF4444; padding: 12px 16px; border-radius: 0 8px 8px 0; margin-bottom: 24px;'>
                            <p style='color: #B91C1C; margin: 0; font-size: 14px;'>
                                <strong>Important:</strong> Please change your password immediately after your first login.
                            </p>
                        </div>

                        <div style='text-align: center; margin-top: 30px; margin-bottom: 10px;'>
                            <a href='http://localhost:4200/login'
                               style='display: inline-block; background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
                                      color: white; padding: 14px 28px; border-radius: 8px;
                                      text-decoration: none; font-weight: 600; font-size: 15px; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);'>
                                Login to HRMS
                            </a>
                        </div>
                    </div>
                    <div style='background: #F9FAFB; padding: 20px; text-align: center;
                                border-radius: 0 0 10px 10px; border: 1px solid #E5E7EB; border-top: none;'>
                        <p style='color: #9CA3AF; font-size: 12px; margin: 0;'>
                            This is an automated message from HRMS. Please do not reply.
                        </p>
                    </div>
                </div>";

            await SendEmailAsync(toEmail, employeeName, subject, body);
        }

        // ── Password Reset ───────────────────────────────
        public async Task SendPasswordResetAsync(string toEmail, string resetLink)
        {
            var subject = "Password Reset Request";
            var body = $@"
                <div style='font-family: ""Inter"", ""Roboto"", ""Segoe UI"", sans-serif; max-width: 600px; margin: 0 auto; color: #1A1F36;'>
                    <div style='background: #1A1F36; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; border-bottom: 4px solid #2563EB;'>
                        <h1 style='color: white; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;'>HRMS</h1>
                        <p style='color: #9CA3AF; margin: 5px 0 0; font-size: 14px;'>
                            Security Notification
                        </p>
                    </div>
                    <div style='background: #ffffff; padding: 30px; border: 1px solid #E5E7EB; border-top: none;'>
                        <h2 style='color: #111827; margin-top: 0; font-size: 20px;'>Password Reset Request</h2>
                        <p style='color: #4B5563; line-height: 1.5;'>We received a request to reset your password. Click the button below to choose a new one.</p>
                        
                        <div style='background: #F3F4F6; border-left: 4px solid #6B7280; padding: 12px 16px; border-radius: 0 8px 8px 0; margin: 24px 0;'>
                            <p style='color: #4B5563; margin: 0; font-size: 14px;'>
                                This link will expire in <strong>1 hour</strong>.
                            </p>
                        </div>

                        <div style='text-align: center; margin-top: 30px; margin-bottom: 20px;'>
                            <a href='{resetLink}'
                               style='display: inline-block; background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
                                      color: white; padding: 14px 28px; border-radius: 8px;
                                      text-decoration: none; font-weight: 600; font-size: 15px; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);'>
                                Reset Password
                            </a>
                        </div>
                        
                        <p style='color: #6B7280; font-size: 13px; margin-top: 24px; border-top: 1px solid #E5E7EB; padding-top: 20px;'>
                            If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.
                        </p>
                    </div>
                    <div style='background: #F9FAFB; padding: 20px; text-align: center;
                                border-radius: 0 0 10px 10px; border: 1px solid #E5E7EB; border-top: none;'>
                        <p style='color: #9CA3AF; font-size: 12px; margin: 0;'>
                            This is an automated message from HRMS. Please do not reply.
                        </p>
                    </div>
                </div>";

            await SendEmailAsync(toEmail, "User", subject, body);
        }

        // ── Custom Email ─────────────────────────────────
        public async Task SendCustomAsync(
            string toEmail,
            string subject,
            string body)
        {
            await SendEmailAsync(toEmail, toEmail, subject, body);
        }
    }
}