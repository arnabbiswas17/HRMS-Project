using System.ComponentModel.DataAnnotations;

namespace HRMS.API.Models
{
    public class AuditLog
    {
        [Key]
        public int Id { get; set; }

        [MaxLength(100)]
        public string Action { get; set; } = string.Empty;

        [MaxLength(100)]
        public string Entity { get; set; } = string.Empty;

        public int? EntityId { get; set; }

        [MaxLength(200)]
        public string? PerformedBy { get; set; }

        public string? OldValues { get; set; }

        public string? NewValues { get; set; }

        [MaxLength(45)]
        public string? IpAddress { get; set; }

        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    }
}