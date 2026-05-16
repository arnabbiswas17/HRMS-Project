import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./modules/auth/login/login.component')
        .then(m => m.LoginComponent)
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./modules/auth/reset-password/reset-password.component')
        .then(m => m.ResetPasswordComponent)
  },
  {
    path: '',
    loadComponent: () =>
      import('./shared/components/layout/layout.component')
        .then(m => m.LayoutComponent),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./modules/dashboard/dashboard.component')
            .then(m => m.DashboardComponent)
      },
      {
        path: 'employees',
        loadComponent: () =>
          import('./modules/employees/employee-list/employee-list.component')
            .then(m => m.EmployeeListComponent)
      },
      {
        path: 'employees/new',
        loadComponent: () =>
          import('./modules/employees/employee-form/employee-form.component')
            .then(m => m.EmployeeFormComponent),
        canActivate: [authGuard],
        data: { roles: ['Admin', 'HR'] }
      },
      {
        path: 'employees/:id/edit',
        loadComponent: () =>
          import('./modules/employees/employee-form/employee-form.component')
            .then(m => m.EmployeeFormComponent)
      },
      {
        path: 'employees/:id',
        loadComponent: () =>
          import('./modules/employees/employee-detail/employee-detail.component')
            .then(m => m.EmployeeDetailComponent)
      },
      {
        path: 'salary',
        loadComponent: () =>
          import('./modules/salary/salary-list/salary-list.component')
            .then(m => m.SalaryListComponent),
        canActivate: [authGuard],
        data: { roles: ['Admin', 'HR'] }
      },
      {
        path: 'payroll',
        loadComponent: () =>
          import('./modules/payroll/payroll.component')
            .then(m => m.PayrollComponent),
        canActivate: [authGuard],
        data: { roles: ['Admin', 'HR'] }
      },
      {
        path: 'leaves',
        loadComponent: () =>
          import('./modules/leaves/leave-list/leave-list.component')
            .then(m => m.LeaveListComponent)
      },
      {
        path: 'departments',
        loadComponent: () =>
          import('./modules/departments/department-list/department-list.component')
            .then(m => m.DepartmentListComponent),
        canActivate: [authGuard],
        data: { roles: ['Admin'] }
      }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];