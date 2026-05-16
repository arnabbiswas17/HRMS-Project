import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatFormFieldModule, MatInputModule,
    MatButtonModule, MatProgressSpinnerModule, MatSnackBarModule, MatIconModule
  ],
  template: `
    <div class="reset-wrapper">
      <!-- Logo Header -->
      <div class="reset-header-logo">
        <div class="brand-icon">
          <span class="material-icons">lock_reset</span>
        </div>
        <h1>HRMS</h1>
        <p>Human Resource Management System</p>
      </div>

      <!-- Main Card -->
      <div class="reset-card">
        <div *ngIf="!successMessage">
          <div class="card-header">
            <h2>Reset Password</h2>
            <p>Enter your new password below</p>
          </div>

          <form [formGroup]="resetForm" (ngSubmit)="onSubmit()">
            <!-- New Password -->
            <div class="form-group">
              <label>New Password</label>
              <div class="input-with-icon">
                <input [type]="showPassword ? 'text' : 'password'"
                       formControlName="newPassword"
                       placeholder="Enter your new password" />
                <button type="button" class="eye-btn" (click)="showPassword = !showPassword">
                  <span class="material-icons">{{ showPassword ? 'visibility_off' : 'visibility' }}</span>
                </button>
              </div>
              <div class="field-error" *ngIf="resetForm.get('newPassword')?.touched && resetForm.get('newPassword')?.hasError('required')">
                Password is required
              </div>
              <div class="field-error" *ngIf="resetForm.get('newPassword')?.touched && resetForm.get('newPassword')?.hasError('minlength')">
                Must be at least 8 characters
              </div>
            </div>

            <!-- Confirm Password -->
            <div class="form-group">
              <label>Confirm Password</label>
              <div class="input-with-icon">
                <input [type]="showPassword ? 'text' : 'password'"
                       formControlName="confirmPassword"
                       placeholder="Confirm your new password" />
              </div>
              <div class="field-error" *ngIf="resetForm.get('confirmPassword')?.touched && resetForm.get('confirmPassword')?.hasError('required')">
                Please confirm your password
              </div>
            </div>

            <button type="submit" class="btn-primary full-width" [disabled]="loading || resetForm.invalid">
              <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
              <span *ngIf="!loading">Reset Password</span>
            </button>

            <a class="back-link" routerLink="/login">← Back to Login</a>
          </form>

          <div class="api-error" *ngIf="errorMessage">
            <span class="material-icons" style="font-size:16px; vertical-align: middle; margin-right: 6px;">warning</span>
            {{ errorMessage }}
          </div>
        </div>

        <!-- Success State -->
        <div *ngIf="successMessage" class="success-state">
          <div class="success-icon-wrap">
            <span class="material-icons">check_circle</span>
          </div>
          <h3>Password Reset Successful</h3>
          <p class="success-text">{{ successMessage }}</p>
          <button type="button" class="btn-primary full-width" routerLink="/login">
            Go to Login
          </button>
        </div>
      </div>

      <!-- Page Footer -->
      <div class="page-footer">
        &copy; 2026 HRMS. All rights reserved.
      </div>
    </div>
  `,
  styles: [`
    .reset-wrapper {
      min-height: 100vh;
      background: #EFF6FF;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: 'Inter', sans-serif;
      position: relative;
    }

    /* Header */
    .reset-header-logo {
      text-align: center;
      margin-bottom: 30px;
      animation: slideUp 0.4s ease-out;
    }
    .brand-icon {
      width: 60px; height: 60px;
      background: #2563EB;
      border-radius: 16px;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 16px;
      box-shadow: 0 4px 14px rgba(37,99,235,0.25);
    }
    .brand-icon .material-icons {
      color: #fff; font-size: 32px;
    }
    .reset-header-logo h1 {
      font-size: 26px; font-weight: 700; color: #1A1F36; margin: 0 0 6px; letter-spacing: 0.5px;
    }
    .reset-header-logo p {
      font-size: 14px; color: #6B7280; margin: 0;
    }

    /* Main Card */
    .reset-card {
      background: #fff;
      width: 100%; max-width: 420px;
      border-radius: 16px;
      padding: 40px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.04);
      animation: slideUp 0.5s ease-out;
    }
    .card-header { margin-bottom: 28px; }
    .card-header h2 { font-size: 24px; font-weight: 700; color: #1A1F36; margin: 0 0 6px; }
    .card-header p { font-size: 14px; color: #6B7280; margin: 0; }

    /* Form */
    .form-group { margin-bottom: 20px; }
    .form-group label {
      display: block; font-size: 13px; font-weight: 600; color: #374151; margin-bottom: 8px;
    }
    .form-group input[type="password"],
    .form-group input[type="text"] {
      width: 100%; box-sizing: border-box;
      padding: 12px 14px;
      border: 1px solid #E5E7EB; border-radius: 10px;
      font-size: 14px; color: #1A1F36; font-family: inherit;
      outline: none; transition: border-color 0.2s, box-shadow 0.2s;
    }
    .form-group input::placeholder { color: #9CA3AF; }
    .form-group input:focus {
      border-color: #2563EB; box-shadow: 0 0 0 3px rgba(37,99,235,0.1);
    }
    .input-with-icon { position: relative; }
    .eye-btn {
      position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
      background: none; border: none; cursor: pointer; color: #9CA3AF;
      display: flex; align-items: center; justify-content: center; padding: 0;
    }
    .eye-btn:hover { color: #4B5563; }
    .eye-btn .material-icons { font-size: 20px; }

    /* Buttons */
    .full-width { width: 100%; }
    .btn-primary {
      background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
      color: #fff; border: none; border-radius: 10px;
      padding: 12px; font-size: 14.5px; font-weight: 600; font-family: inherit;
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      transition: opacity 0.2s, transform 0.1s;
    }
    .btn-primary:hover { opacity: 0.9; }
    .btn-primary:active { transform: scale(0.98); }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

    /* Messages */
    .field-error { font-size: 12px; color: #EF4444; margin-top: 6px; }
    .api-error {
      margin-top: 16px; padding: 12px; background: #FEF2F2;
      border: 1px solid #FECACA; border-radius: 8px; color: #EF4444;
      font-size: 13px; text-align: center;
    }
    .back-link {
      display: block; text-align: center; font-size: 13.5px; color: #6B7280;
      margin-top: 16px; cursor: pointer; font-weight: 500; text-decoration: none;
    }
    .back-link:hover { color: #2563EB; }

    /* Success State */
    .success-state { text-align: center; padding: 10px 0; }
    .success-icon-wrap {
      width: 64px; height: 64px; border-radius: 50%;
      background: #F0FDF4; display: flex; align-items: center; justify-content: center;
      margin: 0 auto 16px;
    }
    .success-icon-wrap .material-icons { font-size: 36px; color: #16A34A; }
    .success-state h3 { font-size: 20px; font-weight: 700; color: #1A1F36; margin: 0 0 8px; }
    .success-text { font-size: 14px; color: #6B7280; margin: 0 0 24px; }

    /* Page Footer */
    .page-footer {
      position: absolute; bottom: 20px; font-size: 12px; color: #9CA3AF;
    }

    /* Animations */
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class ResetPasswordComponent implements OnInit {
  resetForm: FormGroup;
  loading = false;
  showPassword = false;
  errorMessage = '';
  successMessage = '';
  
  token = '';
  email = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {
    this.resetForm = this.fb.group({
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.token = params['token'] || '';
      this.email = params['email'] || '';
      
      if (!this.token || !this.email) {
        this.errorMessage = 'Invalid password reset link. Missing token or email.';
      }
    });
  }

  passwordMatchValidator(g: FormGroup) {
    return g.get('newPassword')?.value === g.get('confirmPassword')?.value
      ? null : { mismatch: true };
  }

  onSubmit(): void {
    if (this.resetForm.invalid || !this.token || !this.email) {
      if (this.resetForm.hasError('mismatch')) {
        this.errorMessage = 'Passwords do not match.';
      }
      return;
    }
    
    this.loading = true;
    this.errorMessage = '';

    const dto = {
      email: this.email,
      token: this.token,
      newPassword: this.resetForm.value.newPassword
    };

    this.authService.resetPassword(dto).subscribe({
      next: (res: any) => {
        setTimeout(() => {
          this.loading = false;
          this.successMessage = res.message || 'Password has been reset successfully.';
          this.snackBar.open('Password reset successful!', 'Close', { duration: 3000 });
          this.cdr.detectChanges();
        });
      },
      error: (err: any) => {
        setTimeout(() => {
          this.loading = false;
          console.error('Reset error:', err);
          this.errorMessage = err.error?.message ?? 'Failed to reset password. The link may have expired.';
          this.cdr.detectChanges();
        });
      }
    });
  }
}
