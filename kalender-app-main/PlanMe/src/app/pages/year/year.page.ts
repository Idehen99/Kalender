import { Component, OnInit } from '@angular/core';
import { CommonModule } from "@angular/common";
import { IonicModule } from "@ionic/angular";
import { Router, ActivatedRoute } from '@angular/router';
import {NavBarComponent} from "../../shared/nav-bar/nav-bar.component";
import {DateNavigationComponent} from "../../shared/date-navigation/date-navigation.component";

/**
 * Die `YearPage` zeigt eine Jahresübersicht mit allen 12 Monaten.
 *
 * Sie speichert das zuletzt angezeigte Jahr im lokalen Speicher
 * und bietet Navigation zur Monatsansicht an.
 */
@Component({
  selector: 'app-year',
  templateUrl: './year.page.html',
  styleUrls: ['./year.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonicModule,
    NavBarComponent,
    DateNavigationComponent
  ]
})
export class YearPage implements OnInit {

  /**
   * Key für localStorage, um das zuletzt angezeigte Jahr zu speichern.
   */
  private readonly YEAR_STORAGE_KEY = 'lastViewedDate';

  /**
   * Das aktuell angezeigte Jahr.
   */
  year: number;

  /**
   * Aktuelles Datum (für Vergleich, z.B. Highlight heute).
   */
  today = new Date();

  /**
   * Das Datum, das gerade als Referenz in der Komponente verwendet wird.
   */
  actualDate = new Date();

  /**
   * Kurze Wochentagsbezeichnungen (Montag bis Sonntag).
   */
  weekDayShort = ['M', 'D', 'M', 'D', 'F', 'S', 'S'];

  /**
   * Alle Monate des Jahres mit Namen, Tagen und Index.
   */
  allMonths: { name: string; days: (number | null)[]; monthIndex: number }[] = [];

  /**
   * Monatliche Daten in 4 Reihen mit je 3 Monaten (für Layout).
   */
  monthRows: { name: string; days: (number | null)[]; monthIndex: number }[][] = [];

  /**
   * Monatsnamen, deutsch-kurz.
   */
  monthNames = [
    'Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun',
    'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'
  ];

  /**
   * Konstruktor lädt letztes Jahr aus localStorage.
   */
  constructor(private router: Router, private route: ActivatedRoute) {
    const storedYear = localStorage.getItem(this.YEAR_STORAGE_KEY);
    this.actualDate = storedYear ? new Date(storedYear) : new Date();
    this.year = storedYear ? parseInt(storedYear, 10) : new Date().getFullYear();
    if (isNaN(this.year)) {
      this.year = new Date().getFullYear();
    }
  }

  /**
   * Initialisiert die Seite, lädt Jahr aus URL oder localStorage und generiert Monate.
   */
  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      const dateParam = params['date'];
      if (dateParam) {
        this.actualDate = new Date(dateParam);
        const yearFromDate = new Date(dateParam).getFullYear();
        if (!isNaN(yearFromDate)) {
          this.year = yearFromDate;
        }
      }

      localStorage.setItem(this.YEAR_STORAGE_KEY, this.actualDate.toISOString().split('T')[0]);
      this.generateYear(this.year);
    });
  }

  /**
   * Prüft, ob das aktuell angezeigte Jahr das aktuelle Jahr ist.
   * @returns true, wenn aktuelles Jahr
   */
  isToday(): boolean {
    const today = new Date();
    return this.year.toString() === today.getFullYear().toString();
  }

  /**
   * Generiert alle 12 Monate mit ihren Tagen für das angegebene Jahr.
   * Organisiert die Monate in 4 Reihen mit je 3 Monaten.
   * @param year Das Jahr, für das die Monate generiert werden sollen.
   */
  generateYear(year: number) {
    this.allMonths = this.monthNames.map((name, index) => {
      const daysInMonth = new Date(year, index + 1, 0).getDate();
      return this.generateMonth(name, year, index, daysInMonth);
    });
    this.monthRows = [];
    for (let i = 0; i < this.allMonths.length; i += 3) {
      this.monthRows.push(this.allMonths.slice(i, i + 3));
    }
  }

  /**
   * Generiert die Tage für einen einzelnen Monat mit passenden Offset für Wochenanfang.
   * @param name Monatsname
   * @param year Jahr
   * @param monthIndex Index des Monats (0-11)
   * @param dayCount Anzahl der Tage im Monat
   * @returns Ein Objekt mit Name, Tagen (Array mit Zahlen oder null für Leerfelder) und Monatindex.
   */
  generateMonth(name: string, year: number, monthIndex: number, dayCount: number) {
    const days: (number | null)[] = [];
    const firstDay = new Date(year, monthIndex, 1).getDay(); // 0 = Sonntag
    const offset = firstDay === 0 ? 6 : firstDay - 1; // Montag als Wochenanfang
    for (let i = 0; i < offset; i++) {
      days.push(null);
    }
    for (let i = 1; i <= dayCount; i++) {
      days.push(i);
    }
    return { name, days, monthIndex };
  }

  /**
   * Navigiert zur Monatsansicht mit ausgewähltem Monat und Jahr.
   * Speichert das aktuelle Jahr im localStorage.
   * @param monthIndex Index des Monats (0-11)
   */
  openMonthView(monthIndex: number) {
    const clickedDate = new Date(this.year, monthIndex+1, 1);
    localStorage.setItem('lastViewedDate', clickedDate.toISOString().split('T')[0]);

    this.router.navigate(['/month'], {
      queryParams: {
        month: monthIndex,
        year: this.year
      }
    });
  }
}

