import { Routes } from '@angular/router';
import {startRedirectGuard} from "./guards/start-redirect.guard";

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'start',
    pathMatch: 'full'
  },
  {
    path: 'start',
    canActivate: [startRedirectGuard],
    loadComponent: () => import('./pages/year/year.page').then(m => m.YearPage)
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register.page').then( m => m.RegisterPage)
  },
  {

    path: 'month',
    loadComponent: () => import('./pages/month/month.page').then( m => m.MonthPage)
  },
  {
    path: 'edit',
    loadComponent: () => import('./pages/edit/edit.page').then( m => m.EditPage)
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then( m => m.LoginPage)

  },
  {
    path: 'profile',
    loadComponent: () => import('./pages/profile/profile.page').then( m => m.ProfilePage)
  },
  {
    path: 'year',
    loadComponent: () => import('./pages/year/year.page').then( m => m.YearPage)
  },
  {
    path: 'day',
    loadComponent: () => import('./pages/day/day.page').then( m => m.DayPage)
  },
  {
    path: 'schedule',
    loadComponent: () => import('./pages/schedule/schedule.page').then( m => m.SchedulePage)
  },
  {
    path: 'week',
    loadComponent: () => import('./pages/week/week.page').then( m => m.WeekPage)
  },
  {
    path: 'monthly-detail',
    loadComponent: () => import('./pages/monthly-detail/monthly-detail.page').then( m => m.MonthlyDetailPage)
  }

];

