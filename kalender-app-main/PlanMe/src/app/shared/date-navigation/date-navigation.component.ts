import {Component, Input, OnInit} from '@angular/core';
import {IonicModule} from "@ionic/angular";
import {ActivatedRoute, Router} from "@angular/router";

/**
 * DateNavigationComponent
 *
 * Eine Navigationsleiste zur Datumssteuerung (Tag/Woche/Monat/Jahr).
 * Ermöglicht Vor- und Zurückspringen im aktuellen Zeitintervall
 * und speichert das letzte betrachtete Datum im LocalStorage.
 *
 * Synchronisiert das Datum mit der URL (`?date=YYYY-MM-DD`).
 */
@Component({
    selector: 'app-date-navigation',
    templateUrl: './date-navigation.component.html',
    styleUrls: ['./date-navigation.component.scss'],
    imports: [
        IonicModule
    ]
})
export class DateNavigationComponent implements OnInit {

  /**
   * Zeiteinheit für die Navigation: `"day"`, `"week"`, `"month"` oder `"year"`.
   * Standard: `"day"`.
   */
  @Input() unit: 'day' | 'week' | 'month' | 'year' = 'day';

  /**
   * Das aktuell ausgewählte Datum.
   */
  date: Date = new Date();

  /**
   * Schlüssel zum Speichern und Abrufen des letzten betrachteten Datums im LocalStorage.
   */
  get storageKey(): string {
    return `lastViewedDate`;
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router
  ) {}

  /**
   * Initialisiert das aktuelle Datum aus der URL (`queryParams.date`)
   * oder aus dem LocalStorage.
   */
  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      const dateParam = params['date'];
      if (dateParam) {
        this.date = new Date(dateParam);
      } else {
        const storedDate = localStorage.getItem(this.storageKey);
        if (storedDate) {
          this.date = new Date(storedDate);
        } else {
          this.date = new Date();
        }
      }
    });
  }

  /**
   * Navigiert zur vorherigen Zeiteinheit (z.B. Vortag oder Vorwoche).
   */
  previousDate() {
    this.changeDate(-1);
  }

  /**
   * Navigiert zur nächsten Zeiteinheit (z.B. Folgetag oder Folgewoche).
   */
  nextDate() {
    this.changeDate(1);
  }

  /**
   * Verschiebt das aktuelle Datum um die gegebene Richtung
   * abhängig von der `unit`-Einstellung.
   *
   * @param direction `-1` für zurück, `1` für vorwärts
   */
  private changeDate(direction: number) {
    switch (this.unit) {
      case 'day':
        this.date.setDate(this.date.getDate() + direction);
        break;
      case 'week':
        this.date.setDate(this.date.getDate() + 7 * direction);
        break;
      case 'month':
        this.date.setMonth(this.date.getMonth() + direction);
        break;
      case 'year':
        this.date.setFullYear(this.date.getFullYear() + direction);
        break;
    }

    // Datum in ISO-Format konvertieren (YYYY-MM-DD)
    const isoDate = this.date.toISOString().split('T')[0];

    // Speichern im LocalStorage
    localStorage.setItem(this.storageKey, isoDate);

    // Aktualisierung der URL-Parameter, um das Datum zu reflektieren
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { date: isoDate },
      queryParamsHandling: 'merge'
    });
  }
}
