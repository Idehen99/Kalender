import {Component} from '@angular/core';
import {Router} from "@angular/router";
import {IonButton} from "@ionic/angular/standalone";

/**
 * TodayButtonComponent
 *
 * Ein Button, der beim Anklicken zur heutigen Kalenderansicht navigiert,
 * indem er den aktuellen Tag als `date` Query-Parameter in der URL setzt.
 *
 * @selector app-today-button
 */
@Component({
  selector: 'app-today-button',
  templateUrl: './today-button.component.html',
  styleUrls: ['./today-button.component.scss'],
  standalone: true,
  imports: [
    IonButton
  ]
})
export class TodayButtonComponent {
  /** Aktuelles Datum (wird beim Klick genutzt) */
  date: Date = new Date();

  constructor(private router: Router) {}

  /**
   * Navigiert zur aktuellen Tagesansicht,
   * indem das heutige Datum als `date` Query-Parameter gesetzt wird.
   */
  goToToday() {
    const formattedDate = this.date.toISOString().split('T')[0];
    this.router.navigate([], {
      queryParams: { date: formattedDate },
      queryParamsHandling: 'merge',
    });
  }
}
