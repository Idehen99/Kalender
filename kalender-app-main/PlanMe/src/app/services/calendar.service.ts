import { Injectable } from '@angular/core';
import { Calendar } from '../model/calendar.model';
import { AuthService } from './auth.service';
import { BehaviorSubject } from 'rxjs';
import { AppointmentService } from './appointment.service';

/**
 * Service zur Verwaltung von Kalendern inklusive Laden, Erstellen, Aktualisieren und Löschen.
 */
@Injectable({
  providedIn: 'root'
})
export class CalendarService {
  /**
   * Lokale Zwischenspeicherung der Kalender.
   */
  private calendars: Calendar[] = [];

  /**
   * Observable-Subject für die Kalenderliste.
   */
  private calendarsSubject = new BehaviorSubject<Calendar[]>([]);

  /**
   * Öffentliches Observable für die Kalenderliste.
   */
  public calendars$ = this.calendarsSubject.asObservable();

  /**
   * Konstruktor mit Injektion von AuthService und AppointmentService.
   * @param authService - Authentifizierungs-Service für API-Zugriffe
   * @param appointmentService - Service für Terminverwaltung
   */
  constructor(
    private authService: AuthService,
    private appointmentService: AppointmentService
  ) {}

  /**
   * Lädt alle Kalender des aktuellen Benutzers aus Supabase.
   * Bei Fehlern wird ein leeres Array zurückgegeben.
   * @returns Promise mit der Liste der Kalender
   */
  async loadUserCalendars(): Promise<Calendar[]> {
    try {
      const data = await this.authService.getCalendars();
      this.calendars = data || [];
      this.calendarsSubject.next(this.calendars);
      return this.calendars;
    } catch (error) {
      console.error('Fehler beim Laden der Kalender:', error);
      this.calendars = [];
      this.calendarsSubject.next([]);
      return [];
    }
  }

  /**
   * Gibt die aktuell im Service gespeicherten Kalender zurück.
   * @returns Array von Calendar-Objekten
   */
  getCalendars(): Calendar[] {
    return this.calendars;
  }

  /**
   * Erstellt einen neuen Kalender mit dem angegebenen Namen und der Farbe.
   * @param name - Name des neuen Kalenders
   * @param color - Farbe des Kalenders (z.B. Hex-Code)
   * @returns Promise mit der ID des neuen Kalenders oder null bei Fehler
   */
  async createCalendar(name: string, color: string): Promise<string | null> {
    try {
      const id = await this.authService.addCalendar(name, color);
      return id ?? null;
    } catch (error) {
      console.error('Fehler beim Erstellen des Kalenders:', error);
      return null;
    }
  }

  /**
   * Aktualisiert den Kalender mit der angegebenen ID, inklusive Name und Farbe.
   * Aktualisiert auch die Farbe aller zugehörigen Termine.
   * @param id - ID des zu aktualisierenden Kalenders
   * @param name - Neuer Name des Kalenders
   * @param color - Neue Farbe des Kalenders
   */
  async updateCalendar(id: string, name: string, color: string): Promise<void> {
    const { error: errCal } = await this.authService.client
      .from('calendar')
      .update({ name, color })
      .eq('id', id);
    if (errCal) throw errCal;

    const { error: errAppt } = await this.authService.client
      .from('Terminplan')
      .update({ colour: color })
      .eq('calendar_id', id);
    if (errAppt) throw errAppt;

    await this.loadUserCalendars();
    await this.appointmentService.refresh();
  }

  /**
   * Löscht den Kalender mit der angegebenen ID und alle zugehörigen Termine.
   * Aktualisiert danach den lokalen Kalender-Cache und lädt Termine neu.
   * @param id - ID des zu löschenden Kalenders
   */
  async deleteCalendar(id: string): Promise<void> {
    const { error: err1 } = await this.authService.client
      .from('Terminplan')
      .delete()
      .eq('calendar_id', id);
    if (err1) throw err1;

    const { error: err2 } = await this.authService.client
      .from('calendar')
      .delete()
      .eq('id', id);
    if (err2) throw err2;

    await this.loadUserCalendars();
    await this.appointmentService.refresh();
  }
}
