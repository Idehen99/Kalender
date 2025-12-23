import {Component, OnInit} from '@angular/core';
import {CommonModule, registerLocaleData} from '@angular/common';
import localeDe from '@angular/common/locales/de';
import {FormsModule} from '@angular/forms';
import {ActionSheetController, AlertController} from '@ionic/angular';
import {
  IonContent,
  IonHeader,
  ModalController,
} from '@ionic/angular/standalone';
import {EditPage} from '../edit/edit.page';
import {ActivatedRoute} from '@angular/router';
import {NavBarComponent} from "../../shared/nav-bar/nav-bar.component";
import {DateNavigationComponent} from "../../shared/date-navigation/date-navigation.component";
import {AddButtonComponent} from "../../shared/add-button/add-button.component";
import {AppointmentService} from "../../services/appointment.service";
import {CalendarService} from "../../services/calendar.service";
import {Appointment} from "../../model/appointment.model";
import {AuthService} from "../../services/auth.service";
import {combineLatest, Subscription} from "rxjs"; // Subscription hinzugefügt
import { distinctUntilChanged } from 'rxjs/operators';
import {Calendar} from "../../model/calendar.model";

/**
 * Zeigt die Wochenansicht mit stundenweiser Terminübersicht.
 * Termine werden gruppiert, angeordnet und interaktiv bearbeitet.
 */
@Component({
  selector: 'app-week',
  templateUrl: './week.page.html',
  styleUrls: ['./week.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    NavBarComponent,
    DateNavigationComponent,
    AddButtonComponent
  ]
})
export class WeekPage implements OnInit {

  /**
   * Der aktuell gewählte Tag (innerhalb der Woche).
   */
  selectedDate: Date = new Date();

  /**
   * Stundenskala von 0 bis 23 für die Tagesansicht.
   */
  hours: number[] = Array.from({ length: 24 }, (_, i) => i);

  /**
   * Beschriftung für den "Termin hinzufügen"-Button.
   */
  addEventLabel: string = '';

  /**
   * Enthält alle Event-Objekte für die aktuelle Woche.
   */
  events: EventItem[] = [];

  /**
   * Aktuell ausgewählter Kalender (falls vorhanden).
   */
  public calendarId: string | null = null;

  /**
   * Alle geladenen Kalender des Benutzers.
   */
  calendars: Calendar[] = [];

  /**
   * Der Montag der aktuellen Woche.
   */
  weekStartDate: Date;

  private readonly WEEK_STORAGE_KEY = 'lastViewedDate';

  /**
   * Subscription für Datenströme (Query-Parameter und Termine).
   */
  private dataSubscription?: Subscription; // Neu hinzugefügt

  constructor(
    private route: ActivatedRoute,
    private modalCtrl: ModalController,
    private appointmentService: AppointmentService,
    private calendarService: CalendarService,
    private actionSheetCtrl: ActionSheetController,
    private alertCtrl: AlertController,
    private auth: AuthService,
  ) {
    registerLocaleData(localeDe);

    const storedWeekStart = localStorage.getItem(this.WEEK_STORAGE_KEY);
    this.selectedDate = storedWeekStart ? new Date(storedWeekStart) : this.getStartOfWeek(new Date());
    this.weekStartDate = this.getStartOfWeek(this.selectedDate);

    this.auth.getCurrentUser().subscribe(user => {
      if (!user) {
        this.clearWeekAppointments();
      }
    });
  }

  /**
   * Lädt Termine und Kalenderdaten bei Initialisierung.
   */
  async ngOnInit() {
    await this.appointmentService.ensureDataLoaded();
    await this.calendarService.loadUserCalendars();
    this.calendarService.calendars$.subscribe(c => this.calendars = c);

    // Verwende combineLatest wie in DayPage und MonthPage
    this.dataSubscription = combineLatest([
      this.route.queryParams,
      this.appointmentService.appointments$
    ]).pipe(
      distinctUntilChanged(
        (prev, curr) =>
          JSON.stringify(prev[0]) === JSON.stringify(curr[0]) && // Query-Parameter
          JSON.stringify(prev[1]) === JSON.stringify(curr[1])    // Termine
      )
    ).subscribe(async ([params, _appointments]) => {
      // Datum aus Query-Parametern oder lokalem Speicher setzen
      const dateParam = params['date'];
      if (dateParam) {
        this.weekStartDate = new Date(dateParam);
        this.selectedDate = this.weekStartDate; // selectedDate ebenfalls auf weekStartDate setzen
      } else {
        // Sicherstellen, dass selectedDate immer auf den Wochenstart ausgerichtet ist,
        // wenn kein dateParam vorhanden ist (z.B. beim ersten Laden).
        this.selectedDate = this.getStartOfWeek(this.selectedDate);
        this.weekStartDate = this.getStartOfWeek(this.selectedDate);
      }

      // Kalender-ID aus Query-Parametern setzen (neu hinzugefügt)
      const calendarName = params['calendar'];
      if (calendarName) {
        const allCalendars = this.calendarService.getCalendars();
        const selected = allCalendars.find(cal => cal.name === calendarName);
        this.calendarId = selected?.id || null;
      } else {
        this.calendarId = null; // Wenn kein Kalenderparameter, alle Kalender anzeigen
      }

      localStorage.setItem(
        this.WEEK_STORAGE_KEY,
        this.formatLocalDate(this.weekStartDate)
      );
      this.updateAddLabel();
      await this.loadWeekAppointments(); // Termine nach der Aktualisierung laden
    });
  }

  /**
   * Bereinigt Subscriptions beim Zerstören der Komponente.
   */
  ngOnDestroy() {
    this.dataSubscription?.unsubscribe();
  }

  /**
   * Gibt ein ISO-formatiertes Datum (YYYY-MM-DD) zurück.
   */
  private formatLocalDate(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return [
      date.getFullYear(),
      pad(date.getMonth() + 1),
      pad(date.getDate())
    ].join('-');
  }

  /**
   * Leert die aktuelle Eventliste.
   */
  private clearWeekAppointments() {
    this.events = [];
  }

  /**
   * Lädt alle Termine der Woche und filtert nach Kalender.
   */
  protected async loadWeekAppointments() {
    await this.appointmentService.ensureDataLoaded();
    const allAppointments = this.appointmentService.findAll(); // Neueste Termine direkt vom Service holen

    // Filterlogik basierend auf this.calendarId
    const filteredAppointments = allAppointments.filter(app => {
      // Wenn kein calendarId gesetzt ist, zeige alle Termine.
      // Ansonsten, nur Termine, deren calendar_id mit der ausgewählten calendarId übereinstimmt.
      return !this.calendarId || app.calendar_id === this.calendarId;
    });

    const startOfWeek = this.getStartOfWeek(this.weekStartDate);
    startOfWeek.setHours(0, 0, 0, 0);
    const weekStartMs = startOfWeek.getTime();
    const weekEndMs = weekStartMs + 7 * 24 * 60 * 60 * 1000;

    this.events = filteredAppointments
      .map(app => {
        const startLocal = new Date(app.date);
        const endLocal   = app.end_date ? new Date(app.end_date) : startLocal;

        return {
          title:       app.title,
          location:    app.location,
          startHour:   startLocal.getHours(),
          startMinute: startLocal.getMinutes(),
          endHour:     endLocal.getHours(),
          endMinute:   endLocal.getMinutes(),
          color:       app.colour ?? 'primary',
          date:        this.formatLocalDate(startLocal)
        } as EventItem;
      })
      .filter(e => {
        const dayMs = new Date(e.date).getTime();
        return dayMs >= weekStartMs && dayMs < weekEndMs;
      });
  }

  /**
   * Öffnet das Edit-Modal beim Klick auf ein Event.
   */
  async onEventClick(ev: EventBlock) {
    const matching = (await this.appointmentService.findAll()).find(app =>
      app.title === ev.title &&
      app.location === ev.location &&
      this.formatLocalDate(new Date(app.date)) === ev.date
    );
    if (!matching) return;

    const modal = await this.modalCtrl.create({
      component: EditPage,
      componentProps: { existingAppointment: matching }
    });
    await modal.present();
    const { data, role } = await modal.onDidDismiss();
    if (role === 'confirm' && data) {
      await this.refreshWeek();
    }
  }

  /**
   * Aktualisiert die Anzeige der Termine in der Woche.
   */
  async refreshWeek() {
    await this.appointmentService.ensureDataLoaded();
    // Da wir jetzt combineLatest verwenden, reicht ein refresh des Services aus.
    // Der combineLatest Subscriber wird dann automatisch die Termine neu laden.
    await this.appointmentService.refresh();
  }


  /**
   * Gibt den Montag der Woche zurück, in der sich `date` befindet.
   */
  getStartOfWeek(date: Date): Date {
    const day = date.getDay();
    const diff = date.getDate() - ((day + 6) % 7); // (day + 6) % 7 macht Sonntag zu 6, Montag zu 0
    const newDate = new Date(date);
    newDate.setDate(diff);
    newDate.setHours(0, 0, 0, 0);
    return newDate;
  }

  /**
   * Gibt alle 7 Datumsobjekte (Mo–So) der aktuellen Woche zurück.
   */
  getWeekDates(): Date[] {
    // Sicherstellen, dass wir vom weekStartDate ausgehen, das der Montag der aktuellen Woche ist.
    const monday = this.getStartOfWeek(new Date(this.weekStartDate));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }

  /**
   * Aktualisiert das Label des Add-Buttons mit Kalenderwoche.
   */
  updateAddLabel() {
    this.addEventLabel = `Termin in KW ${this.getWeekNumber(this.selectedDate)} hinzufügen`;
  }

  /**
   * Gibt die Kalenderwoche für ein Datum zurück.
   */
  getWeekNumber(d: Date): number {
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    return Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }

  /**
   * Gibt den Monat und das Jahr (de-DE) für die aktuelle Woche zurück.
   */
  getMonthYear(): string {
    // Hier können wir entweder das selectedDate oder das weekStartDate verwenden.
    // selectedDate ist flexibler, da es den spezifischen Tag innerhalb der Woche repräsentieren kann.
    const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long' };
    const formattedDate = this.selectedDate.toLocaleString('de-DE', options);
    return formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);
  }

  /**
   * Prüft, ob das Datum heute ist.
   */
  isToday(date: Date): boolean {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  }

  /**
   * Prüft, ob die aktuell angezeigte Woche die Woche ist, die den heutigen Tag enthält.
   */
  isCurrentWeekDisplayed(): boolean {
    const today = new Date();
    const startOfThisWeek = this.getStartOfWeek(today);
    const startOfDisplayedWeek = this.getStartOfWeek(this.selectedDate);

    return startOfThisWeek.toDateString() === startOfDisplayedWeek.toDateString();
  }

  /**
   * Gibt alle Events eines Tages mit Layout-Informationen zurück.
   */
  getEventsWithLayoutForDate(date: Date): EventBlock[] {
    const items: EventBlock[] = this.getEventsForDate(date)
      .map(e => ({ ...e, layoutColumn:0, layoutWidth:1, layoutColumns:1 }));

    if (items.length <= 1) return items;
    const groups: number[][] = [];
    items.forEach((_, idx) => {
      let placed = false;
      for (let g of groups) {
        if (g.some(i => this.eventsOverlap(items[idx], items[i]))) {
          g.push(idx);
          placed = true;
          break;
        }
      }
      if (!placed) groups.push([idx]);
    });

    for (let g of groups) {
      if (g.length === 1) continue;
      const groupEvents = g.map(i => items[i]);
      const cols = this.calculateColumns(groupEvents);
      const totalCols = Math.max(...cols) + 1;
      g.forEach((origIdx, j) => {
        items[origIdx].layoutColumn   = cols[j];
        items[origIdx].layoutColumns  = totalCols;
        items[origIdx].layoutWidth    = 1 / totalCols;
      });
    }
    return items;
  }

  /**
   * Gibt alle Events eines bestimmten Datums zurück.
   */
  getEventsForDate(date: Date): EventItem[] {
    const key = this.formatLocalDate(date);
    return this.events.filter(e => e.date === key);
  }

  /**
   * Formatierte Zeitdarstellung z.B. „08:00“.
   */
  formatTime(hour: number): string {
    return `${hour.toString().padStart(2, '0')}:00`;
  }

  /**
   * Gibt einen kurzen Wochentagsnamen auf Deutsch zurück.
   */
  getShortWeekdayName(date: Date): string {
    const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
    const day = date.getDay(); // 0 = Sonntag, 1 = Montag...
    return days[(day + 6) % 7]; // Macht Montag zu 0, Sonntag zu 6
  }

  /**
   * Prüft, ob sich zwei Events zeitlich überschneiden.
   */
  private eventsOverlap(a: EventBlock, b: EventBlock): boolean {
    const startA = a.startHour + a.startMinute/60;
    const endA   = a.endHour   + a.endMinute/60;
    const startB = b.startHour + b.startMinute/60;
    const endB   = b.endHour   + b.endMinute/60;
    return startA < endB && startB < endA;
  }

  /**
   * Berechnet Spalten-Layout für sich überschneidende Events.
   */
  private calculateColumns(events: EventBlock[]): number[] {
    const cols: number[] = Array(events.length).fill(0);
    const endTimes: number[] = [];

    const sorted = events
      .map((e, i) => ({e, i, s: e.startHour + e.startMinute/60, e_: e.endHour + e.endMinute/60}))
      .sort((x, y) => x.s - y.s);

    for (let {e, i, s, e_:end} of sorted) {
      let col = 0;
      while (col < endTimes.length && endTimes[col] > s) col++;
      if (col >= endTimes.length) endTimes.push(end);
      else endTimes[col] = end;
      cols[i] = col;
    }
    return cols;
  }
}

/**
 * Repräsentiert ein Event in der Wochenansicht mit Layoutinformationen.
 */
interface EventBlock extends EventItem {
  layoutColumn: number;
  layoutWidth: number;
  layoutColumns: number;
}

/**
 * Repräsentiert einen Termin/Block auf der Woche.
 */
type EventItem = {
  title: string;
  location: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  color: string;
  date: string;
};
