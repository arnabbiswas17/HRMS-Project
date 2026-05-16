import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Subject, BehaviorSubject } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private hubConnection: signalR.HubConnection | undefined;
  
  // Subject that emits whenever a leave notification is received
  private leaveNotificationSubject = new Subject<void>();
  public leaveNotification$ = this.leaveNotificationSubject.asObservable();

  public startConnection(): void {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      return;
    }

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl('http://localhost:5062/hubs/notifications')
      .withAutomaticReconnect()
      .build();

    this.hubConnection
      .start()
      .then(() => {
        console.log('SignalR connection started');
        this.addListeners();
      })
      .catch(err => console.log('Error while starting connection: ' + err));
  }

  public stopConnection(): void {
    if (this.hubConnection) {
      this.hubConnection.stop();
    }
  }

  private addListeners(): void {
    if (!this.hubConnection) return;
    
    this.hubConnection.on('ReceiveLeaveNotification', () => {
      this.leaveNotificationSubject.next();
    });
  }
}
