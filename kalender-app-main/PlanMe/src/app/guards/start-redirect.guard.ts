import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map, take } from 'rxjs/operators';
import {filter} from "rxjs";

/**
 * Guard, der beim Start prüft, ob der Benutzer eingeloggt ist
 * und entsprechend zur richtigen Seite weiterleitet.
 *
 * - Wenn ein Benutzer vorhanden ist (und eine `id` besitzt), wird zur `/year`-Seite navigiert.
 * - Andernfalls wird zur `/login`-Seite weitergeleitet.
 *
 * Diese Funktion blockiert immer die aktuelle Route (gibt `false` zurück),
 * und leitet stattdessen weiter.
 *
 * @returns Observable<boolean> – Gibt immer `false` zurück, da direkt weitergeleitet wird.
 *
 * @see AuthService#getCurrentUser
 */
export const startRedirectGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.getCurrentUser().pipe(
    filter(value => value !== null),
    take(1),
    map(user => {
      if (user && (user as any).id) {
        router.navigate(['/year']);
      } else {
        router.navigate(['/login']);
      }
      return false;
    })
  );
};
