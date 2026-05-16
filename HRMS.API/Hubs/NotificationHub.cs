using Microsoft.AspNetCore.SignalR;
using System.Threading.Tasks;

namespace HRMS.API.Hubs
{
    public class NotificationHub : Hub
    {
        // Clients can explicitly join groups if needed, but for our simple use case,
        // we can broadcast messages to all connected clients, and the Angular client 
        // will filter them based on user roles, or we can broadcast only to "Admin" groups.
        // For simplicity and immediate reliability, we'll expose a generic Send method 
        // or just rely on the IHubContext from the controllers.
        
        public override async Task OnConnectedAsync()
        {
            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            await base.OnDisconnectedAsync(exception);
        }
    }
}
