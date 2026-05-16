import { Component, Input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  roles?: string[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule],
  template: `
    <aside class="sidebar">
      <!-- Logo -->
      <div class="sidebar-header">
        <div class="logo">
          <div class="logo-mark">
            <span class="material-icons">people_alt</span>
          </div>
          <span class="logo-text">HRMS</span>
        </div>
      </div>

      <!-- Navigation -->
      <nav class="sidebar-nav">
        <a
          *ngFor="let item of filteredNavItems"
          [routerLink]="item.route"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: item.route === '/dashboard' }"
          class="nav-item">
          <span class="material-icons nav-icon">{{ item.icon }}</span>
          <span class="nav-label">{{ item.label }}</span>
        </a>
      </nav>
    </aside>
  `,
  styles: [`
    .sidebar {
      width: var(--sidebar-width, 240px);
      height: 100vh;
      background: #fff;
      position: fixed;
      left: 0; top: 0;
      display: flex;
      flex-direction: column;
      border-right: 1px solid var(--border, #E8ECF0);
      z-index: 1000;
      overflow-y: auto;
      overflow-x: hidden;
    }

    .sidebar-header {
      padding: 20px 20px 16px;
      border-bottom: 1px solid var(--border, #E8ECF0);
      flex-shrink: 0;
    }
    .logo {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .logo-mark {
      width: 28px; height: 28px;
      background: #2563EB;
      border-radius: 7px;
      display: flex; align-items: center; justify-content: center;
      color: #fff;
      box-shadow: 0 2px 6px rgba(37,99,235,0.25);
    }
    .logo-mark .material-icons { font-size: 18px; }
    .logo-text {
      font-size: 20px;
      font-weight: 700;
      color: #1A1F36;
      letter-spacing: -0.3px;
    }

    .sidebar-nav {
      flex: 1;
      padding: 20px 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 10px;
      color: #6B7280;
      text-decoration: none;
      font-size: 14px;
      font-weight: 500;
      transition: all 0.15s ease;
      cursor: pointer;
    }
    .nav-item:hover {
      background: #F5F7FA;
      color: #1A1F36;
    }
    .nav-item.active {
      background: #EFF6FF;
      color: #2563EB;
    }
    .nav-item.active .nav-icon {
      color: #2563EB;
    }

    .nav-icon {
      font-size: 20px;
      color: #9CA3AF;
      transition: color 0.15s;
      flex-shrink: 0;
    }
    .nav-item:hover .nav-icon { color: #1A1F36; }
    .nav-label { flex: 1; }
  `]
})
export class SidebarComponent {
  @Input() collapsed = false;

  navItems: NavItem[] = [
    { label: 'Overview', icon: 'grid_view', route: '/dashboard' },
    { label: 'Employees', icon: 'people_alt', route: '/employees' },
    { label: 'Payroll', icon: 'payments', route: '/payroll', roles: ['Admin', 'HR'] },
    { label: 'Leave', icon: 'event_note', route: '/leaves' },
    { label: 'Salary', icon: 'account_balance_wallet', route: '/salary', roles: ['Admin', 'HR'] },
    { label: 'Departments', icon: 'corporate_fare', route: '/departments', roles: ['Admin'] },
  ];

  constructor(private authService: AuthService) { }

  get filteredNavItems(): NavItem[] {
    return this.navItems.filter(item =>
      !item.roles || this.authService.hasRole(...item.roles)
    );
  }
}