import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonButton,
  ModalController,
  MenuController,
  IonText,
  IonItem,
  IonList,
  IonLabel,
  IonMenu,
} from '@ionic/angular/standalone';

import { ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { addIcons } from 'ionicons';
import { chevronBackOutline, chevronForwardOutline, arrowBackOutline, addOutline } from 'ionicons/icons';

import { Appointment } from '../../model/appointment.model';
import { AppointmentService } from 'src/app/services/appointment.service';
import { CalendarService } from 'src/app/services/calendar.service';
import { AuthService } from '../../services/auth.service';

import { MonthlyDetailPage } from '../monthly-detail/monthly-detail.page';
import { DateNavigationComponent } from "../../shared/date-navigation/date-navigation.component";
import { NavBarComponent } from "../../shared/nav-bar/nav-bar.component";

import { Subscription } from 'rxjs';
import {AddButtonComponent} from "../../shared/add-button/add-button.component";

/**
 * Monatsübersichtskomponente.
 *
 * Zeigt eine Kalenderansicht für einen Monat mit allen Terminen an.
 * Termine werden live aus dem AppointmentService bezogen.
 * Enthält ein Bottom Sheet zur Detailansicht.
 *
 * Unterstützt Filterung nach Kalender-ID und Navigation per URL-Parameter.
 */
@Component({
  selector: 'app-month',
  templateUrl: './month.page.html',
  styleUrls: ['./month.page.scss'],
  standalone: true,
  imports: [
    IonLabel, IonList, IonItem, IonText,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    CommonModule,
    FormsModule,
    IonButtons,
    IonButton,
    IonMenu,
    DateNavigationComponent,
    NavBarComponent,
    AddButtonComponent
  ]
})
export class MonthPage implements OnInit, OnDestroy {
  /**
   * Alle Termine, die aktuell für die Anzeige verarbeitet werden.
   */
  monthlyAppointments: Appointment[] = [];

  /**
   * Das aktuell angezeigte Datum (Monat/Jahr).
   */
  currentDate: Date = new Date();

  /**
   * Liste aller Tage des aktuellen Monats als Date-Objekte.
   */
  monthDays: Date[] = [];

  /**
   * Name des aktuellen Monats, z.B. "Januar".
   */
  monthName: string = '';

  /**
   * Index des Monats (0 = Januar).
   */
  monthIndex: number = 0;

  /**
   * Anzahl der leeren Zellen am Anfang des Monats (für Kalender-Grid).
   */
  paddingStart: number[] = [];

  /**
   * Anzahl der leeren Zellen am Ende des Monats (für Kalender-Grid).
   */
  paddingEnd: number[] = [];

  /**
   * Anzahl der Zeilen, die im Monatskalender angezeigt werden.
   */
  rowsInMonth: number = 6;

  /**
   * Gefilterte Kalender-ID, nach der Termine gefiltert werden.
   */
  public calendarId: string | null = null;

  /**
   * Beschriftung für den "Termin hinzufügen" Button, dynamisch mit Monat/Jahr.
   */
  addEventLabel: string = '';

  /**
   * Aktuelles Jahr.
   */
  year: number = 0;

  /**
   * Status des Bottom Sheets (offen/geschlossen).
   */
  isBottomSheetOpen = false;

  /**
   * Key für localStorage, um das zuletzt angezeigte Datum zu speichern.
   */
  private readonly DAY_STORAGE_KEY = 'lastViewedDate';

  /**
   * Alle Termine vom Service (unbearbeitet).
   */
  private allAppointments: Appointment[] = [];

  /**
   * Map mit Terminen, gruppiert nach Datum (YYYY-MM-DD).
   */
  public eventsByDate = new Map<string, Appointment[]>();

  /**
   * Subscription für Termine, wird beim Aufräumen gekündigt.
   */
  private appointmentsSub?: Subscription;

  constructor(
    private modalCtrl: ModalController,
    public menuCtrl: MenuController,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private appointmentService: AppointmentService,
    private calendarService: CalendarService,
    private auth: AuthService,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({ chevronBackOutline, chevronForwardOutline, arrowBackOutline, addOutline });

    const storedMonth = localStorage.getItem(this.DAY_STORAGE_KEY);
    this.currentDate = storedMonth ? new Date(storedMonth) : new Date();

    this.auth.getCurrentUser().subscribe(user => {
      if (!user) this.clearAppointments();
    });
  }

  /**
   * Initialisierung der Komponente:
   * - Lädt Termine aus Service (Live-Daten)
   * - Verarbeitet URL-Parameter (Datum, Kalenderfilter)
   * - Erzeugt Monatsübersicht
   */
  ngOnInit() {
    this.appointmentService.ensureDataLoaded();

    this.appointmentsSub = this.appointmentService.appointments$.subscribe(list => {
      this.allAppointments = [...list];
      this.processAppointments();
      this.monthlyAppointments = this.getMonthlyAppointments();
      this.cdr.detectChanges();
    });

    this.activatedRoute.queryParams.subscribe(params => {
      const dateParam = params['date'];
      if (dateParam) this.currentDate = new Date(dateParam);

      const calendarName = params['calendar'];
      if (calendarName) {
        const allCalendars = this.calendarService.getCalendars();
        const selected = allCalendars.find(cal => cal.name === calendarName);
        this.calendarId = selected?.id || null;
      } else {
        this.calendarId = null;
      }

      this.year = this.currentDate.getFullYear();
      this.monthIndex = this.currentDate.getMonth();
      localStorage.setItem(this.DAY_STORAGE_KEY, this.currentDate.toISOString().split('T')[0]);
      this.generateMonthDays();
      this.processAppointments();
      this.updateAddEventLabel();
    });
  }

  /**
   * Kündigt Subscriptions beim Verlassen der Komponente.
   */
  ngOnDestroy() {
    this.appointmentsSub?.unsubscribe();
  }

  /**
   * Löscht alle geladenen Termine und Map.
   */
  private clearAppointments() {
    this.allAppointments = [];
    this.eventsByDate.clear();
    this.monthlyAppointments = [];
  }

  /**
   * Verarbeitet alle geladenen Termine:
   * - Filtert nach KalenderId, falls gesetzt
   * - Gruppiert Termine nach Datum (YYYY-MM-DD) für einfache Suche
   */
  protected processAppointments() {
    this.eventsByDate.clear();

    let filtered = this.allAppointments;
    if (this.calendarId) {
      filtered = filtered.filter(app => app.calendar_id === this.calendarId || app.calendar_id === null);
    }

    for (const event of filtered) {
      const start = new Date(event.date);
      const end = event.end_date ? new Date(event.end_date) : start;

      for (
        let d = new Date(start);
        d.setHours(0, 0, 0, 0) <= end.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() + 1)
      ) {
        const dateKey = this.getDateKey(new Date(d));
        if (!this.eventsByDate.has(dateKey)) {
          this.eventsByDate.set(dateKey, []);
        }
        this.eventsByDate.get(dateKey)!.push(event);
      }
    }

    this.monthlyAppointments = this.getMonthlyAppointments();
  }

  /**
   * Generiert einen eindeutigen String für ein Datum im Format YYYY-MM-DD.
   * Berücksichtigt lokale Zeitzone.
   * @param date Datum als Date-Objekt
   * @returns Datumsschlüssel als String
   */
  private getDateKey(date: Date): string {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    const year = local.getFullYear();
    const month = (local.getMonth() + 1).toString().padStart(2, '0');
    const day = local.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Liefert alle Termine für einen bestimmten Tag.
   * Doppelte Termine werden anhand der ID gefiltert.
   * @param day Datum
   * @returns Array mit Terminen
   */
  public getEventsForDay(day: Date): Appointment[] {
    const key = this.getDateKey(day);
    const events = this.eventsByDate.get(key) || [];

    return events.filter(
      (event, index, self) =>
        self.findIndex(e => e.id === event.id) === index
    );
  }

  /**
   * Generiert die Tage des aktuellen Monats und Paddings für Kalender-Layout.
   */
  generateMonthDays() {
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    this.monthName = this.currentDate.toLocaleString('de-DE', { month: 'long' });
    this.year = year;
    this.monthDays = [];
    this.paddingStart = [];
    this.paddingEnd = [];
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const startDayOfWeek = firstDayOfMonth.getDay();
    const adjustedStartDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

    for (let i = 0; i < adjustedStartDayOfWeek; i++) {
      this.paddingStart.push(i);
    }
    for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
      this.monthDays.push(new Date(year, month, i));
    }
    const totalDisplayedDays = this.paddingStart.length + this.monthDays.length;
    const remainingCells = (7 - (totalDisplayedDays % 7)) % 7;
    this.rowsInMonth = Math.ceil((this.paddingStart.length + this.monthDays.length) / 7);
    for (let i = 0; i < remainingCells; i++) {
      this.paddingEnd.push(i);
    }
  }

  /**
   * Prüft, ob ein Tag dem heutigen Datum entspricht.
   * @param day Tag
   * @returns true, wenn Tag heute ist
   */
  isToday(day: Date): boolean {
    const today = new Date();
    return day.getDate() === today.getDate() &&
      day.getMonth() === today.getMonth() &&
      day.getFullYear() === today.getFullYear();
  }

  /**
   * Navigiert zur Tagesansicht für einen bestimmten Tag.
   * @param day Tag als Date
   */
  goToDayView(day: Date) {
    const isoDate = `${day.getFullYear()}-${(day.getMonth() + 1).toString().padStart(2, '0')}-${day.getDate().toString().padStart(2, '0')}`;
    const queryParams: any = { date: isoDate };
    if (this.calendarId) queryParams.calendar = this.calendarId;
    this.router.navigate(['/day'], { queryParams });
  }

  /**
   * Lädt frische Daten aus dem AppointmentService.
   */
  protected async refreshData() {
    await this.appointmentService.refresh();
  }

  /**
   * Filtert und sortiert alle Termine, die in den aktuellen Monat fallen.
   * @returns Gefilterte und sortierte Termine für den Monat
   */
  getMonthlyAppointments(): Appointment[] {
    const startOfMonth = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);
    const endOfMonth = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 0, 23, 59, 59);

    return this.allAppointments
      .filter(appt => {
        const apptStart = new Date(appt.date);
        const apptEnd = appt.end_date ? new Date(appt.end_date) : apptStart;
        return (apptStart <= endOfMonth && apptEnd >= startOfMonth);
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

  /**
   * Gibt die Indizes der sichtbaren Gitterlinien im Monatskalender zurück.
   * @returns Array mit Zeilenindizes
   */
  getVisibleGridLines(): number[] {
    return Array.from({ length: this.rowsInMonth - 1 }, (_, i) => i + 1);
  }

  /**
   * Formatiert ein Datum als deutschsprachigen String mit Datum und Uhrzeit.
   * @param dateStr Datum als String oder Date
   * @returns Formatierter Datum-String
   */
  formatDate(dateStr: string | Date): string {
    const date = new Date(dateStr);
    return date.toLocaleString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * Aktualisiert die Beschriftung des "Termin hinzufügen" Buttons dynamisch.
   */
  private updateAddEventLabel() {
    const monthNameCapitalized = this.monthName.charAt(0).toUpperCase() + this.monthName.slice(1);
    this.addEventLabel = `Termin im ${monthNameCapitalized} hinzufügen`;
  }

  /**
   * Schließt das Seitenmenü.
   */
  closeMenu() {
    this.menuCtrl.close('monthly-overview-menu');
  }

  /**
   * Öffnet das Bottom Sheet (Modal) für Detailansicht des Monats.
   */
  async openBottomSheet() {
    this.isBottomSheetOpen = true;

    const modal = await this.modalCtrl.create({
      component: MonthlyDetailPage,
      componentProps: {
        monthName: this.monthName,
        year: this.year
      },
      breakpoints: [0, 0.25, 0.5, 0.75, 1],
      initialBreakpoint: 0.5,
      handle: true,
      cssClass: 'bottom-sheet-modal'
    });

    modal.onDidDismiss().then(() => {
      this.isBottomSheetOpen = false;
    });

    await modal.present();
  }

  /**
   * Prüft, ob aktuelles Datum gleich dem aktuellen Monat ist
   */
  isCurrentMonth(): boolean {
    const today = new Date();
    return (
      this.currentDate.getMonth() === today.getMonth() &&
      this.currentDate.getFullYear() === today.getFullYear()
    );
  }

}

