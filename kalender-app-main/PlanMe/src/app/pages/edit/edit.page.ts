import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon,
  IonItem,
  IonLabel,
  IonInput,
  IonDatetime,
  ModalController,
  IonSelectOption,
  IonSelect,
  IonTextarea,
  IonText,
  IonGrid,
  IonRow,
  IonCol,
  IonList,
  IonDatetimeButton,
  IonModal,
  IonToggle,
  IonAlert
} from '@ionic/angular/standalone';
import { AuthService } from 'src/app/services/auth.service';
import { Appointment } from '../../model/appointment.model';
import { CalendarService } from 'src/app/services/calendar.service';
import { Calendar } from 'src/app/model/calendar.model';
import { NotificationService } from 'src/app/services/notification.service';
import {AppointmentService} from "../../services/appointment.service";

/**
 * EditPage Component
 *
 * Diese Komponente ermöglicht das Erstellen und Bearbeiten von Terminen.
 * Sie kann sowohl für neue Termine als auch für bestehende Termine verwendet werden.
 *
 * - Felder wie Titel, Beschreibung, Uhrzeit, Ort, Farbe, Erinnerung etc. können gesetzt werden.
 * - Bestehende Termine werden bei Aufruf mit `existingAppointment` vorausgefüllt.
 * - Unterstützt ganztägige Termine und Validierung der Eingaben.
 */

@Component({
  selector: 'app-edit',
  templateUrl: './edit.page.html',
  styleUrls: ['./edit.page.scss'],
  standalone: true,
  imports: [
    IonCol, IonRow, IonGrid, IonText, IonSelect, IonHeader, IonToolbar,
    IonTitle, IonContent, IonButtons, IonButton, IonIcon, IonItem, IonLabel,
    IonInput, IonDatetime, CommonModule, FormsModule, IonSelectOption,
    IonTextarea, IonList, IonDatetimeButton, IonModal, IonToggle, IonAlert
  ],
})
export class EditPage implements OnInit {

  /**
   * Datum, das beim Öffnen vorausgewählt sein soll (Format: YYYY-MM-DD).
   */
  @Input() selectedDate: string = '';

  /**
   * Optional: Bestehender Termin zur Bearbeitung.
   */
  @Input() existingAppointment?: Appointment;

  // Formfelder
  eventTitle: string = '';
  eventLocation: string = '';
  eventDescription: string = '';
  eventStartDate: string = new Date().toISOString().split('T')[0];
  eventEndDate: string = new Date().toISOString().split('T')[0];
  eventStartTime: string = new Date().toTimeString().slice(0, 5);
  eventEndTime: string = new Date().toTimeString().slice(0, 5);
  eventColour: string = '';
  eventReminder: number = 15;
  eventAllDay: boolean = false;
  invalidTime: boolean = false;
  eventCalendarId: string | null = null;

  // Zusätzliche Konfiguration
  maxDate: string = new Date(new Date().getFullYear() + 10, 11, 31).toISOString().split('T')[0];
  availableCalendars: Calendar[] = [];
  formSubmitted = false;

  constructor(
    private authService: AuthService,
    private modalCtrl: ModalController,
    private calendarService: CalendarService,
    private notificationService: NotificationService,
    private appointmentService: AppointmentService
  ) {}

  /**
   * Initialisiert die Seite. Füllt die Formfelder entweder mit Defaultwerten oder mit Werten des bestehenden Termins.
   */
  async ngOnInit() {
    const now = new Date();

    const getLocalDateString = (date: Date): string =>
      `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;

    const getLocalTimeString = (date: Date): string =>
      `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;

    this.availableCalendars = await this.calendarService.loadUserCalendars();

    if (this.existingAppointment) {
      const eventDate = new Date(this.existingAppointment.date);
      const eventEndDate = new Date(this.existingAppointment.end_date);

      this.eventTitle = this.existingAppointment.title;
      this.eventLocation = this.existingAppointment.location;
      this.eventDescription = this.existingAppointment.note;
      this.eventStartDate = getLocalDateString(eventDate);
      this.eventStartTime = getLocalTimeString(eventDate);
      this.eventEndDate = getLocalDateString(eventEndDate);
      this.eventEndTime = getLocalTimeString(eventEndDate);
      this.eventColour = this.existingAppointment.colour;
      this.eventAllDay = this.existingAppointment.all_day;
      this.eventCalendarId = this.existingAppointment.calendar_id;

      if (typeof this.existingAppointment.reminder === 'string') {
        const reminderDate = new Date(this.existingAppointment.reminder);
        const startDate = new Date(this.existingAppointment.date);
        this.eventReminder = !isNaN(reminderDate.getTime())
          ? Math.round((startDate.getTime() - reminderDate.getTime()) / 60000)
          : 0;
      } else if (typeof this.existingAppointment.reminder === 'number') {
        this.eventReminder = this.existingAppointment.reminder;
      }
    } else {
      const initialDate = this.selectedDate?.match(/^\d{4}-\d{2}-\d{2}$/)
        ? this.selectedDate
        : getLocalDateString(now);
      this.eventStartDate = this.eventEndDate = initialDate;
      this.eventStartTime = this.eventEndTime = getLocalTimeString(now);
      this.eventReminder = 0;
      this.eventAllDay = false;
      this.eventColour = '';
    }
  }

  /**
   * Wandelt eine Uhrzeit in Minuten um.
   */
  convertTimeToMinutes(time: any): number {
    if (!time || typeof time !== 'string' || !time.includes(':')) return 0;
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  }

  /**
   * Schließt die Modalseite ohne Änderungen zu speichern.
   */
  back() {
    this.modalCtrl.dismiss(false, 'confirm');
  }

  /**
   * Gibt zurück, ob der Titel als ungültig gilt (z.B. leer bei abgeschicktem Formular).
   */
  get isTitleInvalid(): boolean {
    return this.formSubmitted && !this.eventTitle?.trim();
  }

  /**
   * Speichert einen neuen oder bestehenden Termin in der Datenbank.
   * Validiert Zeitangaben und setzt Erinnerungen.
   */
  async saveTermin() {
    this.formSubmitted = true;
    if (!this.eventTitle?.trim()) return;
    if (!this.eventColour) this.eventColour = 'blue';
    if (this.eventEndDate.includes('T')) this.eventEndDate = this.eventEndDate.split('T')[0];

    if (!this.eventStartDate || !this.eventStartTime || !this.eventEndDate || !this.eventEndTime) {
      console.error('⛔️ Ungültige Eingabewerte:', {
        eventStartDate: this.eventStartDate,
        eventStartTime: this.eventStartTime,
        eventEndDate: this.eventEndDate,
        eventEndTime: this.eventEndTime,
      });
      return;
    }

    const eventStart = new Date(`${this.eventStartDate}T${this.eventStartTime}`);
    const eventEnd = new Date(`${this.eventEndDate}T${this.eventEndTime}`);
    if (eventEnd < eventStart) {
      console.error('⛔️ Endzeitpunkt liegt vor dem Startzeitpunkt.');
      return;
    }

    const userId = (await this.authService['supabase'].auth.getSession()).data.session?.user?.id;
    const terminData = {
      title: this.eventTitle,
      location: this.eventLocation,
      note: this.eventDescription,
      date: eventStart.toISOString(),
      reminder: this.eventReminder >= 0 ? this.calculateAbsoluteReminder(eventStart.toISOString(), this.eventReminder) : null,
      colour: this.eventColour,
      user_id: userId,
      all_day: this.eventAllDay,
      end_date: eventEnd.toISOString(),
      calendar_id: this.eventCalendarId
    };

    if (this.existingAppointment?.id) {
      const result = await this.authService['supabase']
        .from('Terminplan')
        .update(terminData)
        .eq('id', this.existingAppointment.id)
        .select('*')
        .single();

      const oldAppointment: Appointment = result.data;
      await this.notificationService.cancelReminder(oldAppointment.id);
      await this.notificationService.scheduleReminder(oldAppointment);
      await this.appointmentService.refresh();
    } else {
      const result = await this.authService['supabase']
        .from('Terminplan')
        .insert([terminData])
        .select('*')
        .single();

      if (result.error) {
        console.error('Fehler beim Speichern:', result.error);
        return;
      }

      const newAppointment: Appointment = result.data;
      await this.notificationService.scheduleReminder(newAppointment);
      await this.modalCtrl.dismiss({ saved: true, appointment: newAppointment }, 'confirm');
    }

    await this.appointmentService.refresh();
    await this.modalCtrl.dismiss();
  }

  /**
   * Löscht den bestehenden Termin aus der Datenbank.
   */
  async deleteTermin() {
    if (!this.existingAppointment?.id) return;

    const { error } = await this.authService['supabase']
      .from('Terminplan')
      .delete()
      .eq('id', this.existingAppointment.id);

    if (error) {
      console.error('Fehler beim Löschen:', error);
    } else {
      await this.appointmentService.refresh();
      await this.modalCtrl.dismiss(true, 'confirm');
    }
  }

  /**
   * Wird beim Wechsel des Kalenders aufgerufen. Aktualisiert die Farbe entsprechend.
   */
  async onCalendarChange(event: any) {
    const calId = event.detail.value;
    this.eventCalendarId = calId;

    const cal = this.availableCalendars.find(c => c.id === calId);
    this.eventColour = cal ? cal.color : '';
  }

  /**
   * Überprüft, ob die Zeitangaben valide sind.
   */
  validateTime() {
    if (this.eventAllDay) {
      this.eventStartTime = '00:00';
      this.eventEndTime = '23:59';
    }

    if (!this.eventStartDate || !this.eventStartTime || !this.eventEndDate || !this.eventEndTime) {
      this.invalidTime = false;
      return;
    }

    const start = new Date(`${this.eventStartDate}T${this.eventStartTime}`);
    const end = new Date(`${this.eventEndDate}T${this.eventEndTime}`);

    this.invalidTime = end < start;
  }

  /**
   * Berechnet die absolute Zeit für die Erinnerung.
   * @param startTimeISO - ISO-Datum der Startzeit
   * @param reminderMinutes - Minuten vor Startzeit
   * @returns ISO-String der Erinnerung
   */
  calculateAbsoluteReminder(startTimeISO: string, reminderMinutes: number): string {
    const startDate = new Date(startTimeISO);
    startDate.setMinutes(startDate.getMinutes() - reminderMinutes);
    return startDate.toISOString();
  }

  /**
   * Formatierung des Zeichenzählers für Textfelder.
   */
  customCounterFormatter(inputLength: number, maxLength: number) {
    return `${maxLength - inputLength} characters remaining`;
  }

  /**
   * Button-Konfiguration für das Alert beim Verwerfen von Änderungen.
   */
  public alertButtons = [
    {
      text: 'Verwerfen',
      cssClass: 'discard-button',
      handler: () => this.back(),
    },
    {
      text: 'Zurück',
      role: 'confirm',
      cssClass: 'back-button',
      handler: () => {},
    },
  ];

  /**
   * Button-Konfiguration für das Alert beim Löschen eines Termins.
   */
  public deleteButtons = [
    {
      text: 'Löschen',
      cssClass: 'discard-button',
      handler: () => {
        this.deleteTermin();
        this.back();
      },
    },
    {
      text: 'Zurück',
      role: 'confirm',
      cssClass: 'back-button',
      handler: () => {},
    },
  ];

  /**
   * Wandelt den ersten Buchstaben eines Strings in einen Großbuchstaben um.
   */
  capitalizeFirstLetter(text: string): string {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
  }

  /**
   * Wird beim Verlassen eines Eingabefeldes aufgerufen, um den Inhalt automatisch zu kapitalisieren.
   */
  onInputBlurCapitalize(modelProperty: 'eventTitle' | 'eventLocation' | 'eventDescription') {
    if (this[modelProperty]) {
      this[modelProperty] = this.capitalizeFirstLetter(this[modelProperty]);
    }
  }
}
