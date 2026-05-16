import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Payroll, PayrollSummary } from '../models';

@Injectable({ providedIn: 'root' })
export class PayrollService {
  private readonly apiUrl = `${environment.apiUrl}/payroll`;

  constructor(private http: HttpClient) {}

  generate(dto: { month: number; year: number; employeeIds?: number[] }): Observable<Payroll[]> {
    return this.http.post<Payroll[]>(`${this.apiUrl}/generate`, dto);
  }

  getByMonth(year: number, month: number): Observable<Payroll[]> {
    return this.http.get<Payroll[]>(`${this.apiUrl}/${year}/${month}`);
  }

  getSummary(year: number, month: number): Observable<PayrollSummary> {
    return this.http.get<PayrollSummary>(`${this.apiUrl}/${year}/${month}/summary`);
  }

  approve(payrollIds: number[]): Observable<any> {
    return this.http.put(`${this.apiUrl}/approve`, payrollIds);
  }

  markPaid(payrollIds: number[]): Observable<any> {
    return this.http.put(`${this.apiUrl}/mark-paid`, payrollIds);
  }

  getHistory(months = 6): Observable<PayrollSummary[]> {
    return this.http.get<PayrollSummary[]>(`${this.apiUrl}/history?months=${months}`);
  }

  getEmployeeHistory(employeeId: number): Observable<Payroll[]> {
    return this.http.get<Payroll[]>(`${this.apiUrl}/employee/${employeeId}`);
  }

  deletePayrolls(ids: number[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/delete-multiple`, ids);
  }

  getEmployeePayroll(employeeId: number, year: number, month: number): Observable<Payroll> {
    return this.http.get<Payroll>(`${this.apiUrl}/employee/${employeeId}/${year}/${month}`);
  }
}