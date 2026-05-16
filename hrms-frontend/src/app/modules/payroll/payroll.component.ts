import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PayrollService } from '../../core/services/payroll.service';
import { EmployeeService } from '../../core/services/employee.service';
import { Payroll, PayrollSummary, Employee } from '../../core/models';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { SelectionModel } from '@angular/cdk/collections';

@Component({
  selector: 'app-payroll',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatButtonModule, MatSelectModule,
    MatCardModule, MatSnackBarModule, MatProgressBarModule, MatChipsModule,
    MatCheckboxModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Payroll Management</h1>
        <p class="page-subtitle">Generate and manage monthly payrolls</p>
      </div>
    </div>

    <div class="controls-card">
      <div class="period-selector">
        <span class="material-icons period-icon">calendar_month</span>
        <select [(ngModel)]="selectedMonth" class="period-select" (change)="loadPayroll()">
          <option *ngFor="let m of months" [value]="m.val">{{ m.name }}</option>
        </select>
        <select [(ngModel)]="selectedYear" class="period-select" (change)="loadPayroll()">
          <option *ngFor="let y of years" [value]="y">{{ y }}</option>
        </select>
        <button class="btn-load" (click)="loadPayroll()">
          <span class="material-icons">refresh</span> Load
        </button>
      </div>

      <div class="action-buttons">
        <button class="btn-delete-bulk" (click)="deleteSelected()" *ngIf="selection.hasValue()" [disabled]="loading">
          <span class="material-icons">delete_sweep</span> Delete Selected
        </button>
        <button class="btn-generate" (click)="openGenerateModal()" [disabled]="loading">
          <span class="material-icons">bolt</span> Generate Payroll
        </button>
        <button class="btn-approve" (click)="approvePayroll()" [disabled]="!canApprove || loading">
          <span class="material-icons">check_circle</span> Approve
        </button>
        <button class="btn-paid" (click)="markPaid()" [disabled]="!canMarkPaid || loading">
          <span class="material-icons">payments</span> Mark as Paid
        </button>
      </div>
    </div>

    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>

    <div class="summary-grid" *ngIf="summary && summary.totalEmployees > 0">
      <div class="sum-card blue">
        <div class="sum-icon-wrap blue-icon"><span class="material-icons">people_alt</span></div>
        <span class="sum-val">{{ summary.totalEmployees }}</span>
        <span class="sum-lbl">Employees</span>
      </div>
      <div class="sum-card green">
        <div class="sum-icon-wrap green-icon"><span class="material-icons">account_balance_wallet</span></div>
        <span class="sum-val">{{ '$' }}{{ summary.totalGrossSalary | number:'1.0-0' }}</span>
        <span class="sum-lbl">Gross Payroll</span>
      </div>
      <div class="sum-card red">
        <div class="sum-icon-wrap red-icon"><span class="material-icons">trending_down</span></div>
        <span class="sum-val">{{ '$' }}{{ summary.totalDeductions | number:'1.0-0' }}</span>
        <span class="sum-lbl">Deductions</span>
      </div>
      <div class="sum-card yellow">
        <div class="sum-icon-wrap yellow-icon"><span class="material-icons">card_giftcard</span></div>
        <span class="sum-val">{{ '$' }}{{ summary.totalBonus | number:'1.0-0' }}</span>
        <span class="sum-lbl">Bonuses</span>
      </div>
      <div class="sum-card primary">
        <div class="sum-icon-wrap primary-icon"><span class="material-icons">payments</span></div>
        <span class="sum-val">{{ '$' }}{{ summary.totalNetSalary | number:'1.0-0' }}</span>
        <span class="sum-lbl">Net Payroll</span>
      </div>
      <div class="sum-card grey">
        <div class="sum-icon-wrap grey-icon"><span class="material-icons">flag</span></div>
        <span class="sum-val status-val">{{ summary.status }}</span>
        <span class="sum-lbl">Status</span>
      </div>
    </div>

    <div class="table-card" *ngIf="payrolls.length > 0">
      <table mat-table [dataSource]="payrolls" class="hrms-table">

        <ng-container matColumnDef="select">
          <th mat-header-cell *matHeaderCellDef style="width: 50px;">
            <mat-checkbox (change)="$event ? toggleAllRows() : null"
                          [checked]="selection.hasValue() && isAllSelected()"
                          [indeterminate]="selection.hasValue() && !isAllSelected()">
            </mat-checkbox>
          </th>
          <td mat-cell *matCellDef="let row">
            <mat-checkbox (click)="$event.stopPropagation()"
                          (change)="$event ? selection.toggle(row) : null"
                          [checked]="selection.isSelected(row)">
            </mat-checkbox>
          </td>
        </ng-container>

        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let p">
            <div class="emp-cell">
              <div class="emp-av">{{ p.employeeName?.charAt(0) }}</div>
              <div>
                <span class="emp-nm">{{ p.employeeName }}</span>
                <span class="emp-pos">{{ p.position }}</span>
              </div>
            </div>
          </td>
        </ng-container>

        <ng-container matColumnDef="department">
          <th mat-header-cell *matHeaderCellDef>Department</th>
          <td mat-cell *matCellDef="let p">
            <span class="dept-chip">{{ p.departmentName }}</span>
          </td>
        </ng-container>

        <ng-container matColumnDef="basic">
          <th mat-header-cell *matHeaderCellDef>Basic</th>
          <td mat-cell *matCellDef="let p">
            \${{ p.basicSalary | number:'1.0-0' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="allowances">
          <th mat-header-cell *matHeaderCellDef>Allowances</th>
          <td mat-cell *matCellDef="let p">
            \${{ p.totalAllowances | number:'1.0-0' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="bonus">
          <th mat-header-cell *matHeaderCellDef>Bonus</th>
          <td mat-cell *matCellDef="let p">
            <span *ngIf="p.bonus > 0" class="bonus-badge">
              +\${{ p.bonus | number:'1.0-0' }}
            </span>
            <span *ngIf="p.bonus === 0">—</span>
          </td>
        </ng-container>

        <ng-container matColumnDef="deductions">
          <th mat-header-cell *matHeaderCellDef>Deductions</th>
          <td mat-cell *matCellDef="let p" class="deduct-col">
            -\${{ p.totalDeductions | number:'1.0-0' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="net">
          <th mat-header-cell *matHeaderCellDef>Net Pay</th>
          <td mat-cell *matCellDef="let p">
            <strong class="net-col">
              \${{ p.netSalary | number:'1.0-0' }}
            </strong>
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

        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
      </table>
    </div>

    <div class="empty-state" *ngIf="!loading && payrolls.length === 0">
      <div class="empty-icon">
        <span class="material-icons">receipt_long</span>
      </div>
      <p>No payroll generated for this period.</p>
      <button class="btn-generate" (click)="openGenerateModal()">
        <span class="material-icons">bolt</span> Generate Now
      </button>
    </div>

    <!-- Generate Modal -->
    <div class="modal-overlay" *ngIf="showGenerateModal" (click)="closeGenerateModal()">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>Generate Payroll</h3>
          <button class="close-btn" (click)="closeGenerateModal()">
            <span class="material-icons">close</span>
          </button>
        </div>
        <div class="modal-body">
          <p class="modal-desc">Select employees to generate payroll for <strong>{{ getSelectedMonthName() }} {{ selectedYear }}</strong>. Employees who already have a payroll for this period will be safely skipped.</p>
          
          <div class="employee-list-container">
            <mat-checkbox (change)="toggleAllEmployees($event.checked)"
                          [checked]="isAllEmployeesSelected()"
                          [indeterminate]="employeeSelection.hasValue() && !isAllEmployeesSelected()">
              <strong>Select All Active Employees</strong>
            </mat-checkbox>
            <hr class="divider"/>
            
            <div class="emp-item" *ngFor="let emp of activeEmployees">
              <mat-checkbox (click)="$event.stopPropagation()"
                            (change)="$event ? employeeSelection.toggle(emp.id) : null"
                            [checked]="employeeSelection.isSelected(emp.id)">
                <div class="emp-cell">
                  <div class="emp-av">{{ emp.fullName.charAt(0) }}</div>
                  <div>
                    <span class="emp-nm">{{ emp.fullName }}</span>
                    <span class="emp-pos">{{ emp.departmentName }}</span>
                  </div>
                </div>
              </mat-checkbox>
            </div>
            
            <div *ngIf="activeEmployees.length === 0" class="no-data">
              No active employees found.
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-secondary" (click)="closeGenerateModal()">Cancel</button>
          <button class="btn-primary" (click)="generateSelectedPayroll()" [disabled]="!employeeSelection.hasValue() || loading">
            <span class="material-icons">bolt</span> Generate Now
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .page-title { font-size: 22px; font-weight: 700; color: #1A1F36; margin: 0; }
    .page-subtitle { color: #6B7280; font-size: 13px; margin: 4px 0 0; }

    .controls-card {
      background: #fff; border-radius: 14px; padding: 18px 20px;
      display: flex; justify-content: space-between; align-items: center;
      gap: 16px; flex-wrap: wrap; margin-bottom: 20px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    }
    .period-selector { display: flex; gap: 10px; align-items: center; }
    .period-icon { font-size: 20px; color: #9CA3AF; }
    .period-select {
      padding: 9px 14px; border: 1.5px solid #E8ECF0;
      border-radius: 10px; font-size: 13.5px; outline: none;
      background: #F5F7FA; cursor: pointer; font-family: inherit;
      color: #1A1F36; transition: border-color 0.15s;
    }
    .period-select:focus { border-color: #2563EB; }
    .action-buttons { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

    .btn-load, .btn-generate, .btn-approve, .btn-paid, .btn-delete-bulk {
      display: flex; align-items: center; gap: 6px;
      padding: 9px 16px; border: none; border-radius: 10px;
      font-size: 13.5px; font-weight: 600; cursor: pointer;
      transition: all 0.15s; font-family: inherit;
    }
    .btn-load     { background: #F5F7FA; color: #1A1F36; border: 1px solid #E8ECF0; }
    .btn-load:hover { background: #E8ECF0; }
    .btn-generate { background: #2563EB; color: #fff; }
    .btn-generate:hover { background: #1D4ED8; }
    .btn-approve  { background: #3B82F6; color: #fff; }
    .btn-approve:hover { background: #2563EB; }
    .btn-paid     { background: #F59E0B; color: #fff; }
    .btn-paid:hover { background: #D97706; }
    .btn-delete-bulk { background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA; }
    .btn-delete-bulk:hover { background: #FEE2E2; }
    button:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn-load .material-icons, .btn-generate .material-icons,
    .btn-approve .material-icons, .btn-paid .material-icons,
    .btn-delete-bulk .material-icons { font-size: 18px; }

    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(155px, 1fr));
      gap: 14px; margin-bottom: 20px;
    }
    .sum-card {
      background: #fff; border-radius: 14px; padding: 18px 14px;
      display: flex; flex-direction: column; align-items: center;
      text-align: center; gap: 6px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
      transition: transform 0.15s;
    }
    .sum-card:hover { transform: translateY(-2px); }
    .sum-icon-wrap {
      width: 44px; height: 44px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
    }
    .sum-icon-wrap .material-icons { font-size: 22px; }
    .blue-icon   { background: #EFF6FF; } .blue-icon   .material-icons { color: #3B82F6; }
    .green-icon  { background: #EFF6FF; } .green-icon  .material-icons { color: #2563EB; }
    .red-icon    { background: #FEF2F2; } .red-icon    .material-icons { color: #EF4444; }
    .yellow-icon { background: #FFFBEB; } .yellow-icon .material-icons { color: #F59E0B; }
    .primary-icon{ background: #EFF6FF; } .primary-icon .material-icons{ color: #2563EB; }
    .grey-icon   { background: #F5F7FA; } .grey-icon   .material-icons { color: #6B7280; }
    .sum-val  { font-size: 17px; font-weight: 700; color: #1A1F36; line-height: 1; }
    .status-val { font-size: 13px; }
    .sum-lbl  { font-size: 11.5px; color: #6B7280; }

    .table-card { background: #fff; border-radius: 14px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); overflow: hidden; }
    .hrms-table { width: 100%; }
    .hrms-table th { background: #F8FAFC; font-weight: 600; font-size: 11.5px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px; }
    .hrms-table tr.mat-row { cursor: pointer; transition: background 0.15s; }
    .hrms-table tr.mat-row:hover { background: #F8FAFC; }

    .emp-cell { display: flex; align-items: center; gap: 10px; }
    .emp-av {
      width: 34px; height: 34px; border-radius: 50%;
      background: linear-gradient(135deg, #2563EB, #1D4ED8);
      display: flex; align-items: center; justify-content: center;
      color: #fff; font-weight: 700; font-size: 13px;
    }
    .emp-nm  { display: block; font-weight: 600; font-size: 13.5px; color: #1A1F36; }
    .emp-pos { display: block; font-size: 12px; color: #9CA3AF; }

    .dept-chip { background: #EFF6FF; color: #2563EB; padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 500; }
    .bonus-badge { background: #DCFCE7; color: #15803D; padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .deduct-col { color: #EF4444; }
    .net-col    { color: #2563EB; font-size: 15px; }

    .status-badge { padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .payroll-paid      { background: #DCFCE7; color: #15803D; }
    .payroll-approved  { background: #DBEAFE; color: #1D4ED8; }
    .payroll-processed { background: #FEF3C7; color: #B45309; }
    .payroll-draft     { background: #F3F4F6; color: #6B7280; }

    .empty-state {
      text-align: center; padding: 60px 20px;
      background: #fff; border-radius: 14px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    }
    .empty-icon {
      width: 72px; height: 72px; border-radius: 20px;
      background: #EFF6FF;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 16px;
    }
    .empty-icon .material-icons { font-size: 36px; color: #2563EB; }
    .empty-state p { font-size: 15px; color: #6B7280; margin-bottom: 20px; }

    /* Modal */
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; z-index: 9999; }
    .modal-box { background: #fff; border-radius: 18px; width: 500px; max-width: 95vw; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 60px rgba(0,0,0,0.15); animation: slideUp 0.2s ease-out; }
    .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px; border-bottom: 1px solid #F0F2F5; }
    .modal-header h3 { margin: 0; font-size: 17px; font-weight: 700; color: #1A1F36; }
    .close-btn { background: none; border: none; cursor: pointer; color: #6B7280; display: flex; align-items: center; padding: 4px; border-radius: 6px; }
    .close-btn:hover { background: #F0F2F5; }
    .modal-body { padding: 24px; }
    .modal-desc { font-size: 13.5px; color: #6B7280; margin: 0 0 16px; }
    .employee-list-container { max-height: 350px; overflow-y: auto; border: 1px solid #E8ECF0; border-radius: 10px; padding: 12px; }
    .divider { border: 0; height: 1px; background: #E8ECF0; margin: 12px 0; }
    .emp-item { padding: 8px 6px; border-radius: 8px; cursor: pointer; transition: background 0.15s; }
    .emp-item:hover { background: #F8FAFC; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 16px 24px; border-top: 1px solid #F0F2F5; }
    .btn-secondary { padding: 9px 20px; background: #F5F7FA; border: 1px solid #E8ECF0; border-radius: 10px; font-size: 13.5px; cursor: pointer; font-family: inherit; color: #1A1F36; font-weight: 500; }
    .btn-primary { display: flex; align-items: center; gap: 6px; padding: 9px 20px; background: #2563EB; color: #fff; border: none; border-radius: 10px; font-size: 13.5px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 0.15s; }
    .btn-primary:hover { background: #1D4ED8; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
    
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class PayrollComponent implements OnInit {
  payrolls: Payroll[] = [];
  summary: PayrollSummary | null = null;
  loading = false;
  selection = new SelectionModel<Payroll>(true, []);

  // Modal State
  showGenerateModal = false;
  activeEmployees: Employee[] = [];
  employeeSelection = new SelectionModel<number>(true, []);

  selectedMonth = new Date().getMonth() + 1;
  selectedYear  = new Date().getFullYear();

  displayedColumns = [
    'select', 'employee', 'department', 'basic', 'allowances',
    'bonus', 'deductions', 'net', 'status'
  ];

  months = [
    { val: 1,  name: 'January' }, { val: 2,  name: 'February' },
    { val: 3,  name: 'March' },   { val: 4,  name: 'April' },
    { val: 5,  name: 'May' },     { val: 6,  name: 'June' },
    { val: 7,  name: 'July' },    { val: 8,  name: 'August' },
    { val: 9,  name: 'September' },{ val: 10, name: 'October' },
    { val: 11, name: 'November' }, { val: 12, name: 'December' }
  ];

  years = Array.from({ length: 5 }, (_, i) =>
    new Date().getFullYear() - i
  );

  constructor(
    private payrollService: PayrollService,
    private employeeService: EmployeeService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadPayroll();
  }

  get canApprove(): boolean {
    return this.selection.selected.some(p => p.status === 'Processed' || p.status === 'Draft');
  }

  get canMarkPaid(): boolean {
    return this.selection.selected.some(p => p.status === 'Approved');
  }

  getSelectedMonthName() {
    return this.months.find(m => m.val == this.selectedMonth)?.name;
  }

  loadPayroll(): void {
    this.loading = true;
    const previousSelection = new Set(this.selection.selected.map(p => p.id));
    this.selection.clear();

    this.payrollService.getByMonth(this.selectedYear, this.selectedMonth)
      .subscribe({
        next: (p) => { 
          setTimeout(() => { 
            this.payrolls = p; 
            const toSelect = p.filter(row => previousSelection.has(row.id));
            this.selection.select(...toSelect);
            this.loading = false; 
            this.cdr.detectChanges(); 
          }); 
        },
        error: () => { setTimeout(() => { this.loading = false; this.cdr.detectChanges(); }); }
      });
    this.payrollService.getSummary(this.selectedYear, this.selectedMonth)
      .subscribe(s => setTimeout(() => { this.summary = s; this.cdr.detectChanges(); }));
  }

  // --- Bulk Deletion Logic ---
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.payrolls.length;
    return numSelected === numRows && numRows > 0;
  }

  toggleAllRows() {
    if (this.isAllSelected()) {
      this.selection.clear();
      return;
    }
    this.selection.select(...this.payrolls);
  }

  deleteSelected(): void {
    if (this.selection.selected.length === 0) return;
    if (!confirm('Are you sure you want to delete ' + this.selection.selected.length + ' payroll record(s)?')) return;

    this.loading = true;
    const ids = this.selection.selected.map(p => p.id);
    
    this.payrollService.deletePayrolls(ids).subscribe({
      next: () => {
        this.snackBar.open('Selected payrolls deleted.', 'Close', { duration: 3000 });
        this.selection.clear();
        this.loadPayroll();
      },
      error: (err) => {
        this.snackBar.open(err.error?.message ?? 'Failed to delete payrolls.', 'Close', { duration: 4000 });
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // --- Selective Generation Logic ---
  openGenerateModal(): void {
    this.loading = true;
    // Load all active employees to let the user pick
    this.employeeService.getAll({ pageSize: 1000 }).subscribe({
      next: (res) => {
        this.activeEmployees = res.data;
        this.employeeSelection.clear();
        this.showGenerateModal = true;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.snackBar.open('Failed to load employees.', 'Close', { duration: 3000 });
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  closeGenerateModal(): void {
    this.showGenerateModal = false;
  }

  isAllEmployeesSelected() {
    return this.employeeSelection.selected.length === this.activeEmployees.length && this.activeEmployees.length > 0;
  }

  toggleAllEmployees(checked: boolean) {
    if (checked) {
      this.employeeSelection.select(...this.activeEmployees.map(e => e.id));
    } else {
      this.employeeSelection.clear();
    }
  }

  generateSelectedPayroll(): void {
    if (!this.employeeSelection.hasValue()) return;

    this.loading = true;
    this.payrollService.generate({
      month: this.selectedMonth,
      year: this.selectedYear,
      employeeIds: this.employeeSelection.selected
    }).subscribe({
      next: (p) => {
        setTimeout(() => {
          this.snackBar.open(
            'Payroll generated for ' + p.length + ' employees.',
            'Close', { duration: 3000 }
          );
          this.closeGenerateModal();
          this.loadPayroll();
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        setTimeout(() => {
          this.loading = false;
          this.snackBar.open(
            err.error?.message ?? 'Error generating payroll.',
            'Close', { duration: 4000 }
          );
          this.cdr.detectChanges();
        });
      }
    });
  }

  approvePayroll(): void {
    const ids = this.selection.selected.filter(p => p.status === 'Processed' || p.status === 'Draft').map(p => p.id);
    if (ids.length === 0) return;
    this.payrollService.approve(ids)
      .subscribe({
        next: () => {
          this.snackBar.open('Payroll approved!', 'Close', { duration: 3000 });
          this.loadPayroll();
        },
        error: (err) => {
          this.snackBar.open(err.error?.message ?? 'Failed to approve payroll.', 'Close', { duration: 4000 });
        }
      });
  }

  markPaid(): void {
    const ids = this.selection.selected.filter(p => p.status === 'Approved').map(p => p.id);
    if (ids.length === 0) return;
    this.payrollService.markPaid(ids)
      .subscribe({
        next: () => {
          this.snackBar.open('Payroll marked as paid!', 'Close', { duration: 3000 });
          this.loadPayroll();
        },
        error: (err) => {
          this.snackBar.open(err.error?.message ?? 'Failed to mark payroll as paid.', 'Close', { duration: 4000 });
        }
      });
  }
}