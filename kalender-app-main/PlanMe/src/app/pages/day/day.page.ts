import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {ActionSheetController, AlertController} from '@ionic/angular';
import {
  IonContent,
  IonHeader,
  IonTitle,
  ModalController,
} from '@ionic/angular/standalone';
import { EditPage } from '../edit/edit.page';
import { ActivatedRoute } from '@angular/router';
import { addIcons } from 'ionicons';
import { chevronBackOutline, chevronForwardOutline, addOutline } from 'ionicons/icons';
import { AppointmentService } from 'src/app/services/appointment.service';
import { Appointment } from 'src/app/model/appointment.model';
import { CalendarService } from 'src/app/services/calendar.service';
import {NavBarComponent} from "../../shared/nav-bar/nav-bar.component";
import {DateNavigationComponent} from "../../shared/date-navigation/date-navigation.component";
import {AuthService} from "../../services/auth.service";
import {combineLatest} from "rxjs";
import {distinctUntilChanged} from "rxjs/operators";
import {AddButtonComponent} from "../../shared/add-button/add-button.component";
import {Calendar} from "../../model/calendar.model";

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

/**
 * Diese Page-Komponente zeigt die Tagesansicht mit allen Terminen an.
 * Sie erlaubt Navigation durch Tage, Anzeigen von Events sowie Bearbeiten über Modals.
 */
@Component({
  selector: 'app-day',
  templateUrl: './day.page.html',
  styleUrls: ['./day.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    NavBarComponent,
    DateNavigationComponent,
    AddButtonComponent,
    IonTitle
  ]
})
export class DayPage implements OnInit{

  /**
   * Das aktuell ausgewählte Datum.
   */
  selectedDate: Date = new Date();

  /**
   * Stunden des Tages (0–23) für die Anzeige.
   */
  hours: number[] = Array.from({ length: 24 }, (_, i) => i);

  /**
   * Anzeige-Text für das aktuelle Datum (z.B. Montag, 01. Juli).
   */
  dayText: string = '';

  /**
   * Text für die Schaltfläche „Termin hinzufügen“.
   */
  addEventLabel: string = '';

  /**
   * Liste aller verfügbaren Kalender.
   */
  calendars: Calendar[] = [];

  /**
   * Bezeichner für LocalStorage zur Speicherung des zuletzt betrachteten Tages.
   */
  private readonly DAY_STORAGE_KEY = 'lastViewedDate';

  /**
   * Alle geladenen Termine des Benutzers.
   */
  private allAppointments: Appointment[] = [];

  /**
   * Gefilterte Termine für den aktuell ausgewählten Tag und Kalender.
   */
  public filteredAppointments: Appointment[] = [];

  /**
   * Aktuell ausgewählter Kalender (optional über URL gesetzt).
   */
  public calendarId: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private modalCtrl: ModalController,
    private appointmentService: AppointmentService,
    private calendarService: CalendarService,
    private actionSheetCtrl: ActionSheetController,
    private alertCtrl: AlertController,
    private auth: AuthService,
  ) {
    const storedDate = localStorage.getItem(this.DAY_STORAGE_KEY);
    this.selectedDate = storedDate ? new Date(storedDate) : new Date();

    // Icons hinzufügen
    addIcons({ chevronBackOutline, chevronForwardOutline, addOutline });

    // User-Login prüfen
    this.auth.getCurrentUser().subscribe(user => {
      if (!user) {
        this.clearDayAppointments();
      }
    });
  }

  /**
   * Initialisiert die Tagesansicht und lädt Termine.
   */
  async ngOnInit() {
    await this.appointmentService.ensureDataLoaded();
    await this.calendarService.loadUserCalendars();
    this.calendarService.calendars$.subscribe(c => this.calendars = c);
    combineLatest([
      this.route.queryParams,
      this.appointmentService.appointments$
    ]).pipe(
      distinctUntilChanged(
        (prev, curr) =>
          JSON.stringify(prev[0]) === JSON.stringify(curr[0]) &&
          JSON.stringify(prev[1]) === JSON.stringify(curr[1])
      )
    ).subscribe(async ([params, _apps]) => {
      const dateParam = params['date'];
      if (dateParam) {
        this.selectedDate = new Date(dateParam);
      }
      const calendarName = params['calendar'];
      if (calendarName) {
        const sel = this.calendarService.getCalendars()
          .find(c => c.name === calendarName);
        this.calendarId = sel?.id ?? null;
      } else {
        this.calendarId = null;
      }
      await this.loadAppointments();
      this.updateDayText();

      localStorage.setItem(
        this.DAY_STORAGE_KEY,
        this.formatLocalDate(this.selectedDate)
      );
    });
  }

  /**
   * Leert alle geladenen Termine.
   */
  private clearDayAppointments() {
    this.allAppointments = [];
    this.filteredAppointments = [];
  }

  /**
   * Lädt und filtert alle Termine für den aktuell ausgewählten Tag und Kalender.
   */
  protected async loadAppointments() {
    await this.appointmentService.ensureDataLoaded();
    this.allAppointments = this.appointmentService.findAll();

    this.filteredAppointments = this.allAppointments.filter(app => {
      const date = this.formatLocalDate(new Date(app.date));
      const selected = this.formatLocalDate(this.selectedDate);
      const matchesDate = date === selected;
      const matchesCalendar = !this.calendarId || app.calendar_id === this.calendarId;
      return matchesDate && matchesCalendar;
    });
  }

  /**
   * Aktualisiert die Datumsanzeige (z.B. „Montag, 7. Juli“).
   */
  private updateDayText() {
    const day = this.selectedDate.getDate().toString().padStart(2, '0');
    const weekday = this.selectedDate.toLocaleDateString('de-DE', { weekday: 'long' });
    const month = this.selectedDate.toLocaleString('de-DE', { month: 'long' });

    const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);

    this.dayText = `${capitalizedMonth} ${day} ${capitalizedWeekday}`;
    this.addEventLabel = `Termin am ${day}. ${capitalizedMonth} hinzufügen`;
  }

  /**
   * Gibt den Monatsnamen und das Jahr als String zurück.
   */
  getMonthYear(): string {
    const month = this.selectedDate.toLocaleString('de-DE', { month: 'long' });
    const year = this.selectedDate.getFullYear();
    const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);
    return `${capitalizedMonth}`;
  }

  /**
   * Gibt den aktuellen Wochentag (z.B. „Montag“) zurück.
   */
  getWeekday(): string {
    const weekday = this.selectedDate.toLocaleDateString('de-DE', { weekday: 'long' });
    return weekday.charAt(0).toUpperCase() + weekday.slice(1);
  }

  /**
   * Prüft, ob das ausgewählte Datum dem heutigen entspricht.
   */
  isToday(): boolean {
    const today = new Date();
    return this.selectedDate.toDateString() === today.toDateString();
  }

  /**
   * Gibt eine Liste von Events für das aktuell ausgewählte Datum zurück.
   */
  getEventsForSelectedDate(): EventItem[] {
    return this.filteredAppointments.map(app => {
      const start = new Date(app.date);
      const end = new Date(app.end_date || app.date);
      return {
        title: app.title,
        location: app.location,
        startHour: start.getHours(),
        startMinute: start.getMinutes(),
        endHour: end.getHours(),
        endMinute: end.getMinutes(),
        color: app.colour ?? 'primary',
        date: this.formatLocalDate(start)
      };
    });
  }

  /**
   * Prüft, ob zwei Events zeitlich überlappen.
   * @param event1 Erstes Event
   * @param event2 Zweites Event
   */
  private eventsOverlap(event1: EventItem, event2: EventItem): boolean {
    const start1 = event1.startHour + (event1.startMinute / 60);
    const end1 = event1.endHour + (event1.endMinute / 60);
    const start2 = event2.startHour + (event2.startMinute / 60);
    const end2 = event2.endHour + (event2.endMinute / 60);

    return start1 < end2 && start2 < end1;
  }

  /**
   * Gibt Events inkl. Layout-Daten für die Darstellung von Überlappungen zurück.
   */
  getEventsWithLayout(): Array<EventItem & { layoutColumn: number; layoutWidth: number; layoutColumns: number }> {
    const events = this.getEventsForSelectedDate();

    if (events.length === 0) {
      return [];
    }

    const sortedEvents = events
      .map((event, index) => ({ event, originalIndex: index, startTime: event.startHour + (event.startMinute / 60) }))
      .sort((a, b) => a.startTime - b.startTime);

    const eventsWithLayout = events.map(event => ({
      ...event,
      layoutColumn: 0,
      layoutWidth: 1,
      layoutColumns: 1
    }));

    const overlappingGroups: number[][] = [];

    for (let i = 0; i < sortedEvents.length; i++) {
      const currentEvent = sortedEvents[i];
      let addedToGroup = false;

      for (let groupIndex = 0; groupIndex < overlappingGroups.length; groupIndex++) {
        const group = overlappingGroups[groupIndex];

        const overlapsWithAnyInGroup = group.some(eventIndex =>
          this.eventsOverlap(events[currentEvent.originalIndex], events[eventIndex])
        );

        if (overlapsWithAnyInGroup) {
          group.push(currentEvent.originalIndex);
          addedToGroup = true;
          break;
        }
      }

      if (!addedToGroup) {
        overlappingGroups.push([currentEvent.originalIndex]);
      }
    }

    overlappingGroups.forEach(group => {
      if (group.length === 1) {
        eventsWithLayout[group[0]].layoutColumn = 0;
        eventsWithLayout[group[0]].layoutWidth = 1;
        eventsWithLayout[group[0]].layoutColumns = 1;
      } else {
        const groupEvents = group.map(i => events[i]);
        const columns = this.calculateColumnsForGroup(groupEvents);

        group.forEach((eventIndex, groupItemIndex) => {
          eventsWithLayout[eventIndex].layoutColumn = columns[groupItemIndex];
          eventsWithLayout[eventIndex].layoutColumns = Math.max(...columns) + 1;
          eventsWithLayout[eventIndex].layoutWidth = 1 / eventsWithLayout[eventIndex].layoutColumns;
        });
      }
    });

    return eventsWithLayout;
  }

  /**
   * Berechnet die Spaltenbelegung für überlappende Events.
   * @param events Gruppe überlappender Events
   */
  private calculateColumnsForGroup(events: EventItem[]): number[] {
    const columns: number[] = new Array(events.length).fill(0);
    const columnEndTimes: number[] = [];

    const sortedEvents = events
      .map((event, index) => ({
        event,
        index,
        startTime: event.startHour + (event.startMinute / 60),
        endTime: event.endHour + (event.endMinute / 60)
      }))
      .sort((a, b) => a.startTime - b.startTime);

    sortedEvents.forEach(({ event, index, startTime, endTime }) => {
      let column = 0;
      while (column < columnEndTimes.length && columnEndTimes[column] > startTime) {
        column++;
      }

      if (column >= columnEndTimes.length) {
        columnEndTimes.push(endTime);
      } else {
        columnEndTimes[column] = endTime;
      }

      const originalIndex = events.findIndex(e => e === event);
      columns[originalIndex] = column;
    });

    return columns;
  }

  /**
   * Gibt Inline-CSS für das Layout eines Events zurück.
   * @param event Event mit Layoutinformationen
   */
  getEventStyles(event: EventItem & { layoutColumn: number; layoutWidth: number; layoutColumns: number }) {
    const startTime = event.startHour + (event.startMinute / 60);
    const endTime = event.endHour + (event.endMinute / 60);
    const duration = endTime - startTime;

    // Each hour is 60px tall
    const hourHeight = 60;

    const hourLineOffset = 30;
    const top = (startTime * hourHeight) + hourLineOffset;
    const height = duration * hourHeight;

    // Calculate width and left position for overlapping events
    const width = `${event.layoutWidth * 100}%`;
    const left = `${(event.layoutColumn / event.layoutColumns) * 100}%`;

    return {
      top: `${top}px`,
      height: `${height}px`,
      width: width,
      left: left,
      backgroundColor: event.color
    };
  }

  /**
   * Formatiert eine Uhrzeit im Format HH:mm.
   * @param hour Stunde
   * @param minute Minute (optional)
   */
  formatTime(hour: number, minute: number = 0): string {
    return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
  }

  /**
   * Formatiert ein Datum im Format YYYY-MM-DD.
   * @param date Das zu formatierende Datum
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
   * Öffnet das Bearbeitungsmodal für ein Event.
   * @param index Index des Events in der Liste
   */
  async onEventClick(index: number) {
    const event = this.getEventsWithLayout()[index];
    const appointment = this.filteredAppointments.find(app => {
      const date = this.formatLocalDate(new Date(app.date));
      return (
        app.title === event.title &&
        date === event.date &&
        app.location === event.location
      );
    });

    if (!appointment) return;
    const modal = await this.modalCtrl.create({
      component: EditPage,
      componentProps: { existingAppointment: appointment }
    });
    await modal.present();

    const { data, role } = await modal.onDidDismiss();
    if (role === 'confirm' && data) {
      await this.appointmentService.refresh();
      await this.loadAppointments();
    }
  }
}
