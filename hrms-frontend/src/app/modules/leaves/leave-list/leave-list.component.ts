import { Component, OnInit, ChangeDetectorRef, LOCALE_ID } from '@angular/core';
import { CommonModule, registerLocaleData } from '@angular/common';
import localeGb from '@angular/common/locales/en-GB';
registerLocaleData(localeGb);
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { LeaveRequest, Employee } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { environment } from '../../../../environments/environment';
import { EmployeeService } from '../../../core/services/employee.service';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule, MAT_DATE_LOCALE } from '@angular/material/core';

@Component({
  selector: 'app-leave-list',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatTableModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatSnackBarModule, MatChipsModule,
    MatDatepickerModule, MatNativeDateModule
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Leave Management</h1>
        <p class="page-subtitle">Manage employee leave requests</p>
      </div>
      <button class="btn-add" (click)="openModal()">
        <span class="material-icons">add</span> New Request
      </button>
    </div>

    <!-- Status Filter -->
    <div class="filter-tabs">
      <button *ngFor="let s of statusFilters"
              class="filter-tab"
              [class.active]="activeFilter === s.val"
              (click)="setFilter(s.val)">
        <span class="material-icons tab-icon">{{ s.icon }}</span>
        {{ s.label }}
        <span class="count" *ngIf="getCount(s.val) > 0">{{ getCount(s.val) }}</span>
      </button>
    </div>

    <!-- Table -->
    <div class="table-card">
      <table mat-table [dataSource]="filteredLeaves" class="hrms-table">

        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let l">
            <div class="emp-cell">
              <div class="emp-av">{{ l.employeeName?.charAt(0) }}</div>
              <div>
                <span class="emp-nm">{{ l.employeeName }}</span>
                <span class="emp-dept">{{ l.departmentName }}</span>
              </div>
            </div>
          </td>
        </ng-container>

        <ng-container matColumnDef="type">
          <th mat-header-cell *matHeaderCellDef>Type</th>
          <td mat-cell *matCellDef="let l">
            <span class="type-chip">{{ l.leaveType }}</span>
          </td>
        </ng-container>

        <ng-container matColumnDef="dates">
          <th mat-header-cell *matHeaderCellDef>Dates</th>
          <td mat-cell *matCellDef="let l">
            <span class="date-range">
              {{ l.startDate | date:'dd/MM/yyyy' }}
              → {{ l.endDate | date:'dd/MM/yyyy' }}
            </span>
            <span class="days-badge">{{ l.totalDays }} days</span>
          </td>
        </ng-container>

                <ng-container matColumnDef="reason">
          <th mat-header-cell *matHeaderCellDef>Reason</th>
          <td mat-cell *matCellDef="let l">
            {{ l.reason || '—' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let l">
            <span class="status-badge"
                  [ngClass]="'leave-' + l.status.toLowerCase()">
              {{ l.status }}
            </span>
          </td>
        </ng-container>

        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef>Actions</th>
          <td mat-cell *matCellDef="let l">
            <div class="action-btns" *ngIf="canManage">
              <button class="act-btn approve" *ngIf="l.status === 'Pending'" (click)="updateStatus(l.id, 'Approved')">
                <span class="material-icons">check_circle</span> Approve
              </button>
              <button class="act-btn reject" *ngIf="l.status === 'Pending'" (click)="updateStatus(l.id, 'Rejected')">
                <span class="material-icons">cancel</span> Reject
              </button>
              <button class="act-btn cancel-l" *ngIf="l.status === 'Pending'" (click)="cancelLeave(l.id)">
                <span class="material-icons">block</span> Cancel
              </button>
            </div>
            <span *ngIf="!canManage && l.status !== 'Pending'">—</span>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>

        <tr class="mat-row" *matNoDataRow>
          <td class="mat-cell no-data" [attr.colspan]="displayedColumns.length">
            No leave requests found
          </td>
        </tr>
      </table>
    </div>

    <!-- New Leave Request Modal -->
    <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>New Leave Request</h3>
          <button class="close-btn" (click)="closeModal()">
            <span class="material-icons">close</span>
          </button>
        </div>
        <form [formGroup]="leaveForm" (ngSubmit)="submitLeave()">
          <div class="modal-body">

            <mat-form-field appearance="outline" class="full-w" *ngIf="canManage">
              <mat-label>Employee</mat-label>
              <mat-select formControlName="employeeId">
                <mat-option *ngFor="let e of employees"
                            [value]="e.id">{{ e.fullName }}</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-w">
              <mat-label>Leave Type</mat-label>
              <mat-select formControlName="leaveType">
                <mat-option *ngFor="let t of leaveTypes"
                            [value]="t.val">{{ t.label }}</mat-option>
              </mat-select>
            </mat-form-field>

            <div class="two-col">
              <mat-form-field appearance="outline">
                <mat-label>Start Date</mat-label>
                <input matInput [matDatepicker]="startPicker" formControlName="startDate" placeholder="dd/mm/yyyy" />
                <mat-datepicker-toggle matSuffix [for]="startPicker"></mat-datepicker-toggle>
                <mat-datepicker #startPicker></mat-datepicker>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>End Date</mat-label>
                <input matInput [matDatepicker]="endPicker" formControlName="endDate" placeholder="dd/mm/yyyy" />
                <mat-datepicker-toggle matSuffix [for]="endPicker"></mat-datepicker-toggle>
                <mat-datepicker #endPicker></mat-datepicker>
              </mat-form-field>
            </div>

            <mat-form-field appearance="outline" class="full-w">
              <mat-label>Reason</mat-label>
              <textarea matInput formControlName="reason" rows="3"
                        placeholder="Provide reason for leave..."></textarea>
            </mat-form-field>

            <!-- Days Preview -->
            <div class="days-preview" *ngIf="leaveForm.value.startDate && leaveForm.value.endDate">
              <span>📅 Total Days:</span>
              <strong>{{ calculateDays() }} days</strong>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" (click)="closeModal()">Cancel</button>
            <button type="submit" class="btn-primary-sm" [disabled]="leaveForm.invalid">Submit Request</button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .page-title { font-size: 22px; font-weight: 700; color: #1A1F36; margin: 0; }
    .page-subtitle { color: #6B7280; font-size: 13px; margin: 4px 0 0; }
    .btn-add {
      display: flex; align-items: center; gap: 6px;
      padding: 9px 18px; background: #2563EB; color: #fff;
      border: none; border-radius: 10px; font-size: 13.5px;
      font-weight: 600; cursor: pointer; font-family: inherit;
      transition: background 0.15s;
    }
    .btn-add:hover { background: #1D4ED8; }
    .btn-add .material-icons { font-size: 18px; }

    .filter-tabs { display: flex; gap: 8px; margin-bottom: 20px; flex-wrap: wrap; }
    .filter-tab {
      display: flex; align-items: center; gap: 6px;
      padding: 7px 14px; border: 1.5px solid #E8ECF0;
      border-radius: 20px; background: #fff; cursor: pointer;
      font-size: 13px; font-weight: 500; color: #6B7280;
      transition: all 0.15s; font-family: inherit;
    }
    .tab-icon { font-size: 16px; }
    .filter-tab:hover { border-color: #2563EB; color: #2563EB; }
    .filter-tab.active { background: #2563EB; color: #fff; border-color: transparent; }
    .count {
      background: rgba(255,255,255,0.3);
      padding: 1px 7px; border-radius: 20px; font-size: 11px;
    }
    .filter-tab:not(.active) .count { background: #f0f2f5; color: #6B7280; }

    .table-card { background: #fff; border-radius: 14px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); overflow: hidden; }
    .hrms-table { width: 100%; }
    .hrms-table th { background: #F8FAFC; font-weight: 600; font-size: 11.5px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px; }

    .emp-cell { display: flex; align-items: center; gap: 10px; }
    .emp-av {
      width: 34px; height: 34px; border-radius: 50%;
      background: linear-gradient(135deg, #2563EB, #1D4ED8);
      display: flex; align-items: center; justify-content: center;
      color: #fff; font-weight: 700; font-size: 13px;
    }
    .emp-nm   { display: block; font-weight: 600; font-size: 13.5px; }
    .emp-dept { display: block; font-size: 12px; color: #9CA3AF; }

    .type-chip { background: #EFF6FF; color: #2563EB; padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 500; }
    .date-range { display: block; font-size: 13px; color: #1A1F36; }
    .days-badge { background: #F0F2F5; color: #6B7280; padding: 2px 8px; border-radius: 20px; font-size: 11px; margin-left: 6px; }

    .status-badge { padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .leave-pending  { background: #FEF3C7; color: #B45309; }
    .leave-approved { background: #DCFCE7; color: #15803D; }
    .leave-rejected { background: #FEE2E2; color: #DC2626; }
    .leave-cancelled{ background: #F3F4F6; color: #6B7280; }
    .leave-completed{ background: #E0E7FF; color: #4338CA; }

    .action-btns { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    .act-btn {
      display: flex; align-items: center; gap: 4px;
      padding: 4px 10px; border: none; border-radius: 8px;
      font-size: 12px; font-weight: 600; cursor: pointer;
      transition: all 0.15s; font-family: inherit;
    }
    .act-btn .material-icons { font-size: 15px; }
    .act-btn.approve { background: #DCFCE7; color: #15803D; }
    .act-btn.reject  { background: #FEE2E2; color: #DC2626; }
    .act-btn.cancel-l{ background: #F3F4F6; color: #6B7280; }
    .no-data { padding: 40px; text-align: center; color: #9CA3AF; }

    /* Modal */
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; z-index: 9999; }
    .modal-box { background: #fff; border-radius: 18px; width: 520px; max-width: 95vw; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 60px rgba(0,0,0,0.15); animation: slideUp 0.2s ease-out; }
    .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px; border-bottom: 1px solid #F0F2F5; }
    .modal-header h3 { margin: 0; font-size: 17px; font-weight: 700; color: #1A1F36; }
    .close-btn { background: none; border: none; cursor: pointer; color: #6B7280; display: flex; align-items: center; padding: 4px; border-radius: 6px; }
    .close-btn:hover { background: #F0F2F5; }
    .modal-body { padding: 24px; display: flex; flex-direction: column; gap: 12px; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 16px 24px; border-top: 1px solid #F0F2F5; }
    .full-w { width: 100%; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .days-preview { background: #EFF6FF; border-radius: 10px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; font-size: 14px; color: #1A1F36; }
    .days-preview strong { color: #2563EB; font-size: 16px; }
    .btn-secondary { padding: 9px 20px; background: #F5F7FA; border: 1px solid #E8ECF0; border-radius: 10px; font-size: 13.5px; cursor: pointer; font-family: inherit; color: #1A1F36; font-weight: 500; }
    .btn-primary-sm { padding: 9px 20px; background: #2563EB; color: #fff; border: none; border-radius: 10px; font-size: 13.5px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 0.15s; }
    .btn-primary-sm:hover { background: #1D4ED8; }
    .btn-primary-sm:disabled { opacity: 0.5; cursor: not-allowed; }

    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class LeaveListComponent implements OnInit {
  leaves: LeaveRequest[] = [];
  employees: Employee[] = [];
  activeFilter = '';
  showModal = false;
  leaveForm!: FormGroup;

  displayedColumns = ['employee', 'type', 'dates', 'reason', 'status', 'actions'];

  statusFilters = [
    { val: '',          icon: 'list',         label: 'All' },
    { val: 'Pending',   icon: 'hourglass_top',label: 'Pending' },
    { val: 'Approved',  icon: 'check_circle', label: 'Approved' },
    { val: 'Completed', icon: 'done_all',     label: 'Completed' },
    { val: 'Rejected',  icon: 'cancel',       label: 'Rejected' },
    { val: 'Cancelled', icon: 'block',        label: 'Cancelled' }
  ];

  leaveTypes = [
    { val: 1, label: 'Annual' },
    { val: 2, label: 'Sick' },
    { val: 3, label: 'Maternity' },
    { val: 4, label: 'Paternity' },
    { val: 5, label: 'Unpaid' },
    { val: 6, label: 'Emergency' }
  ];

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private employeeService: EmployeeService,
    private snackBar: MatSnackBar,
    public authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  get canManage(): boolean {
    return this.authService.hasRole('Admin', 'HR', 'Manager');
  }

  get filteredLeaves(): LeaveRequest[] {
    if (!this.activeFilter) return this.leaves;
    return this.leaves.filter(l => l.status === this.activeFilter);
  }

  ngOnInit(): void {
    this.loadLeaves();
    this.loadEmployees();
    this.initForm();
  }

  loadLeaves(): void {
    this.http.get<LeaveRequest[]>(`${environment.apiUrl}/leave`)
      .subscribe(l => setTimeout(() => { this.leaves = l; this.cdr.detectChanges(); }));
  }

  loadEmployees(): void {
    this.employeeService.getAll({ pageSize: 999 })
      .subscribe(r => setTimeout(() => { this.employees = r.data; this.cdr.detectChanges(); }));
  }

  initForm(): void {
    this.leaveForm = this.fb.group({
      employeeId: ['', Validators.required],
      leaveType:  ['', Validators.required],
      startDate:  ['', Validators.required],
      endDate:    ['', Validators.required],
      reason:     ['']
    });
  }

  setFilter(val: string): void {
    this.activeFilter = val;
  }

  getCount(status: string): number {
    if (!status) return this.leaves.length;
    return this.leaves.filter(l => l.status === status).length;
  }

  openModal(): void {
    this.leaveForm.reset();
    if (!this.canManage) {
      this.leaveForm.patchValue({ employeeId: 0 });
    }
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  calculateDays(): number {
    const { startDate, endDate } = this.leaveForm.value;
    if (!startDate || !endDate) return 0;
    const diff = new Date(endDate).getTime() - new Date(startDate).getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)) + 1);
  }

  submitLeave(): void {
    if (this.leaveForm.invalid) return;
    this.http.post(`${environment.apiUrl}/leave`, this.leaveForm.value)
      .subscribe({
        next: () => {
          this.snackBar.open('Leave request submitted!', 'Close', { duration: 3000 });
          this.closeModal();
          this.loadLeaves();
        },
        error: (err) => {
          this.snackBar.open(
            err.error?.message ?? 'Error submitting request.',
            'Close', { duration: 4000 }
          );
        }
      });
  }

  updateStatus(id: number, status: string): void {
    const statusMap: Record<string, number> = {
      Approved: 2, Rejected: 3, Cancelled: 4, Completed: 5
    };
    this.http.put(`${environment.apiUrl}/leave/${id}/status`,
      { status: statusMap[status] })
      .subscribe({
        next: () => {
          this.snackBar.open(`Leave ${status}!`, 'Close', { duration: 3000 });
          this.loadLeaves();
        }
      });
  }

  cancelLeave(id: number): void {
    this.http.put(`${environment.apiUrl}/leave/${id}/cancel`, {})
      .subscribe({
        next: () => {
          this.snackBar.open('Leave cancelled.', 'Close', { duration: 3000 });
          this.loadLeaves();
        }
      });
  }
}