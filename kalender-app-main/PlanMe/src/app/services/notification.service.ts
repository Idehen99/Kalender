import { Injectable } from '@angular/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Appointment } from 'src/app/model/appointment.model';

/**
 * Service zur Verwaltung von lokalen Benachrichtigungen für Termine.
 */
@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  /**
   * Konstruktor fordert direkt beim Erstellen die Benachrichtigungsrechte an.
   */
  constructor() {
    this.requestPermissions(); // Permissions gleich zu Beginn anfordern
  }

  /**
   * Prüft und fordert erforderliche Berechtigungen für lokale Benachrichtigungen an.
   * @private
   */
  private async requestPermissions(): Promise<void> {
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') {
      await LocalNotifications.requestPermissions();
    }
  }

  /**
   * Plant eine lokale Benachrichtigung für einen gegebenen Termin.
   * Wird nur geplant, wenn der Reminder-Zeitpunkt in der Zukunft liegt.
   * @param appointment Termin-Objekt mit Reminder-Informationen
   */
  async scheduleReminder(appointment: Appointment): Promise<void> {
    if (!appointment || !appointment.reminder) return;

    const title = appointment.title ?? 'Termin';

    // reminder als Date-Objekt (wird lokal interpretiert)
    const reminderDate = new Date(appointment.reminder);

    const id = appointment.id ?? Date.now();

    // Prüfen, ob reminderDate in der Zukunft liegt, sonst nicht planen
    const now = new Date();
    if (reminderDate <= now) {
      return;
    }

    // Start- und Endzeit als Date-Objekte
    const startDate = new Date(appointment.date);
    const endDate = new Date(appointment.end_date);

    // Zeitformatierung (Deutsch)
    const timeFormat = (date: Date) => date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

    // Zeitspanne oder Ganztägig
    const timeRange = appointment.all_day
      ? 'Ganztägig'
      : `${timeFormat(startDate)} - ${timeFormat(endDate)}`;

    // Location nur, wenn vorhanden
    const location = appointment.location ? `📍 ${appointment.location}` : '';

    await LocalNotifications.schedule({
      notifications: [
        {
          title: 'Termin Erinnerung',
          body: `${title}\n${timeRange}${location ? '\n' + location : ''}`,
          id: id,
          schedule: { at: reminderDate },
          smallIcon: 'ic_stat_icon_config_sample',
        }
      ]
    });
  }

  /**
   * Löscht eine geplante Benachrichtigung anhand der Benachrichtigungs-ID.
   * @param id ID der zu löschenden Benachrichtigung (meist Termin-ID)
   */
  async cancelReminder(id: number): Promise<void> {
    await LocalNotifications.cancel({ notifications: [{ id }] });
  }

  /**
   * Hilfsmethode zur Umrechnung eines Reminder-Strings (HH:mm) in Minuten.
   * Wird aktuell intern verwendet.
   * @param reminder Zeit-String im Format "HH:mm"
   * @returns Anzahl Minuten seit Mitternacht
   * @private
   */
  private reminderStringToMinutes(reminder: string): number {
    if (!reminder) return 0;
    const parts = reminder.split(':');
    if (parts.length < 2) return 0;
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    return hours * 60 + minutes;
  }
}
