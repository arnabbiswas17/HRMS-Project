import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { NavbarComponent } from '../navbar/navbar.component';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, NavbarComponent, CommonModule],
  template: `
    <div class="app-container">
      <app-sidebar />
      <div class="main-content">
        <app-navbar />
        <div class="page-content">
          <router-outlet />
        </div>
      </div>
    </div>
  `,
  styles: [`
    .app-container {
      display: flex;
      height: 100vh;
      overflow: hidden;
      background: #F5F7FA;
    }
    .main-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      margin-left: 240px;
      overflow-y: auto;
      min-height: 100vh;
    }
    .page-content {
      padding: 24px;
      flex: 1;
    }
  `]
})
export class LayoutComponent {}