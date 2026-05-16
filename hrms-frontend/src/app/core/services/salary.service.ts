import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Salary } from '../models';

@Injectable({ providedIn: 'root' })
export class SalaryService {
  private readonly apiUrl = `${environment.apiUrl}/salary`;

  constructor(private http: HttpClient) {}

  getAllActive(): Observable<Salary[]> {
    return this.http.get<Salary[]>(this.apiUrl);
  }

  getByEmployee(employeeId: number): Observable<Salary[]> {
    return this.http.get<Salary[]>(`${this.apiUrl}/employee/${employeeId}`);
  }

  getCurrentSalary(employeeId: number): Observable<Salary> {
    return this.http.get<Salary>(`${this.apiUrl}/employee/${employeeId}/current`);
  }

  setSalary(salary: Partial<Salary>): Observable<Salary> {
    return this.http.post<Salary>(this.apiUrl, salary);
  }

  updateSalary(id: number, salary: Partial<Salary>): Observable<Salary> {
    return this.http.put<Salary>(`${this.apiUrl}/${id}`, salary);
  }

  applyBonus(dto: { employeeId: number; amount: number; reason: string; month: number; year: number }): Observable<any> {
    const payrollUrl = this.apiUrl.replace('/salary', '/payroll');
    return this.http.post(`${payrollUrl}/bonus`, dto);
  }

  deactivateSalary(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}