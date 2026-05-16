import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { EmployeeService } from '../../../core/services/employee.service';
import { Employee, PagedResult, Department } from '../../../core/models';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink, ReactiveFormsModule,
    MatTableModule, MatPaginatorModule, MatSelectModule,
    MatInputModule, MatButtonModule, MatChipsModule,
    MatProgressBarModule, MatDialogModule, MatSnackBarModule,
    MatTooltipModule, MatFormFieldModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Employee Management</h1>
        <p class="page-subtitle">Manage all employee records</p>
      </div>
      <button class="btn-add" routerLink="/employees/new" *ngIf="canEdit">
        <span class="material-icons">add</span> Add Employee
      </button>
    </div>

    <div class="filters-card">
      <div class="search-wrap">
        <span class="material-icons s-icon">search</span>
        <input class="s-input" [formControl]="searchCtrl" placeholder="Search employees..." />
      </div>

      <mat-form-field appearance="outline" class="filter-field">
        <mat-label>Department</mat-label>
        <mat-select [formControl]="deptCtrl">
          <mat-option value="">All Departments</mat-option>
          <mat-option *ngFor="let d of departments" [value]="d.id">{{ d.name }}</mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field appearance="outline" class="filter-field">
        <mat-label>Status</mat-label>
        <mat-select [formControl]="statusCtrl">
          <mat-option value="">All Statuses</mat-option>
          <mat-option value="Active">Active</mat-option>
          <mat-option value="Inactive">Inactive</mat-option>
          <mat-option value="OnLeave">On Leave</mat-option>
          <mat-option value="Terminated">Terminated</mat-option>
        </mat-select>
      </mat-form-field>

      <button class="btn-clear" (click)="clearFilters()">
        <span class="material-icons">close</span> Clear
      </button>
    </div>

    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>

    <div class="table-card">
      <div class="table-meta">
        <span>{{ result?.totalCount ?? 0 }} employees found</span>
      </div>

      <table mat-table [dataSource]="employees" class="hrms-table">

        <ng-container matColumnDef="name">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let e">
            <div class="employee-cell">
              <div class="emp-avatar">{{ e.firstName.charAt(0) }}</div>
              <div>
                <span class="emp-name">{{ e.fullName }}</span>
                <span class="emp-email">{{ e.email }}</span>
              </div>
            </div>
          </td>
        </ng-container>

        <ng-container matColumnDef="position">
          <th mat-header-cell *matHeaderCellDef>Position</th>
          <td mat-cell *matCellDef="let e">{{ e.position }}</td>
        </ng-container>

        <ng-container matColumnDef="gender">
          <th mat-header-cell *matHeaderCellDef>Gender</th>
          <td mat-cell *matCellDef="let e">{{ e.gender || '-' }}</td>
        </ng-container>

        <ng-container matColumnDef="department">
          <th mat-header-cell *matHeaderCellDef>Department</th>
          <td mat-cell *matCellDef="let e">
            <span class="dept-chip">{{ e.departmentName }}</span>
          </td>
        </ng-container>

        <ng-container matColumnDef="salary">
          <th mat-header-cell *matHeaderCellDef>Net Salary</th>
          <td mat-cell *matCellDef="let e">
            <span *ngIf="e.currentSalary">
              \${{ e.currentSalary | number:'1.0-0' }}
            </span>
            <span *ngIf="!e.currentSalary" class="no-salary">Not set</span>
          </td>
        </ng-container>

        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let e">
            <span class="status-badge" [ngClass]="getStatusClass(e.status)">
              {{ e.status }}
            </span>
          </td>
        </ng-container>

        <ng-container matColumnDef="dateHired">
          <th mat-header-cell *matHeaderCellDef>Date Hired</th>
          <td mat-cell *matCellDef="let e">
            {{ e.dateHired | date:'dd/MM/yyyy' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef>Actions</th>
          <td mat-cell *matCellDef="let e">
            <div class="action-btns">
              <button class="act-btn view" [routerLink]="['/employees', e.id]" matTooltip="View Details">
                <span class="material-icons">visibility</span>
              </button>
              <button class="act-btn edit" [routerLink]="['/employees', e.id, 'edit']" matTooltip="Edit" *ngIf="canEdit || currentUserEmail === e.email">
                <span class="material-icons">edit</span>
              </button>
              <button class="act-btn delete" (click)="deleteEmployee(e)" matTooltip="Terminate" *ngIf="canEdit">
                <span class="material-icons">delete_outline</span>
              </button>
            </div>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns;"
            class="table-row"></tr>

        <tr class="mat-row" *matNoDataRow>
          <td class="mat-cell no-data" [attr.colspan]="displayedColumns.length">
            No employees found
          </td>
        </tr>
      </table>

      <mat-paginator
        [length]="result?.totalCount ?? 0"
        [pageSize]="pageSize"
        [pageSizeOptions]="[5, 10, 25, 50]"
        (page)="onPageChange($event)">
      </mat-paginator>
    </div>
  `,
  styles: [`
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .page-title { font-size: 22px; font-weight: 700; color: #1A1F36; margin: 0; }
    .page-subtitle { color: #6B7280; margin: 4px 0 0; font-size: 13px; }
    .btn-add {
      display: flex; align-items: center; gap: 6px;
      padding: 9px 18px; background: #2563EB; color: #fff;
      border: none; border-radius: 10px; font-size: 13.5px;
      font-weight: 600; cursor: pointer; font-family: inherit;
      transition: background 0.15s;
    }
    .btn-add:hover { background: #1D4ED8; }
    .btn-add .material-icons { font-size: 18px; }

    .filters-card {
      background: #fff; border-radius: 14px;
      padding: 16px 20px; margin-bottom: 20px;
      display: flex; gap: 12px; align-items: center;
      flex-wrap: wrap; box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    }
    .search-wrap {
      display: flex; align-items: center; gap: 8px;
      background: #F5F7FA; border: 1px solid #E8ECF0;
      border-radius: 10px; padding: 8px 12px; flex: 1; min-width: 200px;
    }
    .s-icon { font-size: 18px; color: #9CA3AF; }
    .s-input { border: none; background: none; outline: none; font-size: 13.5px; color: #1A1F36; width: 100%; font-family: inherit; }
    .filter-field { min-width: 160px; }
    .btn-clear {
      display: flex; align-items: center; gap: 4px;
      padding: 8px 14px; background: #F5F7FA; border: 1px solid #E8ECF0;
      border-radius: 10px; font-size: 13px; cursor: pointer;
      color: #6B7280; font-family: inherit;
    }
    .btn-clear .material-icons { font-size: 16px; }

    .table-card { background: #fff; border-radius: 14px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); overflow: hidden; }
    .table-meta { padding: 14px 20px; border-bottom: 1px solid #F0F2F5; font-size: 13px; color: #6B7280; }
    .hrms-table { width: 100%; }
    .hrms-table th { background: #F8FAFC; font-weight: 600; font-size: 11.5px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px; }
    .table-row:hover td { background: #F9FAFB; }

    .employee-cell { display: flex; align-items: center; gap: 12px; }
    .emp-avatar {
      width: 36px; height: 36px; border-radius: 50%;
      background: linear-gradient(135deg, #2563EB, #1D4ED8);
      display: flex; align-items: center; justify-content: center;
      color: #fff; font-weight: 700; font-size: 14px; flex-shrink: 0;
    }
    .emp-name { display: block; font-weight: 600; font-size: 13.5px; color: #1A1F36; }
    .emp-email { display: block; font-size: 12px; color: #9CA3AF; }

    .dept-chip { background: #EFF6FF; color: #2563EB; padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 500; }
    .status-badge { padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .status-active     { background: #DCFCE7; color: #15803D; }
    .status-inactive   { background: #F3F4F6; color: #6B7280; }
    .status-onleave    { background: #FEF3C7; color: #B45309; }
    .status-terminated { background: #FEE2E2; color: #DC2626; }
    .no-salary { color: #D1D5DB; font-size: 12px; }

    .action-btns { display: flex; gap: 4px; }
    .act-btn {
      width: 32px; height: 32px; border: none; border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; transition: background 0.15s;
      background: transparent;
    }
    .act-btn .material-icons { font-size: 18px; }
    .act-btn.view { color: #2563EB; } .act-btn.view:hover { background: #EFF6FF; }
    .act-btn.edit { color: #3B82F6; } .act-btn.edit:hover { background: #EFF6FF; }
    .act-btn.delete { color: #EF4444; } .act-btn.delete:hover { background: #FEF2F2; }
    .no-data { padding: 40px; text-align: center; color: #9CA3AF; }
  `]
})
export class EmployeeListComponent implements OnInit {
  employees: Employee[] = [];
  result: PagedResult<Employee> | null = null;
  departments: Department[] = [];
  loading = false;
  page = 1;
  pageSize = 10;

  get displayedColumns(): string[] {
    const cols = ['name', 'position', 'gender', 'department', 'salary', 'status', 'dateHired', 'actions'];
    if (this.authService.getRole() === 'Employee') {
      return cols.filter(c => c !== 'salary');
    }
    return cols;
  }

  searchCtrl = new FormControl('');
  deptCtrl   = new FormControl('');
  statusCtrl = new FormControl('');

  constructor(
    private employeeService: EmployeeService,
    private http: HttpClient,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    public authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  get canEdit(): boolean {
    return this.authService.hasRole('Admin', 'HR');
  }

  get currentUserEmail(): string {
    return this.authService.getEmail();
  }

  ngOnInit(): void {
    this.loadDepartments();
    this.loadEmployees();

    this.searchCtrl.valueChanges
      .pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => { this.page = 1; this.loadEmployees(); });

    this.deptCtrl.valueChanges.subscribe(() => {
      this.page = 1; this.loadEmployees();
    });
    this.statusCtrl.valueChanges.subscribe(() => {
      this.page = 1; this.loadEmployees();
    });
  }

  loadDepartments(): void {
    this.http.get<Department[]>(`${environment.apiUrl}/department`)
      .subscribe(d => setTimeout(() => { this.departments = d; this.cdr.detectChanges(); }));
  }

  loadEmployees(): void {
    this.loading = true;
    const filter = {
      searchTerm: this.searchCtrl.value ?? '',
      departmentId: this.deptCtrl.value ? Number(this.deptCtrl.value) : undefined,
      status: this.statusCtrl.value || undefined,
      page: this.page,
      pageSize: this.pageSize,
      sortBy: 'FirstName',
      sortDescending: false
    };

    this.employeeService.getAll(filter).subscribe({
      next: (res) => {
        setTimeout(() => {
          this.result = res;
          this.employees = res.data;
          this.loading = false;
          this.cdr.detectChanges();
        });
      },
      error: (err) => { console.error('Employee load error:', err); setTimeout(() => { this.loading = false; this.cdr.detectChanges(); }); }
    });
  }

  onPageChange(event: PageEvent): void {
    this.page = event.pageIndex + 1;
    this.pageSize = event.pageSize;
    this.loadEmployees();
  }

  getStatusClass(status: string): string {
    return 'status-' + status.toLowerCase().replace(' ', '');
  }

  clearFilters(): void {
    this.searchCtrl.setValue('');
    this.deptCtrl.setValue('');
    this.statusCtrl.setValue('');
  }

  deleteEmployee(emp: Employee): void {
    if (confirm(`Terminate ${emp.fullName}?`)) {
      this.employeeService.delete(emp.id).subscribe({
        next: () => {
          this.snackBar.open('Employee terminated.', 'Close', { duration: 3000 });
          this.loadEmployees();
        },
        error: (err) => {
          this.snackBar.open(err.error?.message ?? 'Error occurred.', 'Close',
            { duration: 3000 });
        }
      });
    }
  }
}