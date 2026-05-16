import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { SalaryService } from '../../../core/services/salary.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { PayrollService } from '../../../core/services/payroll.service';
import { Salary, Employee } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatNativeDateModule, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-salary-list',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatTableModule, MatButtonModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatSnackBarModule, MatCardModule, MatTooltipModule,
    MatDatepickerModule, MatNativeDateModule
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Salary Management</h1>
        <p class="page-subtitle">Set and manage employee salaries</p>
      </div>
      <button class="btn-add" (click)="openSalaryModal()">
        <span class="material-icons">add</span> Set Salary
      </button>
    </div>

    <div class="table-card">
      <table mat-table [dataSource]="salaries" class="hrms-table">

        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let s">
            <div class="emp-cell">
              <div class="emp-av">{{ s.employeeName?.charAt(0) }}</div>
              <div>
                <span class="emp-nm">{{ s.employeeName }}</span>
                <span class="emp-dept">{{ s.departmentName }}</span>
              </div>
            </div>
          </td>
        </ng-container>

        <ng-container matColumnDef="basic">
          <th mat-header-cell *matHeaderCellDef>Basic Salary</th>
          <td mat-cell *matCellDef="let s">
            \${{ s.basicSalary | number:'1.0-0' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="allowances">
          <th mat-header-cell *matHeaderCellDef>Allowances</th>
          <td mat-cell *matCellDef="let s">
            \${{ (s.housingAllowance + s.transportAllowance + s.medicalAllowance + s.otherAllowances) | number:'1.0-0' }}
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
          <td mat-cell *matCellDef="let s" class="deduction-cell">
            -\${{ s.totalDeductions | number:'1.0-0' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="net">
          <th mat-header-cell *matHeaderCellDef>Net Salary</th>
          <td mat-cell *matCellDef="let s">
            <strong class="net-amount">
              \${{ s.netSalary | number:'1.0-0' }}
            </strong>
          </td>
        </ng-container>

        <ng-container matColumnDef="effectiveDate">
          <th mat-header-cell *matHeaderCellDef>Effective</th>
          <td mat-cell *matCellDef="let s">
            {{ s.effectiveDate | date:'dd/MM/yyyy' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef>Actions</th>
          <td mat-cell *matCellDef="let s">
            <div class="action-btns">
              <button class="act-btn edit" matTooltip="Edit" (click)="editSalary(s)">
                <span class="material-icons">edit</span>
              </button>
              <button class="act-btn bonus" matTooltip="Apply Bonus" (click)="openBonusModal(s)">
                <span class="material-icons">card_giftcard</span>
              </button>
              <button class="act-btn delete" matTooltip="Delete" (click)="deleteSalary(s)" *ngIf="isAdmin">
                <span class="material-icons">delete_outline</span>
              </button>
            </div>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
      </table>
    </div>

    <div class="modal-overlay" *ngIf="showSalaryModal" (click)="closeModals()">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>{{ editMode ? 'Edit Salary' : 'Set New Salary' }}</h3>
          <button class="close-btn" (click)="closeModals()">
            <span class="material-icons">close</span>
          </button>
        </div>

        <form [formGroup]="salaryForm" (ngSubmit)="saveSalary()">
          <div class="modal-body">

            <mat-form-field appearance="outline" class="full-w" *ngIf="!editMode">
              <mat-label>Employee</mat-label>
              <mat-select formControlName="employeeId">
                <mat-option *ngFor="let e of allEmployees" [value]="e.id">{{ e.fullName }}</mat-option>
              </mat-select>
            </mat-form-field>

            <div class="two-col">
              <mat-form-field appearance="outline">
                <mat-label>Basic Salary</mat-label>
                <input matInput type="number" formControlName="basicSalary" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Effective Date</mat-label>
                <input matInput [matDatepicker]="effPicker" formControlName="effectiveDate" placeholder="dd/mm/yyyy" />
                <mat-datepicker-toggle matSuffix [for]="effPicker"></mat-datepicker-toggle>
                <mat-datepicker #effPicker></mat-datepicker>
              </mat-form-field>
            </div>

            <p class="subsection">Allowances</p>
            <div class="four-col">
              <mat-form-field appearance="outline">
                <mat-label>Housing</mat-label>
                <input matInput type="number" formControlName="housingAllowance" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Transport</mat-label>
                <input matInput type="number" formControlName="transportAllowance" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Medical</mat-label>
                <input matInput type="number" formControlName="medicalAllowance" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Other</mat-label>
                <input matInput type="number" formControlName="otherAllowances" />
              </mat-form-field>
            </div>

            <p class="subsection">Deductions</p>
            <div class="three-col">
              <mat-form-field appearance="outline">
                <mat-label>Tax</mat-label>
                <input matInput type="number" formControlName="taxDeduction" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Social Security</mat-label>
                <input matInput type="number" formControlName="socialSecurityDeduction" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Other Deductions</mat-label>
                <input matInput type="number" formControlName="otherDeductions" />
              </mat-form-field>
            </div>

            <div class="salary-preview">
              <div class="preview-row">
                <span>Gross Salary</span>
                <strong>\${{ calculateGross() | number:'1.0-0' }}</strong>
              </div>
              <div class="preview-row deduct">
                <span>Total Deductions</span>
                <strong>-\${{ calculateDeductions() | number:'1.0-0' }}</strong>
              </div>
              <div class="preview-row net">
                <span>Net Salary</span>
                <strong>\${{ calculateNet() | number:'1.0-0' }}</strong>
              </div>
            </div>

            <mat-form-field appearance="outline" class="full-w">
              <mat-label>Notes</mat-label>
              <textarea matInput formControlName="notes" rows="2"></textarea>
            </mat-form-field>
          </div>

          <div class="modal-footer">
            <button class="btn-secondary" type="button" (click)="closeModals()">Cancel</button>
            <button class="btn-primary-sm" type="submit" [disabled]="salaryForm.invalid">Save</button>
          </div>
        </form>
      </div>
    </div>

    <div class="modal-overlay" *ngIf="showBonusModal" (click)="closeModals()">
      <div class="modal-box small" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>Apply Bonus</h3>
          <button class="close-btn" (click)="closeModals()">
            <span class="material-icons">close</span>
          </button>
        </div>
        <form [formGroup]="bonusForm" (ngSubmit)="applyBonus()">
          <div class="modal-body">
            <p class="emp-name-label">
              Employee: <strong>{{ selectedSalary?.employeeName }}</strong>
            </p>
            
            <div class="existing-bonus-alert" *ngIf="checkingBonus">
              <span class="material-icons spinner">sync</span> Checking payroll records...
            </div>
            <div class="existing-bonus-alert info" *ngIf="!checkingBonus && existingBonus">
              <span class="material-icons">info</span>
              <div>
                A bonus of <strong>\${{ bonusForm.get('amount')?.value | number:'1.0-0' }}</strong> is currently applied to this month's payroll. You can update or remove it below.
              </div>
            </div>
            <div class="existing-bonus-alert warning" *ngIf="!checkingBonus && noPayrollExists">
              <span class="material-icons">warning</span>
              <div>
                Payroll has not been generated for this month yet. You must generate payroll before applying a bonus.
              </div>
            </div>

            <div class="two-col mt-3">
              <mat-form-field appearance="outline">
                <mat-label>Month</mat-label>
                <mat-select formControlName="month">
                  <mat-option *ngFor="let m of months" [value]="m.val">
                    {{ m.name }}
                  </mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Year</mat-label>
                <input matInput type="number" formControlName="year" />
              </mat-form-field>
            </div>
            <mat-form-field appearance="outline" class="full-w">
              <mat-label>Bonus Amount ($)</mat-label>
              <input matInput type="number" formControlName="amount" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-w">
              <mat-label>Reason</mat-label>
              <input matInput formControlName="reason" />
            </mat-form-field>
          </div>
          <div class="modal-footer">
            <button class="btn-secondary" type="button" (click)="closeModals()">Cancel</button>
            <button class="btn-danger" type="button" *ngIf="existingBonus && !noPayrollExists" (click)="deleteBonus()">Remove Bonus</button>
            <button class="btn-primary-sm" type="submit" [disabled]="bonusForm.invalid || noPayrollExists || checkingBonus">
              {{ existingBonus ? 'Update Bonus' : 'Apply Bonus' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .page-title { font-size: 22px; font-weight: 700; color: #1A1F36; margin: 0; }
    .page-subtitle { color: #6B7280; font-size: 13px; margin: 4px 0 0; }
    .btn-add { display: flex; align-items: center; gap: 6px; padding: 10px 20px; background: #2563EB; color: #fff; border: none; border-radius: 10px; font-size: 14px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 0.15s; }
    .btn-add:hover { background: #1D4ED8; }
    .btn-add .material-icons { font-size: 18px; }

    .table-card { background: #fff; border-radius: 14px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); overflow: hidden; }
    .hrms-table { width: 100%; }
    .hrms-table th { background: #F8FAFC; font-weight: 600; font-size: 11.5px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px; }

    .emp-cell { display: flex; align-items: center; gap: 12px; }
    .emp-av { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #2563EB, #1D4ED8); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 14px; }
    .emp-nm  { display: block; font-weight: 600; font-size: 14px; color: #1A1F36; }
    .emp-dept{ display: block; font-size: 12.5px; color: #6B7280; }

    .deduction-cell { color: #EF4444; }
    .net-amount { color: #2563EB; font-size: 15px; }

    .action-btns { display: flex; gap: 6px; }
    .act-btn { width: 32px; height: 32px; border-radius: 8px; border: none; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.15s; background: #F5F7FA; color: #6B7280; }
    .act-btn:hover { transform: translateY(-1px); }
    .act-btn .material-icons { font-size: 17px; }
    .act-btn.edit:hover { background: #EFF6FF; color: #2563EB; }
    .act-btn.bonus:hover { background: #FFFBEB; color: #F59E0B; }
    .act-btn.delete:hover { background: #FEF2F2; color: #EF4444; }

    /* Modals */
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; z-index: 9999; }
    .modal-box { background: #fff; border-radius: 18px; width: 600px; max-width: 95vw; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 60px rgba(0,0,0,0.15); animation: slideUp 0.2s ease-out; }
    .modal-box.small { width: 450px; }
    .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px; border-bottom: 1px solid #F0F2F5; }
    .modal-header h3 { margin: 0; font-size: 17px; font-weight: 700; color: #1A1F36; }
    .close-btn { background: none; border: none; cursor: pointer; color: #6B7280; display: flex; align-items: center; padding: 4px; border-radius: 6px; }
    .close-btn:hover { background: #F0F2F5; }
    .modal-body { padding: 24px; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 16px 24px; border-top: 1px solid #F0F2F5; }
    .full-w { width: 100%; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .three-col { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }
    .four-col { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 12px; }
    .subsection { margin: 4px 0 0; font-weight: 600; font-size: 12px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px; }
    .salary-preview { background: #F8FAFC; border-radius: 12px; padding: 16px; margin-bottom: 16px; }
    .preview-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; color: #1A1F36; }
    .preview-row.deduct strong { color: #EF4444; }
    .preview-row.net { border-top: 1px solid #E8ECF0; margin-top: 6px; padding-top: 10px; font-size: 16px; }
    .preview-row.net strong { color: #2563EB; font-size: 18px; }
    .emp-name-label { margin: 0 0 12px; font-size: 14px; padding: 12px; background: #F8FAFC; border-radius: 8px; }
    .mt-3 { margin-top: 16px; }
    
    .existing-bonus-alert { display: flex; align-items: flex-start; gap: 8px; padding: 12px; border-radius: 8px; font-size: 13.5px; line-height: 1.4; color: #4B5563; background: #F3F4F6; margin-bottom: 16px; border: 1px solid #E5E7EB; }
    .existing-bonus-alert.info { background: #EFF6FF; border-color: #BFDBFE; color: #1E3A8A; }
    .existing-bonus-alert.info .material-icons { color: #3B82F6; }
    .existing-bonus-alert.warning { background: #FEF2F2; border-color: #FECACA; color: #991B1B; }
    .existing-bonus-alert.warning .material-icons { color: #EF4444; }
    .existing-bonus-alert .material-icons { font-size: 18px; margin-top: 2px; }
    .spinner { animation: spin 1s linear infinite; }

    .btn-secondary { padding: 9px 20px; background: #F5F7FA; border: 1px solid #E8ECF0; border-radius: 10px; font-size: 13.5px; cursor: pointer; font-family: inherit; color: #1A1F36; font-weight: 500; }
    .btn-primary-sm { padding: 9px 20px; background: #2563EB; color: #fff; border: none; border-radius: 10px; font-size: 13.5px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 0.15s; }
    .btn-primary-sm:hover { background: #1D4ED8; }
    .btn-primary-sm:disabled { opacity: 0.5; cursor: not-allowed; }
    
    .btn-danger { padding: 9px 20px; background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA; border-radius: 10px; font-size: 13.5px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 0.15s; }
    .btn-danger:hover { background: #FEE2E2; }

    @keyframes spin { 100% { transform: rotate(360deg); } }
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class SalaryListComponent implements OnInit {
  salaries: Salary[] = [];
  allEmployees: Employee[] = [];
  selectedSalary: Salary | null = null;

  showSalaryModal = false;
  showBonusModal  = false;
  editMode = false;
  editSalaryId?: number;

  existingBonus = false;
  noPayrollExists = false;
  checkingBonus = false;

  salaryForm!: FormGroup;
  bonusForm!: FormGroup;

  displayedColumns = [
    'employee', 'basic', 'allowances', 'gross',
    'deductions', 'net', 'effectiveDate', 'actions'
  ];

  months = [
    { val: 1, name: 'January' }, { val: 2, name: 'February' },
    { val: 3, name: 'March' },   { val: 4, name: 'April' },
    { val: 5, name: 'May' },     { val: 6, name: 'June' },
    { val: 7, name: 'July' },    { val: 8, name: 'August' },
    { val: 9, name: 'September' },{ val: 10, name: 'October' },
    { val: 11, name: 'November' },{ val: 12, name: 'December' }
  ];

  constructor(
    private fb: FormBuilder,
    private salaryService: SalaryService,
    private employeeService: EmployeeService,
    private payrollService: PayrollService,
    private authService: AuthService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {}

  get isAdmin(): boolean {
    return this.authService.hasRole('Admin');
  }

  ngOnInit(): void {
    this.loadSalaries();
    this.loadEmployees();
    this.initForms();
  }

  loadSalaries(): void {
    this.salaryService.getAllActive().subscribe(s => setTimeout(() => { this.salaries = s; this.cdr.detectChanges(); }));
  }

  loadEmployees(): void {
    this.employeeService.getAll({ pageSize: 999 })
      .subscribe(r => setTimeout(() => { this.allEmployees = r.data; this.cdr.detectChanges(); }));
  }

  initForms(): void {
    const today = new Date().toISOString().split('T')[0];
    this.salaryForm = this.fb.group({
      employeeId: ['', Validators.required],
      basicSalary: [0, [Validators.required, Validators.min(0)]],
      housingAllowance: [0],
      transportAllowance: [0],
      medicalAllowance: [0],
      otherAllowances: [0],
      taxDeduction: [0],
      socialSecurityDeduction: [0],
      otherDeductions: [0],
      effectiveDate: [today, Validators.required],
      notes: ['']
    });

    this.bonusForm = this.fb.group({
      amount: [0, [Validators.required, Validators.min(0)]], // allow 0 for delete
      reason: ['', Validators.required],
      month: [new Date().getMonth() + 1, Validators.required],
      year: [new Date().getFullYear(), Validators.required]
    });

    // Listen to changes to fetch existing bonus
    this.bonusForm.get('month')?.valueChanges.subscribe(() => this.checkExistingBonus());
    this.bonusForm.get('year')?.valueChanges.subscribe(() => this.checkExistingBonus());
  }

  openSalaryModal(): void {
    this.editMode = false;
    this.salaryForm.reset();
    this.salaryForm.patchValue({
      effectiveDate: new Date().toISOString().split('T')[0]
    });
    this.showSalaryModal = true;
  }

  editSalary(s: Salary): void {
    this.editMode = true;
    this.editSalaryId = s.id;
    this.salaryForm.patchValue({
      ...s,
      effectiveDate: new Date(s.effectiveDate).toISOString().split('T')[0]
    });
    this.showSalaryModal = true;
  }

  openBonusModal(s: Salary): void {
    this.selectedSalary = s;
    this.bonusForm.reset({
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
      amount: 0,
      reason: ''
    });
    this.showBonusModal = true;
    this.checkExistingBonus();
  }

  checkExistingBonus(): void {
    if (!this.selectedSalary || !this.showBonusModal) return;
    
    const m = this.bonusForm.get('month')?.value;
    const y = this.bonusForm.get('year')?.value;
    if (!m || !y) return;

    this.checkingBonus = true;
    this.existingBonus = false;
    this.noPayrollExists = false;
    
    this.payrollService.getEmployeePayroll(this.selectedSalary.employeeId, y, m).subscribe({
      next: (payroll) => {
        this.checkingBonus = false;
        if (payroll.bonus > 0) {
          this.existingBonus = true;
          const reason = payroll.notes?.includes('Bonus updated:') 
            ? payroll.notes.split('Bonus updated: ')[1] 
            : payroll.notes?.includes('Bonus:') 
              ? payroll.notes.split('Bonus: ')[1] 
              : 'Existing Bonus';

          this.bonusForm.patchValue({ amount: payroll.bonus, reason: reason }, { emitEvent: false });
        } else {
          this.bonusForm.patchValue({ amount: 0, reason: '' }, { emitEvent: false });
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.checkingBonus = false;
        this.noPayrollExists = true;
        this.bonusForm.patchValue({ amount: 0, reason: '' }, { emitEvent: false });
        this.cdr.detectChanges();
      }
    });
  }

  deleteBonus(): void {
    if (!confirm('Are you sure you want to completely remove this bonus?')) return;
    
    this.bonusForm.patchValue({ amount: 0, reason: 'Bonus removed' });
    this.applyBonus();
  }

  saveSalary(): void {
    if (this.salaryForm.invalid) return;
    
    const f = this.salaryForm.value;
    const payload = {
      ...f,
      basicSalary: f.basicSalary || 0,
      housingAllowance: f.housingAllowance || 0,
      transportAllowance: f.transportAllowance || 0,
      medicalAllowance: f.medicalAllowance || 0,
      otherAllowances: f.otherAllowances || 0,
      taxDeduction: f.taxDeduction || 0,
      socialSecurityDeduction: f.socialSecurityDeduction || 0,
      otherDeductions: f.otherDeductions || 0
    };

    const request = this.editMode
      ? this.salaryService.updateSalary(this.editSalaryId!, payload)
      : this.salaryService.setSalary(payload);

    request.subscribe({
      next: () => {
        this.snackBar.open('Salary saved!', 'Close', { duration: 3000 });
        this.closeModals();
        this.loadSalaries();
      },
      error: (err) => {
        this.snackBar.open(err.error?.message ?? 'Error saving salary.',
          'Close', { duration: 4000 });
      }
    });
  }

  applyBonus(): void {
    if (!this.selectedSalary || this.bonusForm.invalid || this.noPayrollExists) return;
    const payload = {
      employeeId: this.selectedSalary.employeeId,
      ...this.bonusForm.value
    };

    this.salaryService.applyBonus(payload).subscribe({
      next: () => {
        this.snackBar.open(this.bonusForm.get('amount')?.value === 0 ? 'Bonus removed successfully.' : 'Bonus successfully updated.', 'Close', { duration: 3000 });
        this.closeModals();
        this.loadSalaries();
      },
      error: (err) => {
        this.snackBar.open(err.error?.message ?? 'Error applying bonus.',
          'Close', { duration: 4000 });
      }
    });
  }

  calculateGross(): number {
    const f = this.salaryForm.value;
    return (f.basicSalary || 0) + (f.housingAllowance || 0) +
           (f.transportAllowance || 0) + (f.medicalAllowance || 0) +
           (f.otherAllowances || 0);
  }

  calculateDeductions(): number {
    const f = this.salaryForm.value;
    return (f.taxDeduction || 0) + (f.socialSecurityDeduction || 0) +
           (f.otherDeductions || 0);
  }

  calculateNet(): number {
    return this.calculateGross() - this.calculateDeductions();
  }

  closeModals(): void {
    this.showSalaryModal = false;
    this.showBonusModal  = false;
    this.selectedSalary  = null;
    this.editMode = false;
    this.checkingBonus = false;
  }

  deleteSalary(s: Salary): void {
    if (confirm('Are you sure you want to deactivate the salary for ' + s.employeeName + '?')) {
      this.salaryService.deactivateSalary(s.id).subscribe({
        next: () => {
          this.snackBar.open('Salary deactivated successfully.', 'Close', { duration: 3000 });
          this.loadSalaries();
        },
        error: (err) => {
          this.snackBar.open(err.error?.message ?? 'Failed to deactivate salary.', 'Close', { duration: 4000 });
        }
      });
    }
  }
}