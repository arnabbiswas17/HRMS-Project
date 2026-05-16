import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EmployeeService } from '../../../core/services/employee.service';
import { SalaryService } from '../../../core/services/salary.service';
import { PayrollService } from '../../../core/services/payroll.service';
import { AuthService } from '../../../core/services/auth.service';
import { Employee, Salary, Payroll } from '../../../core/models';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';

@Component({
  selector: 'app-employee-detail',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    MatCardModule, MatTabsModule, MatButtonModule,
    MatChipsModule, MatTableModule, MatProgressBarModule
  ],
  template: `
    <div class="detail-page" *ngIf="employee; else loading">

      <div class="detail-header">
        <button class="btn-back" routerLink="/employees">
          <span class="material-icons">arrow_back</span> Back
        </button>
        <button class="btn-edit" [routerLink]="['/employees', employee.id, 'edit']"
                *ngIf="canEditProfile">
          <span class="material-icons">edit</span> Edit
        </button>
      </div>

      <div class="profile-card">
        <div class="profile-avatar">{{ employee.firstName.charAt(0) }}</div>
        <div class="profile-info">
          <h2>{{ employee.fullName }}</h2>
          <p class="position">{{ employee.position }}</p>
          <p class="dept"><span class="material-icons">business</span> {{ employee.departmentName }}</p>
          <span class="status-badge"
                [ngClass]="'status-' + employee.status.toLowerCase()">
            {{ employee.status }}
          </span>
        </div>
        <div class="profile-stats">
          <div class="stat-item">
            <span class="stat-val">
              {{ employee.dateHired | date:'dd/MM/yyyy' }}
            </span>
            <span class="stat-lbl">Joined</span>
          </div>
          <div class="stat-item">
            <span class="stat-val">
              {{ getYearsOfService() }}
            </span>
            <span class="stat-lbl">Years</span>
          </div>
          <div class="stat-item" *ngIf="isOwnProfile || !isEmployee">
            <span class="stat-val">
              \${{ (employee.currentSalary ?? 0) | number:'1.0-0' }}
            </span>
            <span class="stat-lbl">Net Salary</span>
          </div>
        </div>
      </div>

      <mat-tab-group class="detail-tabs" [selectedIndex]="selectedTabIndex" (selectedIndexChange)="selectedTabIndex = $event">

        <mat-tab>
          <ng-template mat-tab-label>
            <span class="material-icons tab-icon">person</span> Personal Info
          </ng-template>
          <div class="tab-content">
            <div class="info-grid">
              <div class="info-item">
                <span class="info-label">Full Name</span>
                <span class="info-value">{{ employee.fullName }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Email</span>
                <span class="info-value">{{ employee.email }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Phone</span>
                <span class="info-value">{{ employee.phone || '—' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Gender</span>
                <span class="info-value">{{ employee.gender || '—' }}</span>
              </div>
              <div class="info-item" *ngIf="isOwnProfile || !isEmployee">
                <span class="info-label">Address</span>
                <span class="info-value">{{ employee.address || '—' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Date of Birth</span>
                <span class="info-value">
                  {{ employee.dateOfBirth | date:'dd/MM/yyyy' }}
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">National ID</span>
                <span class="info-value">{{ employee.nationalId || '—' }}</span>
              </div>
              <div class="info-item" *ngIf="isOwnProfile || !isEmployee">
                <span class="info-label">Bank Name</span>
                <span class="info-value">{{ employee.bankName || '—' }}</span>
              </div>
              <div class="info-item" *ngIf="isOwnProfile || !isEmployee">
                <span class="info-label">Account Number</span>
                <span class="info-value">{{ employee.accountNumber || '—' }}</span>
              </div>
            </div>
          </div>
        </mat-tab>

        <mat-tab *ngIf="isOwnProfile || !isEmployee">
          <ng-template mat-tab-label>
            <span class="material-icons tab-icon">payments</span> Salary History
          </ng-template>
          <div class="tab-content">
            <table mat-table [dataSource]="salaries" class="hrms-table">
              <ng-container matColumnDef="effectiveDate">
                <th mat-header-cell *matHeaderCellDef>Effective Date</th>
                <td mat-cell *matCellDef="let s">
                  {{ s.effectiveDate | date:'dd/MM/yyyy' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="basic">
                <th mat-header-cell *matHeaderCellDef>Basic</th>
                <td mat-cell *matCellDef="let s">
                  \${{ s.basicSalary | number:'1.0-0' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="gross">
                <th mat-header-cell *matHeaderCellDef>Gross</th>
                <td mat-cell *matCellDef="let s">
                  \${{ s.grossSalary | number:'1.0-0' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="deductions">
                <th mat-header-cell *matHeaderCellDef>Deductions</th>
                <td mat-cell *matCellDef="let s">
                  -\${{ s.totalDeductions | number:'1.0-0' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="net">
                <th mat-header-cell *matHeaderCellDef>Net</th>
                <td mat-cell *matCellDef="let s">
                  <strong>\${{ s.netSalary | number:'1.0-0' }}</strong>
                </td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Status</th>
                <td mat-cell *matCellDef="let s">
                  <span class="badge-green" *ngIf="s.isActive">Active</span>
                  <span class="badge-grey" *ngIf="!s.isActive">Inactive</span>
                </td>
              </ng-container>
              <tr mat-header-row
                  *matHeaderRowDef="salaryColumns"></tr>
              <tr mat-row
                  *matRowDef="let row; columns: salaryColumns;"></tr>
            </table>
          </div>
        </mat-tab>

        <mat-tab *ngIf="isOwnProfile || !isEmployee">
          <ng-template mat-tab-label>
            <span class="material-icons tab-icon">receipt_long</span> Payroll History
          </ng-template>
          <div class="tab-content">
            <table mat-table [dataSource]="payrolls" class="hrms-table">
              <ng-container matColumnDef="period">
                <th mat-header-cell *matHeaderCellDef>Period</th>
                <td mat-cell *matCellDef="let p">{{ p.monthName }}</td>
              </ng-container>
              <ng-container matColumnDef="gross">
                <th mat-header-cell *matHeaderCellDef>Gross</th>
                <td mat-cell *matCellDef="let p">
                  \${{ p.grossSalary | number:'1.0-0' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="bonus">
                <th mat-header-cell *matHeaderCellDef>Bonus</th>
                <td mat-cell *matCellDef="let p">
                  \${{ p.bonus | number:'1.0-0' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="deductions">
                <th mat-header-cell *matHeaderCellDef>Deductions</th>
                <td mat-cell *matCellDef="let p">
                  -\${{ p.totalDeductions | number:'1.0-0' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="net">
                <th mat-header-cell *matHeaderCellDef>Net Pay</th>
                <td mat-cell *matCellDef="let p">
                  <strong>\${{ p.netSalary | number:'1.0-0' }}</strong>
                </td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Status</th>
                <td mat-cell *matCellDef="let p">
                  <span class="status-badge"
                        [ngClass]="'payroll-' + p.status.toLowerCase()">
                    {{ p.status }}
                  </span>
                </td>
              </ng-container>
              <tr mat-header-row
                  *matHeaderRowDef="payrollColumns"></tr>
              <tr mat-row
                  *matRowDef="let row; columns: payrollColumns;"></tr>
            </table>
          </div>
        </mat-tab>
      </mat-tab-group>
    </div>

    <ng-template #loading>
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
    </ng-template>
  `,
  styles: [`
    .detail-page { display: flex; flex-direction: column; gap: 20px; }
    .detail-header {
      display: flex; justify-content: space-between; align-items: center;
    }
    .btn-back, .btn-edit {
      display: flex; align-items: center; gap: 6px;
      padding: 8px 16px; border-radius: 10px;
      font-size: 13.5px; font-weight: 600; cursor: pointer;
      font-family: inherit; transition: all 0.15s;
      text-decoration: none; border: none;
    }
    .btn-back {
      background: #fff; border: 1.5px solid #E2E8F0; color: #475569;
    }
    .btn-back:hover { background: #F8FAFC; border-color: #CBD5E1; }
    .btn-edit {
      background: #2563EB; color: #fff;
    }
    .btn-edit:hover { background: #1D4ED8; }
    .btn-back .material-icons, .btn-edit .material-icons { font-size: 18px; }

    .profile-card {
      background: linear-gradient(135deg, #1E293B, #334155);
      border-radius: 16px; padding: 28px 32px;
      display: flex; align-items: center; justify-content: space-between;
      color: #fff; gap: 24px; flex-wrap: wrap;
      box-shadow: 0 4px 20px rgba(30, 41, 59, 0.15);
    }
    .profile-avatar {
      width: 80px; height: 80px; border-radius: 50%;
      background: linear-gradient(135deg, #3B82F6, #2563EB);
      display: flex; align-items: center; justify-content: center;
      font-size: 34px; font-weight: 800; color: #fff; flex-shrink: 0;
      border: 3px solid rgba(255,255,255,0.15);
    }
    .profile-info { flex: 1; }
    .profile-info h2 {
      font-size: 24px; font-weight: 800; margin: 0 0 4px;
    }
    .position { opacity: 0.9; font-size: 15px; font-weight: 500; margin: 0 0 4px; }
    .dept {
      opacity: 0.7; font-size: 13px; margin: 0 0 10px;
      display: flex; align-items: center; gap: 5px;
    }
    .dept .material-icons { font-size: 15px; }
    .status-badge {
      padding: 5px 12px; border-radius: 20px;
      font-size: 11px; font-weight: 700; display: inline-block;
      text-transform: uppercase; letter-spacing: 0.5px;
    }
    .status-active { background: #DCFCE7; color: #15803D; }
    .status-inactive { background: #F1F5F9; color: #64748B; }
    .status-onleave { background: #FEF3C7; color: #B45309; }
    .status-terminated { background: #FEE2E2; color: #B91C1C; }

    .profile-stats {
      display: flex; gap: 28px;
      border-left: 1px solid rgba(255,255,255,0.15);
      padding-left: 28px;
    }
    .stat-item { text-align: center; }
    .stat-val { display: block; font-size: 20px; font-weight: 700; }
    .stat-lbl { display: block; font-size: 11px; opacity: 0.65; margin-top: 2px; }

    .detail-tabs {
      background: #fff; border-radius: 14px; overflow: hidden;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    }
    .tab-content { padding: 28px; }
    .tab-icon { font-size: 18px; margin-right: 6px; }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 16px;
    }
    @media (max-width: 1100px) {
      .info-grid { grid-template-columns: repeat(3, 1fr); }
    }
    @media (max-width: 700px) {
      .info-grid { grid-template-columns: repeat(2, 1fr); }
    }
    .info-item {
      background: #F8FAFC; border: 1px solid #F1F5F9;
      border-radius: 10px; padding: 14px 16px;
    }
    .info-label {
      display: block; font-size: 10.5px; font-weight: 700;
      color: #94A3B8; text-transform: uppercase; margin-bottom: 6px;
      letter-spacing: 0.5px;
    }
    .info-value {
      display: block; font-size: 14px; color: #1E293B; font-weight: 600;
    }

    .hrms-table { width: 100%; }
    .hrms-table th {
      background: #F8FAFC; font-size: 11.5px; color: #6B7280;
      font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;
    }
    .badge-green {
      background: #DCFCE7; color: #15803D;
      padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600;
    }
    .badge-grey {
      background: #F3F4F6; color: #6B7280;
      padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600;
    }
    .payroll-paid { background: #DCFCE7; color: #15803D; }
    .payroll-approved { background: #DBEAFE; color: #1D4ED8; }
    .payroll-processed { background: #FEF3C7; color: #B45309; }
    .payroll-draft { background: #F3F4F6; color: #6B7280; }
  `]
})
export class EmployeeDetailComponent implements OnInit {
  employee: Employee | null = null;
  salaries: Salary[] = [];
  payrolls: Payroll[] = [];

  salaryColumns  = ['effectiveDate', 'basic', 'gross', 'deductions', 'net', 'status'];
  payrollColumns = ['period', 'gross', 'bonus', 'deductions', 'net', 'status'];

  selectedTabIndex = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private employeeService: EmployeeService,
    private salaryService: SalaryService,
    private payrollService: PayrollService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.params['id']);

    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'payroll') {
        this.selectedTabIndex = 2;
        this.cdr.detectChanges();
      }
    });

    this.employeeService.getById(id).subscribe(e => {
      setTimeout(() => { this.employee = e; this.cdr.detectChanges(); });
    });
    this.salaryService.getByEmployee(id).subscribe(s => setTimeout(() => { this.salaries = s; this.cdr.detectChanges(); }));
    this.payrollService.getEmployeeHistory(id).subscribe(p => setTimeout(() => { this.payrolls = p; this.cdr.detectChanges(); }));
  }

  get isEmployee(): boolean {
    return this.authService.getRole() === 'Employee';
  }

  get isOwnProfile(): boolean {
    if (!this.employee) return false;
    return this.employee.email.toLowerCase() === this.authService.getEmail().toLowerCase();
  }

  get canEditProfile(): boolean {
    return this.authService.hasRole('Admin', 'HR') || this.isOwnProfile;
  }

  getYearsOfService(): string {
    if (!this.employee) return '0';
    const diff = new Date().getFullYear() -
      new Date(this.employee.dateHired).getFullYear();
    return diff.toString();
  }
}