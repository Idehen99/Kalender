import {Component, OnInit, Input, ViewChild} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonTitle,
  IonCol,
  IonContent,
  IonFab,
  IonFabButton,
  IonGrid,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonList,
  IonMenuButton,
  IonRow,
  IonToolbar,
  ModalController,
  AlertController,
  IonButton
} from '@ionic/angular/standalone';
import { Appointment } from 'src/app/model/appointment.model';
import { AppointmentService } from 'src/app/services/appointment.service';
import { EditPage } from '../edit/edit.page';
import {SearchButtonComponent} from "../../shared/search-button/search-button.component";

/**
 * Diese Seite zeigt eine Liste bevorstehender Termine.
 * Termine können hinzugefügt, bearbeitet oder gelöscht werden.
 * Unterstützt auch das Öffnen von Terminen im Edit-Modal.
 */
@Component({
  selector: 'app-schedule',
  templateUrl: './schedule.page.html',
  styleUrls: ['./schedule.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, IonIcon,
    IonFabButton, IonList, IonItem, IonGrid, IonRow, IonCol,
    IonItemSliding, IonItemOptions, IonItemOption, SearchButtonComponent,
    IonButton, IonFab, IonMenuButton
  ]
})
export class SchedulePage implements OnInit {

  /**
   * Liste aller angezeigten (zukünftigen) Termine.
   */
  @Input() appointments: Appointment[] = [];

  /**
   * Aktuelles Jahr (optional genutzt für spätere Features).
   */
  year!: number;

  /**
   * Aktuelles Datum (heute).
   */
  date: Date = new Date();

  /**
   * Zugriff auf das IonContent-Element (z. B. zum Scrollen).
   */
  @ViewChild(IonContent) content!: IonContent;

  constructor(
    private appointmentService: AppointmentService,
    private modalController: ModalController,
    private alertController: AlertController
  ) {}

  /**
   * Initialisierung der Komponente.
   * Lädt alle Termine vom Service.
   */
  ngOnInit() {
    this.loadAppointments();
  }

  /**
   * Lädt alle bevorstehenden Termine und sortiert sie aufsteigend.
   */
  private async loadAppointments() {
    const now = new Date();
    await this.appointmentService.ensureDataLoaded();
    this.appointments = this.appointmentService.findAll();
    this.appointments = this.appointments.filter(app => new Date(app.date) >= now);
    this.appointments.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

  /**
   * Prüft, ob der Termin heute stattfindet.
   * @param appt Der Termin
   * @returns true, wenn heute
   */
  isToday(appt: Appointment): boolean {
    const today = new Date();
    const date = new Date(appt.date);

    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  }

  /**
   * Öffnet das Modal zum Erstellen oder Bearbeiten eines Termins.
   * @param appointment Optional bestehender Termin zur Bearbeitung
   * @param day Optionales voreingestelltes Datum
   */
  async addAppointment(appointment?: Appointment, day?: Date) {
    const formattedDate = day
      ? `${day.getFullYear()}-${(day.getMonth() + 1).toString().padStart(2, '0')}-${day.getDate().toString().padStart(2, '0')}`
      : day;

    const modal = await this.modalController.create({
      component: EditPage,
      componentProps: {
        selectedDate: formattedDate,
        existingAppointment: appointment
      }
    });

    await modal.present();
    const { data, role } = await modal.onDidDismiss();
    if (role === 'confirm' && data) {
      await this.loadAppointments();
    }
  }

  /**
   * Schließt das Modal ohne Aktion.
   */
  cancel() {
    this.modalController.dismiss(null, 'cancel');
  }

  /**
   * Zeigt einen Bestätigungsdialog und löscht den Termin.
   * @param appt Termin zum Löschen
   */
  async deleteAppointment(appt: Appointment) {
    const alert = await this.alertController.create({
      header: 'Termin löschen?',
      message: `Möchtest du den Termin "${appt.title}" wirklich löschen?`,
      buttons: [
        {
          text: 'Abbrechen',
          role: 'cancel',
        },
        {
          text: 'Löschen',
          role: 'confirm',
          handler: () => {
            this.appointmentService.delete(appt.id);
            this.appointments = this.appointments.filter(t => t.id !== appt.id);
            this.loadAppointments();
          },
        },
      ],
    });

    await alert.present();
  }

  /**
   * Öffnet die Optionen eines Sliding-Items (z. B. „Bearbeiten“, „Löschen“).
   * @param slidingItem Das zu öffnende Sliding-Element
   */
  async openSlidingItem(slidingItem: IonItemSliding) {
    await slidingItem.open('end');
  }

  /**
   * Prüft, ob zwei Datumswerte denselben Tag repräsentieren.
   * @param date1 Datum 1
   * @param date2 Datum 2
   */
  isSameDay(date1: string | Date, date2: string | Date): boolean {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  }

  /**
   * Scrollt zum oberen Rand der Seite (nützlich für lange Terminlisten).
   */
  async scrollToPageTop() {
    if (this.content) {
      await this.content.scrollToTop(500);
    }
  }
}

