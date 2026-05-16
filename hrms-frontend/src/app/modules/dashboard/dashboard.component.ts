import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../core/services/dashboard.service';
import { Dashboard } from '../../core/models';
import { NgChartsModule } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { AuthService } from '../../core/services/auth.service';
import {
  Chart, CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, Title, Tooltip, Legend,
  ArcElement, Filler
} from 'chart.js';

Chart.register(
  CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, Title, Tooltip,
  Legend, ArcElement, Filler
);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink, NgChartsModule],
  template: `
    <div class="dash-wrap" *ngIf="dashboard; else loading">

      <!-- Page title -->
      <div class="page-header">
        <h1 class="page-title">Dashboard</h1>
        <span class="breadcrumb">Default / <span class="bc-active">Home</span></span>
      </div>

      <!-- TOP SECTION: Welcome | Stats | Donut -->
      <div class="top-section">

        <!-- Welcome card -->
        <div class="welcome-card">
          <div class="welcome-illustration">
            <svg width="110" height="100" viewBox="0 0 110 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <!-- Monitor -->
              <rect x="20" y="30" width="60" height="42" rx="5" fill="#2563EB" opacity="0.15"/>
              <rect x="24" y="34" width="52" height="34" rx="3" fill="#2563EB" opacity="0.25"/>
              <!-- Screen content lines -->
              <rect x="30" y="40" width="30" height="3" rx="1.5" fill="#2563EB" opacity="0.6"/>
              <rect x="30" y="47" width="20" height="2" rx="1" fill="#2563EB" opacity="0.4"/>
              <rect x="30" y="52" width="25" height="2" rx="1" fill="#2563EB" opacity="0.4"/>
              <!-- Stand -->
              <rect x="46" y="72" width="8" height="8" rx="2" fill="#2563EB" opacity="0.3"/>
              <rect x="38" y="79" width="24" height="3" rx="1.5" fill="#2563EB" opacity="0.3"/>
              <!-- Person -->
              <circle cx="78" cy="35" r="8" fill="#2563EB" opacity="0.7"/>
              <path d="M68 72 C68 58 88 58 88 72" fill="#2563EB" opacity="0.5"/>
              <!-- Envelope -->
              <rect x="82" y="52" width="18" height="14" rx="2" fill="#fff" stroke="#2563EB" stroke-width="1.5" opacity="0.9"/>
              <path d="M82 54 L91 62 L100 54" stroke="#2563EB" stroke-width="1.5" opacity="0.9"/>
              <!-- Stars / sparkles -->
              <circle cx="18" cy="22" r="3" fill="#2563EB" opacity="0.3"/>
              <circle cx="95" cy="20" r="2" fill="#2563EB" opacity="0.25"/>
              <path d="M10 55 L12 51 L14 55 L10 55Z" fill="#2563EB" opacity="0.2"/>
            </svg>
          </div>
          <div class="welcome-content">
            <p class="welcome-greeting">Hello {{ username }}!</p>
            <p class="welcome-msg" *ngIf="isAdminOrHR">Good morning! You have {{ dashboard.pendingLeaveRequests }} pending leave requests. Let's get started.</p>
            <p class="welcome-msg" *ngIf="!isAdminOrHR">Good morning! Let's get started.</p>
            <a class="welcome-btn" routerLink="/leaves" *ngIf="isAdminOrHR && dashboard.pendingLeaveRequests > 0">Review It</a>
          </div>
        </div>

        <!-- Attendance stats -->
        <div class="stats-col">
          <div class="stat-chip" *ngFor="let s of statChips">
            <div class="stat-chip-info">
              <span class="stat-chip-num">{{ s.value }}</span>
              <span class="stat-chip-label">{{ s.label }}</span>
            </div>
            <div class="stat-chip-icon" [style.background]="s.iconBg">
              <span class="material-icons" [style.color]="s.iconColor">{{ s.icon }}</span>
            </div>
          </div>
        </div>

        <!-- Donut chart -->
        <div class="donut-card">
          <p class="card-title">Total Employees</p>
          <div class="donut-wrap">
            <canvas baseChart
              [data]="deptChartData"
              [options]="doughnutOptions"
              type="doughnut">
            </canvas>
          </div>
          <div class="donut-legend">
            <div class="legend-item" *ngFor="let d of dashboard.departmentStats; let i = index">
              <span class="legend-dot" [style.background]="deptColors[i % deptColors.length]"></span>
              <span class="legend-name">{{ d.departmentName }}</span>
              <span class="legend-val">{{ d.employeeCount }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- MIDDLE: Payroll Trend chart -->
      <div class="chart-card">
        <div class="chart-card-header">
          <p class="card-title">Payroll Trend</p>
          <div class="chart-legend-row">
            <span class="cl-dot" style="background:#2563EB"></span> Net Payroll
          </div>
        </div>
        <div class="chart-body">
          <canvas baseChart
            [data]="payrollChartData"
            [options]="lineChartOptions"
            type="line">
          </canvas>
        </div>
      </div>

      <!-- BOTTOM: Dept table + Recent Activities -->
      <div class="bottom-grid">

        <!-- Department overview -->
        <div class="table-card">
          <div class="table-card-header">
            <p class="card-title">Department Overview</p>
          </div>
          <table class="dash-table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Employees</th>
                <th>Salary Cost</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let dept of dashboard.departmentStats">
                <td class="dept-name">{{ dept.departmentName }}</td>
                <td><span class="badge-green">{{ dept.employeeCount }}</span></td>
                <td class="salary-cell">{{ dept.totalSalaryCost | currency:'USD':'symbol':'1.0-0' }}</td>
              </tr>
              <tr *ngIf="!dashboard.departmentStats.length">
                <td colspan="3" class="empty-row">No department data</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Recent Activities -->
        <div class="activity-card">
          <div class="activity-card-header">
            <p class="card-title">Recent Activities</p>
          </div>
          <div class="activity-list">
            <div class="activity-item" *ngFor="let act of dashboard.recentActivities">
              <div class="act-icon-wrap">
                <span class="material-icons act-icon">event</span>
              </div>
              <div class="act-info">
                <p class="act-title">{{ act.action }} {{ act.entity }}</p>
                <p class="act-meta">by {{ act.performedBy }} &bull; {{ act.timestamp | date:'dd/MM/yyyy, h:mm a' }}</p>
              </div>
            </div>
            <div class="no-activity" *ngIf="!dashboard.recentActivities.length">
              <span class="material-icons no-act-icon">inbox</span>
              <p>No recent activities</p>
            </div>
          </div>
        </div>

      </div>
    </div>

    <ng-template #loading>
      <div class="loading-state">
        <div class="loader-ring"></div>
        <p>Loading dashboard...</p>
      </div>
    </ng-template>
  `,
  styles: [`
    .dash-wrap { display: flex; flex-direction: column; gap: 20px; }

    /* Page header */
    .page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 4px;
    }
    .page-title {
      font-size: 22px;
      font-weight: 700;
      color: #1A1F36;
    }
    .breadcrumb { font-size: 13px; color: #9CA3AF; }
    .bc-active { color: #6B7280; }

    /* ── TOP SECTION ── */
    .top-section {
      display: grid;
      grid-template-columns: 200px 1fr 230px;
      gap: 16px;
      align-items: start;
    }

    /* Welcome card */
    .welcome-card {
      background: linear-gradient(145deg, #EFF6FF 0%, #dbeafe 100%);
      border-radius: 16px;
      padding: 20px 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      min-height: 220px;
      justify-content: center;
    }
    .welcome-illustration { display: flex; justify-content: center; }
    .welcome-content { text-align: center; }
    .welcome-greeting {
      font-size: 14px; font-weight: 700; color: #1A1F36;
      text-transform: uppercase; letter-spacing: 0.3px;
      margin-bottom: 6px;
    }
    .welcome-msg { font-size: 12px; color: #4B5563; line-height: 1.5; margin-bottom: 14px; }
    .welcome-btn {
      display: inline-block;
      background: #2563EB; color: #fff;
      padding: 8px 20px; border-radius: 30px;
      font-size: 13px; font-weight: 600;
      text-decoration: none;
      transition: background 0.15s, transform 0.15s;
    }
    .welcome-btn:hover { background: #1D4ED8; transform: translateY(-1px); }

    /* Stats column */
    .stats-col {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .stat-chip {
      background: #fff;
      border-radius: 14px;
      padding: 16px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
      transition: transform 0.15s;
    }
    .stat-chip:hover { transform: translateY(-2px); }
    .stat-chip-num {
      display: block;
      font-size: 26px; font-weight: 800; color: #1A1F36;
      line-height: 1;
    }
    .stat-chip-label {
      display: block;
      font-size: 12px; color: #6B7280; margin-top: 4px;
    }
    .stat-chip-icon {
      width: 44px; height: 44px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
    }
    .stat-chip-icon .material-icons { font-size: 22px; }

    /* Donut card */
    .donut-card {
      background: #fff;
      border-radius: 16px;
      padding: 18px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    }
    .donut-wrap { margin: 10px auto; max-width: 160px; }
    .donut-legend { margin-top: 12px; display: flex; flex-direction: column; gap: 7px; }
    .legend-item { display: flex; align-items: center; gap: 8px; font-size: 12px; }
    .legend-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
    .legend-name { flex: 1; color: #6B7280; }
    .legend-val { font-weight: 600; color: #1A1F36; }

    /* ── CHART CARD ── */
    .chart-card {
      background: #fff;
      border-radius: 16px;
      padding: 20px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    }
    .chart-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    .chart-legend-row { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #6B7280; }
    .cl-dot { width: 8px; height: 8px; border-radius: 50%; }
    .chart-body { height: 200px; }
    .chart-body canvas { max-height: 200px; }

    /* Shared */
    .card-title { font-size: 14px; font-weight: 700; color: #1A1F36; }

    /* ── BOTTOM GRID ── */
    .bottom-grid {
      display: grid;
      grid-template-columns: 1.4fr 1fr;
      gap: 16px;
    }

    /* Table card */
    .table-card {
      background: #fff;
      border-radius: 16px;
      padding: 20px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
      overflow: hidden;
    }
    .table-card-header { margin-bottom: 14px; }
    .dash-table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
    .dash-table th {
      text-align: left; padding: 8px 12px;
      border-bottom: 1.5px solid #F0F2F5;
      color: #9CA3AF; font-weight: 600; font-size: 11px;
      text-transform: uppercase; letter-spacing: 0.5px;
    }
    .dash-table td {
      padding: 11px 12px;
      border-bottom: 1px solid #F5F7FA;
      color: #1A1F36;
    }
    .dash-table tr:last-child td { border-bottom: none; }
    .dash-table tr:hover td { background: #F9FAFB; }
    .dept-name { font-weight: 500; }
    .salary-cell { color: #6B7280; }
    .badge-green {
      background: #EFF6FF; color: #2563EB;
      padding: 3px 10px; border-radius: 20px;
      font-size: 12px; font-weight: 600;
    }
    .empty-row { text-align: center; color: #9CA3AF; padding: 24px; }

    /* Activity card */
    .activity-card {
      background: #fff;
      border-radius: 16px;
      padding: 20px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    }
    .activity-card-header { margin-bottom: 14px; }
    .activity-list { display: flex; flex-direction: column; gap: 0; }
    .activity-item {
      display: flex; gap: 12px; align-items: flex-start;
      padding: 11px 0;
      border-bottom: 1px solid #F5F7FA;
    }
    .activity-item:last-child { border-bottom: none; }
    .act-icon-wrap {
      width: 34px; height: 34px; border-radius: 10px;
      background: #EFF6FF;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .act-icon { font-size: 18px; color: #2563EB; }
    .act-title { font-size: 13px; font-weight: 500; color: #1A1F36; margin-bottom: 2px; }
    .act-meta { font-size: 11.5px; color: #9CA3AF; }

    .no-activity {
      display: flex; flex-direction: column; align-items: center;
      gap: 8px; padding: 32px 0; color: #9CA3AF;
    }
    .no-act-icon { font-size: 36px; }

    /* Loading */
    .loading-state {
      display: flex; flex-direction: column; align-items: center;
      gap: 16px; padding: 80px 0; color: #6B7280;
    }
    .loader-ring {
      width: 40px; height: 40px; border-radius: 50%;
      border: 3px solid #EFF6FF;
      border-top-color: #2563EB;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class DashboardComponent implements OnInit {
  dashboard: Dashboard | null = null;

  deptColors = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#EC4899'];

  payrollChartData: ChartData<'line'> = { labels: [], datasets: [] };
  deptChartData: ChartData<'doughnut'> = { labels: [], datasets: [] };

  lineChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { mode: 'index', intersect: false }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#9CA3AF', font: { size: 11 } } },
      y: {
        beginAtZero: true,
        grid: { color: '#F0F2F5' },
        ticks: { color: '#9CA3AF', font: { size: 11 }, callback: (v) => '$' + Number(v).toLocaleString() }
      }
    }
  };

  doughnutOptions: any = {
    responsive: true,
    cutout: '72%',
    plugins: { legend: { display: false } }
  };

  statChips: { value: number | string; label: string; icon: string; iconBg: string; iconColor: string }[] = [];

  constructor(
    private dashboardService: DashboardService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) { }

  get username(): string {
    const u = JSON.parse(localStorage.getItem('user') || '{}').username ?? 'User';
    return u.charAt(0).toUpperCase() + u.slice(1);
  }

  get isAdminOrHR(): boolean {
    return this.authService.hasRole('Admin', 'HR');
  }

  ngOnInit(): void {
    this.dashboardService.getDashboard().subscribe({
      next: (data) => {
        setTimeout(() => {
          if (data) {
            this.dashboard = data;
            this.buildStatChips(data);
            this.buildCharts(data);
            this.cdr.detectChanges();
          }
        });
      },
      error: (err) => {
        console.error('Dashboard API failed:', err);
        if (err.status === 401) this.authService.logout();
      }
    });
  }

  private buildStatChips(data: Dashboard): void {
    const absent = Math.max(0, data.totalEmployees - data.activeEmployees);
    this.statChips = [
      {
        value: data.activeEmployees,
        label: 'Total Present',
        icon: 'people',
        iconBg: '#EFF6FF',
        iconColor: '#2563EB'
      },
      {
        value: absent,
        label: 'Total Absent',
        icon: 'person_off',
        iconBg: '#FEF3C7',
        iconColor: '#F59E0B'
      },
      {
        value: data.onLeaveEmployees,
        label: 'Total On Leave',
        icon: 'event_note',
        iconBg: '#EFF6FF',
        iconColor: '#3B82F6'
      }
    ];
  }

  private buildCharts(data: Dashboard): void {
    this.payrollChartData = {
      labels: data.payrollTrend.map(t => t.month),
      datasets: [{
        data: data.payrollTrend.map(t => t.totalPayroll),
        label: 'Net Payroll',
        borderColor: '#2563EB',
        backgroundColor: 'rgba(29,180,123,0.08)',
        fill: true,
        tension: 0.45,
        pointBackgroundColor: '#2563EB',
        pointRadius: 4,
        pointHoverRadius: 6,
        borderWidth: 2.5
      }]
    };

    this.deptChartData = {
      labels: data.departmentStats.map(d => d.departmentName),
      datasets: [{
        data: data.departmentStats.map(d => d.employeeCount),
        backgroundColor: this.deptColors,
        borderWidth: 0,
        hoverOffset: 4
      }]
    };
  }
}