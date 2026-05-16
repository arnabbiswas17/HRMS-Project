import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule,
    MatButtonModule, MatProgressSpinnerModule, MatSnackBarModule, MatIconModule
  ],
  template: `
    <div class="login-wrapper">
      <!-- Logo Header -->
      <div class="login-header-logo">
        <div class="brand-icon">
          <span class="material-icons">people_alt</span>
        </div>
        <h1>HRMS</h1>
        <p>Human Resource Management System</p>
      </div>

      <!-- Main Card -->
      <div class="login-card">
        <div *ngIf="!isForgotPasswordMode">
          <div class="card-header">
            <h2>Welcome Back</h2>
            <p>Sign in to your HRMS account</p>
          </div>

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
            <!-- Email Field -->
            <div class="form-group">
              <label>Email Address</label>
              <input type="email" formControlName="email" placeholder="Enter your email" />
              <div class="error-msg" *ngIf="loginForm.get('email')?.touched && loginForm.get('email')?.hasError('required')">
                Email is required
              </div>
              <div class="error-msg" *ngIf="loginForm.get('email')?.touched && loginForm.get('email')?.hasError('email')">
                Enter a valid email
              </div>
            </div>

            <!-- Password Field -->
            <div class="form-group">
              <label>Password</label>
              <div class="input-with-icon">
                <input [type]="showPassword ? 'text' : 'password'" formControlName="password" placeholder="Enter your password" />
                <button type="button" class="eye-btn" (click)="showPassword = !showPassword">
                  <span class="material-icons">{{ showPassword ? 'visibility_off' : 'visibility' }}</span>
                </button>
              </div>
              <div class="error-msg" *ngIf="loginForm.get('password')?.touched && loginForm.get('password')?.hasError('required')">
                Password is required
              </div>
            </div>

            <!-- Form Actions (Remember Me / Forgot Password) -->
            <div class="form-actions">
              <label class="remember-me">
                <input type="checkbox" formControlName="rememberMe" />
                <span>Remember me</span>
              </label>
              <a class="forgot-link" (click)="toggleMode()">Forgot Password?</a>
            </div>

            <button type="submit" class="btn-primary full-width" [disabled]="loading">
              <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
              <span *ngIf="!loading">Sign In</span>
            </button>
            
            <div class="api-error" *ngIf="errorMessage">⚠️ {{ errorMessage }}</div>
          </form>

          <!-- Footer Link inside card -->
          <div class="card-footer">
            Don't have an account? <a href="#" (click)="$event.preventDefault()">Contact HR</a>
          </div>
          
          <div class="demo-credentials">
            <p>Demo Credentials:</p>
            <span (click)="fillAdmin()" class="cred-chip">Admin</span>
            <span (click)="fillHR()" class="cred-chip">HR</span>
          </div>
        </div>

        <!-- Forgot Password Mode -->
        <div *ngIf="isForgotPasswordMode">
          <div class="card-header">
            <h2>Reset Password</h2>
            <p>Enter your email to receive a reset link</p>
          </div>
          
          <form [formGroup]="forgotPasswordForm" (ngSubmit)="onForgotPasswordSubmit()">
            <div class="form-group">
              <label>Email Address</label>
              <input type="email" formControlName="email" placeholder="Enter your email" />
              <div class="error-msg" *ngIf="forgotPasswordForm.get('email')?.touched && forgotPasswordForm.get('email')?.hasError('required')">Email is required</div>
              <div class="error-msg" *ngIf="forgotPasswordForm.get('email')?.touched && forgotPasswordForm.get('email')?.hasError('email')">Enter a valid email</div>
            </div>

            <button type="submit" class="btn-primary full-width" [disabled]="loading">
              <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
              <span *ngIf="!loading">Send Reset Link</span>
            </button>

            <a class="back-link" (click)="toggleMode()">← Back to Login</a>
            
            <div class="api-error" *ngIf="errorMessage">⚠️ {{ errorMessage }}</div>
            <div class="api-success" *ngIf="successMessage">✅ {{ successMessage }}</div>
          </form>
        </div>
      </div>

      <!-- Page Footer -->
      <div class="page-footer">
        &copy; 2026 HRMS. All rights reserved.
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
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
    .login-header-logo {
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
    .login-header-logo h1 {
      font-size: 26px; font-weight: 700; color: #1A1F36; margin: 0 0 6px; letter-spacing: 0.5px;
    }
    .login-header-logo p {
      font-size: 14px; color: #6B7280; margin: 0;
    }

    /* Main Card */
    .login-card {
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
    .form-group input[type="email"],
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

    /* Form Actions */
    .form-actions {
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;
    }
    .remember-me {
      display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13px; color: #4B5563; margin: 0;
    }
    .remember-me input {
      width: 16px; height: 16px; cursor: pointer;
      accent-color: #2563EB; margin: 0;
    }
    .forgot-link {
      font-size: 13px; color: #2563EB; font-weight: 500; cursor: pointer; text-decoration: none;
    }
    .forgot-link:hover { text-decoration: underline; }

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

    /* Footer in Card */
    .card-footer {
      text-align: center; font-size: 13px; color: #6B7280; margin-top: 24px;
      padding-top: 24px; border-top: 1px solid #F3F4F6;
    }
    .card-footer a { color: #2563EB; font-weight: 600; text-decoration: none; cursor: pointer; }
    .card-footer a:hover { text-decoration: underline; }

    /* Messages & Back Link */
    .error-msg { font-size: 12px; color: #EF4444; margin-top: 6px; }
    .api-error { margin-top: 16px; padding: 12px; background: #FEF2F2; border: 1px solid #FECACA; border-radius: 8px; color: #EF4444; font-size: 13px; text-align: center; }
    .api-success { margin-top: 16px; padding: 12px; background: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 8px; color: #16A34A; font-size: 13px; text-align: center; }
    .back-link { display: block; text-align: center; font-size: 13.5px; color: #6B7280; margin-top: 16px; cursor: pointer; font-weight: 500; }
    .back-link:hover { color: #2563EB; }

    /* Demo Chips */
    .demo-credentials { text-align: center; margin-top: 15px; font-size: 12px; }
    .demo-credentials p { margin: 0 0 5px; color: #6B7280; }
    .cred-chip {
      display: inline-block; font-size: 11px; padding: 4px 10px; margin: 0 4px;
      background: #F3F4F6; color: #4B5563; border-radius: 20px; cursor: pointer; transition: all 0.2s;
    }
    .cred-chip:hover { background: #E5E7EB; color: #1A1F36; }

    /* Page Footer */
    .page-footer {
      position: absolute; bottom: 20px; font-size: 12px; color: #9CA3AF;
    }

    /* Animations */
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class LoginComponent {
  loginForm: FormGroup;
  forgotPasswordForm: FormGroup;
  loading = false;
  showPassword = false;
  errorMessage = '';
  successMessage = '';
  isForgotPasswordMode = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
      rememberMe: [false]
    });

    this.forgotPasswordForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  fillAdmin(): void {
    this.loginForm.patchValue({ email: 'admin@hrms.com', password: 'Admin@123' });
  }

  fillHR(): void {
    this.loginForm.patchValue({ email: 'hr@hrms.com', password: 'Hr@123456' });
  }

  toggleMode(): void {
    this.isForgotPasswordMode = !this.isForgotPasswordMode;
    this.errorMessage = '';
    this.successMessage = '';
  }

  onForgotPasswordSubmit(): void {
    if (this.forgotPasswordForm.invalid) {
      this.forgotPasswordForm.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const email = this.forgotPasswordForm.value.email;
    this.authService.forgotPassword(email).subscribe({
      next: (res) => {
        this.loading = false;
        this.successMessage = res.message || 'If an account with that email exists, a password reset link has been sent.';
        this.forgotPasswordForm.reset();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message ?? 'Failed to process request. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.errorMessage = '';

    this.authService.login(this.loginForm.value).subscribe({
      next: () => {
        console.log('Login successful, routing to dashboard...');
        this.snackBar.open('Login successful!', 'Close', { duration: 3000 });
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading = false;
        console.error('Login error:', err);
        this.errorMessage = err.error?.message ?? 'Login failed. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }
}