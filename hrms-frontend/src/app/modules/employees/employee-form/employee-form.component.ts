import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { EmployeeService } from '../../../core/services/employee.service';
import { Department } from '../../../core/models';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatDatepickerModule, MatNativeDateModule,
    MatSnackBarModule, MatProgressBarModule
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }
  ],
  template: `
    <div class="form-page">
      <div class="form-header">
        <button class="btn-back" (click)="goBack()">
          <span class="material-icons">arrow_back</span> Back
        </button>
        <span class="material-icons header-icon">{{ isEdit ? 'edit' : 'person_add' }}</span>
        <h1>{{ isEdit ? 'Edit Employee' : 'Add Employee' }}</h1>
      </div>

      <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="employee-form">

        <!-- Personal Info -->
        <div class="form-section">
          <div class="section-header"><span class="material-icons section-icon">person</span><h3 class="section-title">Personal Information</h3></div>
          <div class="form-grid">
            <mat-form-field appearance="outline">
              <mat-label>First Name</mat-label>
              <input matInput formControlName="firstName" />
              <mat-error *ngIf="form.get('firstName')?.hasError('required')">
                Required
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Last Name</mat-label>
              <input matInput formControlName="lastName" />
              <mat-error *ngIf="form.get('lastName')?.hasError('required')">
                Required
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput formControlName="email" type="email" />
              <mat-error *ngIf="form.get('email')?.hasError('email')">
                Invalid email
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Gender</mat-label>
              <mat-select formControlName="gender">
                <mat-option value="Male">Male</mat-option>
                <mat-option value="Female">Female</mat-option>
                <mat-option value="Other">Other</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Phone</mat-label>
              <input matInput formControlName="phone" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Date of Birth</mat-label>
              <input matInput [matDatepicker]="dobPicker"
                     formControlName="dateOfBirth" />
              <mat-datepicker-toggle matSuffix
                [for]="dobPicker"></mat-datepicker-toggle>
              <mat-datepicker #dobPicker></mat-datepicker>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>National ID</mat-label>
              <input matInput formControlName="nationalId" />
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-col">
              <mat-label>Address</mat-label>
              <textarea matInput formControlName="address" rows="2"></textarea>
            </mat-form-field>
          </div>
        </div>

        <!-- Employment Info -->
        <div class="form-section">
          <div class="section-header"><span class="material-icons section-icon">work</span><h3 class="section-title">Employment Information</h3></div>
          <div class="form-grid">
            <mat-form-field appearance="outline">
              <mat-label>Position</mat-label>
              <input matInput formControlName="position" />
              <mat-error *ngIf="form.get('position')?.hasError('required')">
                Required
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Department</mat-label>
              <mat-select formControlName="departmentId">
                <mat-option *ngFor="let d of departments"
                            [value]="d.id">{{ d.name }}</mat-option>
              </mat-select>
              <mat-error *ngIf="form.get('departmentId')?.hasError('required')">
                Required
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Date Hired</mat-label>
              <input matInput [matDatepicker]="hirePicker"
                     formControlName="dateHired" />
              <mat-datepicker-toggle matSuffix
                [for]="hirePicker"></mat-datepicker-toggle>
              <mat-datepicker #hirePicker></mat-datepicker>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Employment Status</mat-label>
              <mat-select formControlName="status">
                <mat-option value="1">Active</mat-option>
                <mat-option value="2">Inactive</mat-option>
                <mat-option value="4">On Leave</mat-option>
              </mat-select>
            </mat-form-field>
          </div>
        </div>

        <!-- Bank Info -->
        <div class="form-section">
          <div class="section-header"><span class="material-icons section-icon">account_balance</span><h3 class="section-title">Bank Information</h3></div>
          <div class="form-grid">
            <mat-form-field appearance="outline">
              <mat-label>Bank Name</mat-label>
              <input matInput formControlName="bankName" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Account Number</mat-label>
              <input matInput formControlName="accountNumber" />
            </mat-form-field>
          </div>
        </div>

        <!-- Actions -->
        <div class="form-actions">
          <button type="button" class="btn-cancel" (click)="goBack()">
            Cancel
          </button>
          <button type="submit" class="btn-submit"
                  [disabled]="form.invalid || loading">
            <span class="material-icons">{{ isEdit ? 'save' : 'person_add' }}</span>
            {{ isEdit ? 'Update Employee' : 'Create Employee' }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .form-page { max-width: 960px; margin: 0 auto; }
    .form-header {
      display: flex; align-items: center; gap: 14px; margin-bottom: 24px;
    }
    .btn-back {
      display: flex; align-items: center; gap: 6px;
      padding: 8px 16px; background: #fff; border: 1.5px solid #E2E8F0;
      border-radius: 10px; font-size: 13.5px; font-weight: 600;
      color: #475569; cursor: pointer; font-family: inherit;
      transition: all 0.15s;
    }
    .btn-back:hover { background: #F8FAFC; border-color: #CBD5E1; }
    .btn-back .material-icons { font-size: 18px; }
    .header-icon { font-size: 26px; color: #2563EB; }
    .form-header h1 { font-size: 22px; font-weight: 700; margin: 0; color: #1A1F36; }

    .employee-form { display: flex; flex-direction: column; gap: 20px; }

    .form-section {
      background: #fff; border-radius: 14px; padding: 24px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    }
    .section-header {
      display: flex; align-items: center; gap: 10px;
      margin-bottom: 20px; padding-bottom: 14px;
      border-bottom: 1px solid #F0F2F5;
    }
    .section-icon { font-size: 20px; color: #2563EB; }
    .section-title {
      font-size: 15px; font-weight: 700; color: #1A1F36; margin: 0;
    }
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 16px;
    }
    .full-col { grid-column: 1 / -1; }
    mat-form-field { width: 100%; }

    .form-actions {
      display: flex; justify-content: flex-end;
      gap: 12px; padding: 8px 0 24px;
    }
    .btn-cancel {
      padding: 10px 24px; background: #fff; border: 1.5px solid #E2E8F0;
      border-radius: 10px; font-size: 14px; font-weight: 600;
      color: #64748B; cursor: pointer; font-family: inherit;
      transition: all 0.15s;
    }
    .btn-cancel:hover { background: #F8FAFC; border-color: #CBD5E1; }
    .btn-submit {
      display: flex; align-items: center; gap: 8px;
      padding: 10px 24px; background: #2563EB;
      color: #fff; border: none; border-radius: 10px;
      font-size: 14px; font-weight: 600; cursor: pointer; font-family: inherit;
      transition: all 0.15s;
    }
    .btn-submit:hover { background: #1D4ED8; }
    .btn-submit:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-submit .material-icons { font-size: 18px; }
  `]
})
export class EmployeeFormComponent implements OnInit {
  form!: FormGroup;
  departments: Department[] = [];
  loading = false;
  isEdit = false;
  employeeId?: number;

  constructor(
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar,
    private http: HttpClient,
    private authService: AuthService
  ) {}

  get isEmployeeRole(): boolean {
    return this.authService.getRole() === 'Employee';
  }

  ngOnInit(): void {
    this.initForm();
    this.loadDepartments();

    this.employeeId = this.route.snapshot.params['id'];
    if (this.employeeId) {
      this.isEdit = true;
      this.loadEmployee(this.employeeId);
    } else if (this.isEmployeeRole) {
      // Employees cannot create new employees
      this.snackBar.open('You do not have permission to add employees.', 'Close', { duration: 3000 });
      this.router.navigate(['/employees']);
    }
  }

  initForm(): void {
    this.form = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      gender: [''],
      phone: [''],
      address: [''],
      position: ['', Validators.required],
      departmentId: ['', Validators.required],
      accountNumber: [''],
      bankName: [''],
      status: [1],
      dateOfBirth: [null, Validators.required],
      dateHired: [new Date()],
      nationalId: ['']
    });
  }

  loadDepartments(): void {
    this.http.get<Department[]>(`${environment.apiUrl}/department`)
      .subscribe(d => this.departments = d);
  }

  loadEmployee(id: number): void {
    this.loading = true;
    this.employeeService.getById(id).subscribe({
      next: (emp) => {
        // If Employee role, verify they own this profile
        if (this.isEmployeeRole) {
          const currentEmail = this.authService.getEmail().toLowerCase();
          if (emp.email.toLowerCase() !== currentEmail) {
            this.snackBar.open('You can only edit your own profile.', 'Close', { duration: 3000 });
            this.router.navigate(['/employees']);
            return;
          }
        }

        this.form.patchValue({
          ...emp,
          dateOfBirth: new Date(emp.dateOfBirth),
          dateHired: new Date(emp.dateHired)
        });

        // Disable fields that Employee role cannot edit
        if (this.isEmployeeRole) {
          this.form.get('position')?.disable();
          this.form.get('departmentId')?.disable();
          this.form.get('status')?.disable();
          this.form.get('dateHired')?.disable();
          this.form.get('email')?.disable();
          this.form.get('accountNumber')?.disable();
          this.form.get('bankName')?.disable();
        }

        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading = true;

    const payload = {
      ...this.form.getRawValue(),
      status: Number(this.form.getRawValue().status)
    };

    const request = this.isEdit
      ? this.employeeService.update(this.employeeId!, payload)
      : this.employeeService.create(payload);

    request.subscribe({
      next: () => {
        this.snackBar.open(
          this.isEdit ? 'Employee updated!' : 'Employee created!',
          'Close', { duration: 3000 }
        );
        this.router.navigate(['/employees']);
      },
      error: (err) => {
        this.loading = false;
        this.snackBar.open(
          err.error?.message ?? 'An error occurred.',
          'Close', { duration: 4000 }
        );
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/employees']);
  }
}