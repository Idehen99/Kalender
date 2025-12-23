import {
  Component,
  OnInit,
  OnDestroy,
  Input
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ModalController,
  IonList,
  IonItem,
  IonLabel,
  IonText,
  IonItemSliding,
  IonItemOption,
  IonItemOptions,
  IonIcon,
  AlertController,
} from '@ionic/angular/standalone';

import { Appointment } from 'src/app/model/appointment.model';
import { AppointmentService } from 'src/app/services/appointment.service';
import { Subscription } from 'rxjs';
import { EditPage } from '../edit/edit.page';

/**
 * Zeigt eine Liste anstehenden Termine eines Monats in einem Bottomsheet.
 * Unterstützt Live-Synchronisation mit dem `AppointmentService`, Terminbearbeitung
 * und Löschfunktionen.
 */
@Component({
  selector: 'app-monthly-detail',
  templateUrl: './monthly-detail.page.html',
  styleUrls: ['./monthly-detail.page.scss'],
  standalone: true,
  imports: [
    IonText,
    IonLabel,
    IonItem,
    IonList,
    CommonModule,
    IonItemSliding,
    IonItemOption,
    IonItemOptions,
    IonIcon
  ],
})
export class MonthlyDetailPage implements OnInit, OnDestroy {

  /**
   * Liste aller bekannten Termine.
   */
  appointments: Appointment[] = [];

  /**
   * Vom aufrufenden Kontext übergebener Monatsname (z.B. "Juli").
   */
  @Input() monthName!: string;

  /**
   * Vom aufrufenden Kontext übergebenes Jahr.
   */
  @Input() year!: number;

  /**
   * Gefilterte Liste nur mit relevanten Terminen für den Monat.
   */
  filteredAppointments: Appointment[] = [];

  /**
   * Sichtbare Termine (max. 3 bei komprimierter Ansicht).
   */
  visibleAppointments: Appointment[] = [];

  /**
   * Gibt an, ob alle Termine gezeigt werden oder nur eine Vorschau (z.B. max. 3).
   */
  isExpanded = false;

  /**
   * Subscription auf Terminänderungen.
   */
  private appointmentsSub?: Subscription;

  constructor(
    private modalCtrl: ModalController,
    private appointmentService: AppointmentService,
    private alertCtrl: AlertController,
  ) {}

  /**
   * Lifecycle-Hook: Startet das Live-Tracking der Termine.
   */
  ngOnInit() {
    // Live-Subscription auf alle Termine
    this.appointmentsSub = this.appointmentService.appointments$.subscribe(list => {
      this.appointments = [...list];
      this.updateAppointments();
    });
  }

  /**
   * Lifecycle-Hook: Beendet Subscription beim Verlassen der Komponente.
   */
  ngOnDestroy() {
    this.appointmentsSub?.unsubscribe();
  }

  /**
   * Filtert und sortiert Termine für den aktuellen Monat.
   */
  private updateAppointments() {
    this.sortAppointments();

    const now = new Date();
    // Filter: Nur anstehende Termine im aktuellen Monat
    const startOfMonth = new Date(this.year, this.getMonthIndex(this.monthName), 1);
    const endOfMonth = new Date(this.year, this.getMonthIndex(this.monthName) + 1, 0, 23, 59, 59);

    this.filteredAppointments = this.appointments.filter(appt => {
      const date = new Date(appt.date);
      return (
        date >= now &&
        date >= startOfMonth &&
        date <= endOfMonth
      );
    });

    this.updateVisibleAppointments();
  }

  /**
   * Aktualisiert die sichtbare Terminliste (je nach Expand-Status).
   */
  private updateVisibleAppointments() {
    this.visibleAppointments = this.isExpanded
      ? this.filteredAppointments
      : this.filteredAppointments.slice(0, 3);
  }

  /**
   * Erlaubt das Anzeigen aller Termine anstelle der Vorschau.
   */
  expandAppointments() {
    this.isExpanded = true;
    this.updateVisibleAppointments();
  }

  /**
   * Sortiert alle bekannten Termine chronologisch.
   */
  private sortAppointments() {
    this.appointments.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }

  /**
   * Gibt die Anzahl verbleibender Tage bis zum angegebenen Datum zurück.
   * @param date Ziel-Datum
   */
  getRemainingDays(date?: Date | string): number {
    if (!date) return 0;
    const now = new Date();
    const target = new Date(date);
    const diff = target.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  /**
   * Formatiert den Datumsbereich als deutsches Datum oder Zeitraum.
   * @param start Startdatum
   * @param end Enddatum
   */
  formatDateRange(start?: Date | string, end?: Date | string): string {
    if (!start) return '';
    const startDate = new Date(start);
    const startStr = startDate.toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

    if (!end || new Date(start).toDateString() === new Date(end).toDateString()) {
      return startStr;
    }

    const endDate = new Date(end);
    const endStr = endDate.toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

    return `${startStr} - ${endStr}`;
  }

  /**
   * Zeigt eine Bestätigungsdialog vor dem Löschen eines Termins.
   * @param appt Der zu löschende Termin
   */
  async confirmDeleteAppointment(appt: Appointment) {
    const alert = await this.alertCtrl.create({
      header: 'Termin löschen',
      message: 'Bist du sicher, dass du diesen Termin löschen möchtest?',
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        {
          text: 'Löschen',
          role: 'destructive',
          handler: async () => {
            await this.deleteAppointment(appt);
          }
        }
      ]
    });

    await alert.present();
  }

  /**
   * Löscht einen Termin über den AppointmentService.
   * @param appt Der Termin, der gelöscht werden soll
   */
  private async deleteAppointment(appt: Appointment) {
    try {
      await this.appointmentService.delete(appt.id);
    } catch (err) {
      console.error('Fehler beim Löschen:', err);
    }
  }

  /**
   * Öffnet ein Bearbeitungs-Modal für einen Termin.
   * @param appt Der zu bearbeitende Termin
   */
  async editAppointment(appt: Appointment) {
    const modal = await this.modalCtrl.create({
      component: EditPage,
      componentProps: { existingAppointment: appt }
    });
    await modal.present();

    const { role } = await modal.onDidDismiss();
    if (role === 'confirm') {
      await this.appointmentService.refresh();
      this.updateAppointments();
      window.dispatchEvent(new CustomEvent('appointmentEdited', { detail: appt.id }));
    }
  }

  /**
   * Wandelt den Monatsnamen (z.B. "August") in eine Monatszahl (0-basiert) um.
   * @param name Monatsname auf Deutsch
   */
  private getMonthIndex(name: string): number {
    const monate = [
      'januar', 'februar', 'märz', 'april', 'mai', 'juni',
      'juli', 'august', 'september', 'oktober', 'november', 'dezember'
    ];
    return monate.findIndex(m => name?.toLowerCase().startsWith(m));
  }
}
