import { Injectable } from '@angular/core';
import { Appointment } from '../model/appointment.model';
import { AuthService } from './auth.service';
import { BehaviorSubject } from 'rxjs';
import { SupabaseClient } from '@supabase/supabase-js';

/**
 * Service zur Verwaltung von Terminen (Appointments).
 *
 * Lädt Daten aus Supabase, hält einen lokalen Cache und bietet
 * Methoden zum Abrufen, Aktualisieren, Löschen und Hinzufügen von Terminen.
 */
@Injectable({
  providedIn: 'root',
})
export class AppointmentService {
  /**
   * Supabase-Client zur Datenbank-Kommunikation.
   */
  private supabase: SupabaseClient;

  /**
   * Lokaler Cache aller geladenen Termine.
   */
  private appointments: Appointment[] = [];

  /**
   * Subject zur Bereitstellung der aktuellen Termine als Observable.
   */
  private appointmentsSubject = new BehaviorSubject<Appointment[]>([]);

  /**
   * Observable-Stream der aktuellen Termine.
   */
  public appointments$ = this.appointmentsSubject.asObservable();

  /**
   * Interner Ladeprozess zur Initialisierung der Daten.
   */
  private dataLoadingPromise: Promise<void>;

  /**
   * Initialisiert den Service, lädt Termine und setzt DB-Listener.
   * @param authService - AuthService mit Supabase-Zugriff
   */
  constructor(private authService: AuthService) {
    this.supabase = this.authService.client;
    this.reloadAppointments();

    this.supabase
      .channel('public:Terminplan')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'Terminplan',
          filter: `user_id=eq.${this.authService.getCurrentUserId()}`,
        },
        () => {
          this.reloadAppointments();
        }
      )
      .subscribe();

    this.dataLoadingPromise = this.loadAppointmentsFromSupabase();
  }

  /**
   * Lädt die Termine neu aus Supabase und aktualisiert das Subject.
   */
  private async reloadAppointments() {
    const raw = await this.authService.getAppointments();
    this.appointments = raw.map(
      apt =>
        new Appointment(
          apt.id,
          new Date(apt.date),
          apt.title,
          apt.location,
          apt.reminder,
          apt.note,
          apt.colour,
          apt.user_id,
          apt.all_day,
          apt.end_date,
          apt.calendar_id
        )
    );
    this.appointmentsSubject.next(this.appointments);
  }

  /**
   * Manuelles Neuladen der Termine.
   */
  public async refresh(): Promise<void> {
    await this.reloadAppointments();
  }

  /**
   * Stellt sicher, dass die Termine einmalig geladen wurden.
   * @returns Promise, das beim Laden aufgelöst wird
   */
  public async ensureDataLoaded(): Promise<void> {
    return this.loadAppointmentsFromSupabase();
  }

  /**
   * Lädt Termine aus Supabase in den lokalen Cache und aktualisiert das Subject.
   * Wird intern und beim Refresh aufgerufen.
   */
  private async loadAppointmentsFromSupabase(): Promise<void> {
    try {
      const appointmentsData = await this.authService.getAppointments();

      if (appointmentsData) {
        this.appointments = appointmentsData.map(
          apt =>
            new Appointment(
              apt.id,
              new Date(apt.date),
              apt.title,
              apt.location,
              apt.reminder,
              apt.note,
              apt.colour,
              apt.user_id,
              apt.all_day,
              apt.end_date,
              apt.calendar_id
            )
        );
        this.appointmentsSubject.next(this.appointments);
      }
    } catch (error) {
      console.error('Fehler beim Laden der Termine aus Supabase:', error);
      this.appointments = [];
    }
  }

  /**
   * Gibt alle lokal gespeicherten Termine zurück.
   * @returns Liste aller Termine
   */
  findAll(): Appointment[] {
    return this.appointments;
  }

  /**
   * Löscht einen Termin anhand seiner ID aus der Datenbank.
   * @param id - ID des zu löschenden Termins
   */
  async delete(id: number): Promise<void> {
    const { error } = await this.authService['supabase']
      .from('Terminplan')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Fehler beim Löschen des Termins:', error);
      throw error;
    }

    await this.loadAppointmentsFromSupabase();
  }

  /**
   * Aktualisiert einen vorhandenen Termin.
   * @param appointment - Zu aktualisierender Termin
   */
  async update(appointment: Appointment): Promise<void> {
    const { id, ...appointmentData } = appointment;
    const { error } = await this.authService['supabase']
      .from('Terminplan')
      .update(appointmentData)
      .eq('id', id);

    if (error) {
      console.error('Fehler beim Aktualisieren des Termins:', error);
      throw error;
    }

    await this.loadAppointmentsFromSupabase();
  }

  /**
   * Fügt einen neuen Termin hinzu.
   * @param appointment - Terminobjekt (ohne ID)
   */
  async persist(appointment: Appointment): Promise<void> {
    const { id, ...appointmentData } = appointment;
    await this.authService.addTermin(appointmentData);
    await this.loadAppointmentsFromSupabase();
  }

  /**
   * Sucht einen Termin anhand seiner ID.
   * @param id - Termin-ID
   * @returns Gefundener Termin oder `undefined`
   */
  findById(id: number): Appointment | undefined {
    return this.appointments.find(r => r.id == id);
  }

  /**
   * Sucht einen Termin anhand der Benutzer-ID.
   * @param user_id - ID des Benutzers
   * @returns Erster gefundener Termin oder `undefined`
   */
  findByUserId(user_id: string): Appointment | undefined {
    return this.appointments.find(r => r.user_id == user_id);
  }

  /**
   * Sucht einen Termin anhand seines Titels.
   * @param title - Titel des Termins
   * @returns Erster gefundener Termin oder `undefined`
   */
  findByTitle(title: string): Appointment | undefined {
    return this.appointments.find(r => r.title == title);
  }
}
