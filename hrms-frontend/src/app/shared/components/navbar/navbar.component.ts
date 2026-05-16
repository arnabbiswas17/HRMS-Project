import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { Subscription } from 'rxjs';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, MatMenuModule, MatButtonModule, MatDividerModule, MatSnackBarModule],
  template: `
    <header class="navbar">
      <!-- Search -->
      <div class="search-wrap">
        <span class="material-icons search-icon">search</span>
        <input class="search-input" type="text" placeholder="Search..." [(ngModel)]="searchQuery" />
      </div>

      <!-- Right actions -->
      <div class="navbar-right">
        <!-- Notifications -->
        <div class="icon-btn" [matMenuTriggerFor]="notificationMenu" *ngIf="canManage">
          <span class="material-icons">notifications</span>
          <span class="notif-badge" *ngIf="notifications > 0">{{ notifications }}</span>
        </div>

        <mat-menu #notificationMenu="matMenu" class="notif-panel">
          <div class="notif-header" (click)="$event.stopPropagation()">Notifications</div>
          <mat-divider></mat-divider>
          <div class="notif-item" *ngIf="notifications > 0" [routerLink]="'/leaves'" (click)="$event.stopPropagation()">
            <span class="material-icons notif-item-icon">event_note</span>
            <span class="notif-item-text">{{ getNotificationText() }}</span>
          </div>
          <div class="notif-empty" *ngIf="notifications === 0" (click)="$event.stopPropagation()">No new notifications.</div>
        </mat-menu>

        <!-- User avatar -->
        <div class="user-btn" [matMenuTriggerFor]="userMenu">
          <div class="avatar">{{ userInitial }}</div>
          <span class="username-label">{{ username }}</span>
          <span class="material-icons chevron">expand_more</span>
        </div>

        <mat-menu #userMenu="matMenu">
          <button mat-menu-item (click)="showProfileModal = true">
            <span class="material-icons menu-icon">person</span> My Profile
          </button>
          <button mat-menu-item (click)="showPasswordModal = true">
            <span class="material-icons menu-icon">lock</span> Change Password
          </button>
          <mat-divider></mat-divider>
          <button mat-menu-item (click)="logout()">
            <span class="material-icons menu-icon">logout</span> Logout
          </button>
        </mat-menu>
      </div>
    </header>

    <!-- Profile Modal -->
    <div class="modal-overlay" *ngIf="showProfileModal" (click)="showProfileModal = false">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>My Profile</h3>
          <button class="close-btn" (click)="showProfileModal = false">
            <span class="material-icons">close</span>
          </button>
        </div>
        <div class="modal-body profile-body">
          <div class="profile-avatar">{{ userInitial }}</div>
          <div class="profile-info">
            <div class="profile-row">
              <span class="profile-label">Username</span>
              <span class="profile-value">{{ username }}</span>
            </div>
            <div class="profile-row">
              <span class="profile-label">Email</span>
              <span class="profile-value">{{ userEmail }}</span>
            </div>
            <div class="profile-row">
              <span class="profile-label">Role</span>
              <span class="role-badge">{{ userRole }}</span>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-secondary" (click)="showProfileModal = false">Close</button>
        </div>
      </div>
    </div>

    <!-- Change Password Modal -->
    <div class="modal-overlay" *ngIf="showPasswordModal" (click)="showPasswordModal = false">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>Change Password</h3>
          <button class="close-btn" (click)="showPasswordModal = false">
            <span class="material-icons">close</span>
          </button>
        </div>
        <div class="modal-body" *ngIf="!passwordSuccess">
          <div class="form-group">
            <label>Current Password</label>
            <input type="password" [(ngModel)]="passwordForm.currentPassword" placeholder="Enter current password" />
          </div>
          <div class="form-group">
            <label>New Password</label>
            <input type="password" [(ngModel)]="passwordForm.newPassword" placeholder="Enter new password" />
          </div>
          <div class="form-group">
            <label>Confirm New Password</label>
            <input type="password" [(ngModel)]="passwordForm.confirmPassword" placeholder="Confirm new password" />
          </div>
          <div class="error-msg" *ngIf="passwordError">{{ passwordError }}</div>
        </div>
        <div class="modal-footer" *ngIf="!passwordSuccess">
          <button class="btn-secondary" (click)="showPasswordModal = false; resetPasswordForm()">Cancel</button>
          <button class="btn-primary" (click)="changePassword()" [disabled]="changingPassword">
            {{ changingPassword ? 'Changing...' : 'Change Password' }}
          </button>
        </div>

        <div *ngIf="passwordSuccess" style="text-align: center; padding: 30px 24px;">
          <div style="width: 64px; height: 64px; border-radius: 50%; background: #F0FDF4; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;">
            <span class="material-icons" style="font-size: 36px; color: #16A34A;">check_circle</span>
          </div>
          <h3 style="font-size: 20px; font-weight: 700; color: #1A1F36; margin: 0 0 8px;">Password Reset Successful</h3>
          <p style="font-size: 14px; color: #6B7280; margin: 0 0 24px;">{{ passwordSuccess }}</p>
          <button type="button" class="btn-primary" style="width: 100%; display: flex; justify-content: center;" (click)="showPasswordModal = false; resetPasswordForm()" routerLink="/dashboard">
            Continue to Dashboard
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .navbar {
      height: 60px;
      background: #fff;
      border-bottom: 1px solid #E8ECF0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 24px;
      position: sticky;
      top: 0;
      z-index: 100;
      gap: 16px;
    }

    /* Search */
    .search-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #F5F7FA;
      border: 1px solid #E8ECF0;
      border-radius: 10px;
      padding: 8px 14px;
      width: 260px;
      transition: border-color 0.2s;
    }
    .search-wrap:focus-within { border-color: #2563EB; }
    .search-icon { font-size: 18px; color: #9CA3AF; }
    .search-input {
      border: none; background: none; outline: none;
      font-size: 13.5px; color: #1A1F36; width: 100%;
      font-family: inherit;
    }
    .search-input::placeholder { color: #9CA3AF; }

    /* Right side */
    .navbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-left: auto;
    }

    .icon-btn {
      position: relative;
      width: 38px; height: 38px;
      border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer;
      color: #6B7280;
      transition: background 0.15s, color 0.15s;
    }
    .icon-btn:hover { background: #F5F7FA; color: #1A1F36; }
    .icon-btn .material-icons { font-size: 22px; }

    .notif-badge {
      position: absolute; top: 4px; right: 4px;
      background: #EF4444; color: #fff;
      font-size: 9px; font-weight: 700;
      border-radius: 50%; width: 15px; height: 15px;
      display: flex; align-items: center; justify-content: center;
    }

    /* User button */
    .user-btn {
      display: flex; align-items: center; gap: 8px;
      padding: 6px 10px;
      border-radius: 10px;
      cursor: pointer;
      transition: background 0.15s;
    }
    .user-btn:hover { background: #F5F7FA; }
    .avatar {
      width: 32px; height: 32px; border-radius: 50%;
      background: linear-gradient(135deg, #2563EB, #1D4ED8);
      display: flex; align-items: center; justify-content: center;
      color: #fff; font-weight: 700; font-size: 13px;
      flex-shrink: 0;
    }
    .username-label { font-size: 13.5px; font-weight: 500; color: #1A1F36; }
    .chevron { font-size: 18px; color: #9CA3AF; }

    /* Notification panel */
    .notif-header {
      padding: 12px 16px; font-weight: 700; font-size: 14px;
      color: #1A1F36; border-bottom: 1px solid #f0f2f5;
    }
    .notif-item {
      padding: 12px 16px; display: flex; gap: 10px; align-items: center;
      cursor: pointer; transition: background 0.15s;
    }
    .notif-item:hover { background: #f8fafc; }
    .notif-item-icon { font-size: 18px; color: #2563EB; }
    .notif-item-text { font-size: 13px; color: #4b5563; }
    .notif-empty { padding: 20px 16px; text-align: center; color: #9ca3af; font-size: 13px; }
    .menu-icon { font-size: 18px; vertical-align: middle; margin-right: 6px; }

    /* Modals */
    .modal-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.45);
      display: flex; align-items: center; justify-content: center; z-index: 9999;
    }
    .modal-box {
      background: #fff; border-radius: 18px;
      width: 440px; max-width: 95vw;
      box-shadow: 0 20px 60px rgba(0,0,0,0.15);
      animation: slideUp 0.2s ease-out;
    }
    .modal-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 20px 24px; border-bottom: 1px solid #f0f2f5;
    }
    .modal-header h3 { margin: 0; font-size: 17px; font-weight: 700; color: #1A1F36; }
    .close-btn {
      background: none; border: none; cursor: pointer; color: #6b7280;
      display: flex; align-items: center; padding: 4px; border-radius: 6px;
      transition: background 0.15s;
    }
    .close-btn:hover { background: #f0f2f5; }
    .modal-body { padding: 24px; }
    .modal-footer {
      display: flex; justify-content: flex-end; gap: 10px;
      padding: 16px 24px; border-top: 1px solid #f0f2f5;
    }

    /* Profile */
    .profile-body { display: flex; flex-direction: column; align-items: center; gap: 20px; }
    .profile-avatar {
      width: 72px; height: 72px; border-radius: 50%;
      background: linear-gradient(135deg, #2563EB, #1D4ED8);
      display: flex; align-items: center; justify-content: center;
      color: #fff; font-weight: 700; font-size: 28px;
    }
    .profile-info { width: 100%; display: flex; flex-direction: column; gap: 10px; }
    .profile-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 10px 14px; background: #f8fafc; border-radius: 10px;
    }
    .profile-label { font-size: 12px; color: #6b7280; font-weight: 500; }
    .profile-value { font-size: 14px; color: #1A1F36; font-weight: 600; }
    .role-badge {
      background: #EFF6FF; color: #2563EB;
      padding: 3px 12px; border-radius: 20px;
      font-size: 12px; font-weight: 600;
    }

    /* Form */
    .form-group { margin-bottom: 14px; }
    .form-group label {
      display: block; font-size: 12px; font-weight: 600;
      color: #374151; margin-bottom: 6px;
    }
    .form-group input {
      width: 100%; padding: 10px 14px; border: 1.5px solid #e2e8f0;
      border-radius: 10px; font-size: 14px; outline: none;
      transition: border-color 0.2s; font-family: inherit;
    }
    .form-group input:focus { border-color: #2563EB; }
    .error-msg { background: #fef2f2; color: #dc2626; padding: 10px 14px; border-radius: 8px; font-size: 13px; margin-top: 8px; }
    .success-msg { background: #f0fdf4; color: #15803d; padding: 10px 14px; border-radius: 8px; font-size: 13px; margin-top: 8px; }

    .btn-secondary {
      padding: 9px 20px; background: #F5F7FA; border: 1px solid #E8ECF0;
      border-radius: 10px; font-size: 13.5px; cursor: pointer; font-family: inherit;
      color: #1A1F36; font-weight: 500;
    }
    .btn-primary {
      padding: 9px 20px; background: #2563EB;
      color: #fff; border: none; border-radius: 10px;
      font-size: 13.5px; font-weight: 600; cursor: pointer; font-family: inherit;
      transition: background 0.15s;
    }
    .btn-primary:hover { background: #1D4ED8; }
    .btn-primary:disabled { opacity: 0.55; cursor: not-allowed; }

    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class NavbarComponent implements OnInit, OnDestroy {
  notifications = 0;
  searchQuery = '';
  private notificationSub!: Subscription;

  showProfileModal = false;
  showPasswordModal = false;
  changingPassword = false;
  passwordError = '';
  passwordSuccess = '';
  passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };

  constructor(
    private authService: AuthService,
    private router: Router,
    private notificationService: NotificationService,
    private http: HttpClient,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {}

  get canManage(): boolean {
    return this.authService.hasRole('Admin', 'HR', 'Manager');
  }

  ngOnInit(): void {
    if (this.canManage) {
      this.fetchPendingCount();
      this.notificationService.startConnection();
      this.notificationSub = this.notificationService.leaveNotification$.subscribe(() => {
        this.fetchPendingCount();
      });
    }
  }

  ngOnDestroy(): void {
    if (this.notificationSub) this.notificationSub.unsubscribe();
    this.notificationService.stopConnection();
  }

  fetchPendingCount(): void {
    this.http.get<{ count: number }>(`${environment.apiUrl}/leave/pending-count`)
      .subscribe({
        next: (res) => this.notifications = res.count,
        error: (err) => console.error('Failed to fetch pending leave count', err)
      });
  }

  clearNotifications(): void { this.notifications = 0; }

  getNotificationText(): string {
    const count = this.notifications;
    const word = count === 1 ? 'one' : count === 2 ? 'two' : count === 3 ? 'three' : count === 4 ? 'four' : count === 5 ? 'five' : count.toString();
    const plural = count === 1 ? 'request' : 'requests';
    return 'You have ' + word + ' leave ' + plural + ' pending.';
  }

  get username(): string {
    return JSON.parse(localStorage.getItem('user') || '{}').username ?? 'User';
  }
  get userEmail(): string {
    return JSON.parse(localStorage.getItem('user') || '{}').email ?? '';
  }
  get userRole(): string {
    return JSON.parse(localStorage.getItem('user') || '{}').role ?? '';
  }
  get userInitial(): string {
    return this.username.charAt(0).toUpperCase();
  }

  changePassword(): void {
    this.passwordError = '';
    this.passwordSuccess = '';
    if (!this.passwordForm.currentPassword || !this.passwordForm.newPassword || !this.passwordForm.confirmPassword) {
      this.passwordError = 'All fields are required.';
      return;
    }
    if (this.passwordForm.newPassword.length < 6) {
      this.passwordError = 'New password must be at least 6 characters.';
      return;
    }
    if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
      this.passwordError = 'Passwords do not match.';
      return;
    }
    this.changingPassword = true;
    this.http.post(`${environment.apiUrl}/auth/change-password`, {
      currentPassword: this.passwordForm.currentPassword,
      newPassword: this.passwordForm.newPassword
    }).subscribe({
      next: () => {
        this.changingPassword = false;
        this.passwordSuccess = 'Password has been reset successfully.';
        this.snackBar.open('Password changed successfully!', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.changingPassword = false;
        this.passwordError = err.error?.message ?? 'Failed to change password.';
        this.cdr.detectChanges();
      }
    });
  }

  resetPasswordForm(): void {
    this.passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };
    this.passwordError = '';
    this.passwordSuccess = '';
  }

  logout(): void { this.authService.logout(); }
}