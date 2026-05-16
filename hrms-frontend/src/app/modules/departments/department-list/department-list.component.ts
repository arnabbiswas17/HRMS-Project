import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Department } from '../../../core/models';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-department-list',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatTableModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSnackBarModule, MatTooltipModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Department Management</h1>
        <p class="page-subtitle">Manage company departments</p>
      </div>
      <button class="btn-add" (click)="openModal()">
        <span class="material-icons">add</span> Add Department
      </button>
    </div>

    <!-- Department Cards -->
    <div class="dept-grid">
      <div class="dept-card" *ngFor="let d of departments">
        <div class="dept-icon">
          <span class="material-icons">corporate_fare</span>
        </div>
        <div class="dept-info">
          <h3>{{ d.name }}</h3>
          <p>{{ d.description || 'No description' }}</p>
          <div class="dept-stats">
            <span class="emp-count">
              <span class="material-icons count-icon">people_alt</span>
              {{ d.employeeCount }} Employees
            </span>
          </div>
        </div>
        <div class="dept-actions">
          <button class="btn-edit" (click)="editDept(d)" matTooltip="Edit">
            <span class="material-icons">edit</span>
          </button>
          <button class="btn-delete" (click)="deleteDept(d.id)" matTooltip="Delete">
            <span class="material-icons">delete_outline</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Modal -->
    <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>{{ editMode ? 'Edit Department' : 'Add Department' }}</h3>
          <button class="close-btn" (click)="closeModal()">
            <span class="material-icons">close</span>
          </button>
        </div>
        <form [formGroup]="deptForm" (ngSubmit)="saveDept()">
          <div class="modal-body">
            <mat-form-field appearance="outline" class="full-w">
              <mat-label>Department Name</mat-label>
              <input matInput formControlName="name" />
              <mat-error *ngIf="deptForm.get('name')?.hasError('required')">Required</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-w">
              <mat-label>Description</mat-label>
              <textarea matInput formControlName="description" rows="3"></textarea>
            </mat-form-field>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" (click)="closeModal()">Cancel</button>
            <button type="submit" class="btn-primary-sm" [disabled]="deptForm.invalid">Save</button>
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
      font-weight: 600; cursor: pointer; font-family: inherit; transition: background 0.15s;
    }
    .btn-add:hover { background: #1D4ED8; }
    .btn-add .material-icons { font-size: 18px; }

    .dept-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
    .dept-card {
      background: #fff; border-radius: 14px; padding: 20px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
      display: flex; gap: 14px; align-items: flex-start;
      transition: transform 0.15s, box-shadow 0.15s;
    }
    .dept-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.08); }
    .dept-icon {
      background: #EFF6FF; width: 52px; height: 52px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .dept-icon .material-icons { font-size: 26px; color: #2563EB; }
    .dept-info { flex: 1; }
    .dept-info h3 { font-size: 15px; font-weight: 700; color: #1A1F36; margin: 0 0 4px; }
    .dept-info p { font-size: 12.5px; color: #9CA3AF; margin: 0 0 10px; }
    .emp-count {
      display: flex; align-items: center; gap: 4px;
      background: #EFF6FF; color: #2563EB;
      padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 500;
      width: fit-content;
    }
    .count-icon { font-size: 14px; }
    .dept-actions { display: flex; flex-direction: column; gap: 4px; }
    .btn-edit, .btn-delete {
      width: 30px; height: 30px; border: none; border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; transition: background 0.15s; background: transparent;
    }
    .btn-edit .material-icons  { font-size: 17px; color: #3B82F6; }
    .btn-delete .material-icons{ font-size: 17px; color: #EF4444; }
    .btn-edit:hover   { background: #EFF6FF; }
    .btn-delete:hover { background: #FEF2F2; }

    /* Modal */
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; z-index: 9999; }
    .modal-box { background: #fff; border-radius: 18px; width: 440px; max-width: 95vw; box-shadow: 0 20px 60px rgba(0,0,0,0.15); animation: slideUp 0.2s ease-out; }
    .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px; border-bottom: 1px solid #F0F2F5; }
    .modal-header h3 { margin: 0; font-size: 17px; font-weight: 700; color: #1A1F36; }
    .close-btn { background: none; border: none; cursor: pointer; color: #6B7280; display: flex; align-items: center; padding: 4px; border-radius: 6px; }
    .close-btn:hover { background: #F0F2F5; }
    .modal-body { padding: 24px; display: flex; flex-direction: column; gap: 12px; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 16px 24px; border-top: 1px solid #F0F2F5; }
    .full-w { width: 100%; }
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
export class DepartmentListComponent implements OnInit {
  departments: Department[] = [];
  showModal = false;
  editMode  = false;
  editId?: number;
  deptForm!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadDepartments();
    this.deptForm = this.fb.group({
      name: ['', Validators.required],
      description: ['']
    });
  }

  loadDepartments(): void {
    this.http.get<Department[]>(`${environment.apiUrl}/department`)
      .subscribe(d => setTimeout(() => { this.departments = d; this.cdr.detectChanges(); }));
  }

  openModal(): void {
    this.editMode = false;
    this.deptForm.reset();
    this.showModal = true;
  }

  editDept(d: Department): void {
    this.editMode = true;
    this.editId = d.id;
    this.deptForm.patchValue(d);
    this.showModal = true;
  }

  saveDept(): void {
    if (this.deptForm.invalid) return;
    const url = this.editMode
      ? `${environment.apiUrl}/department/${this.editId}`
      : `${environment.apiUrl}/department`;
    const req = this.editMode
      ? this.http.put(url, this.deptForm.value)
      : this.http.post(url, this.deptForm.value);

    req.subscribe({
      next: () => {
        this.snackBar.open(
          this.editMode ? 'Department updated!' : 'Department created!',
          'Close', { duration: 3000 }
        );
        this.closeModal();
        this.loadDepartments();
      },
      error: (err) => {
        this.snackBar.open(
          err.error?.message ?? 'Error saving.',
          'Close', { duration: 4000 }
        );
      }
    });
  }

  deleteDept(id: number): void {
    if (!confirm('Delete this department?')) return;
    this.http.delete(`${environment.apiUrl}/department/${id}`)
      .subscribe({
        next: () => {
          this.snackBar.open('Department deleted.', 'Close', { duration: 3000 });
          this.loadDepartments();
        },
        error: (err) => {
          this.snackBar.open(
            err.error?.message ?? 'Cannot delete.',
            'Close', { duration: 4000 }
          );
        }
      });
  }

  closeModal(): void {
    this.showModal = false;
    this.editMode  = false;
  }
}