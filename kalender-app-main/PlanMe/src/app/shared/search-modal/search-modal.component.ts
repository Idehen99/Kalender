import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AlertController,
  IonButton,
  IonButtons,
  IonCol,
  IonContent, IonDatetime, IonDatetimeButton,
  IonFabButton,
  IonGrid,
  IonHeader,
  IonIcon,
  IonItem, IonItemGroup,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList, IonModal,
  IonRow,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTitle,
  IonToolbar,
  ModalController
} from '@ionic/angular/standalone';

import { Appointment } from 'src/app/model/appointment.model';
import { AppointmentService } from 'src/app/services/appointment.service';
import { EditPage } from '../../pages/edit/edit.page';
import { CalendarService } from 'src/app/services/calendar.service';
import { Calendar } from 'src/app/model/calendar.model';
import { NotificationService } from 'src/app/services/notification.service';

@Component({
  selector: 'app-search-modal',
  templateUrl: './search-modal.component.html',
  styleUrls: ['./search-modal.component.scss'],
  standalone: true,
  imports: [IonText,
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonSearchbar,
    IonList,
    IonItem,
    IonLabel,
    IonCol,
    IonGrid,
    IonRow,
    IonItemSliding,
    IonItemOption,
    IonItemOptions,
    IonSelectOption,
    IonSelect, IonItemGroup, IonDatetime, IonDatetimeButton, IonModal
  ]
})
export class SearchModalComponent implements OnInit {

  @Input() searchTerm: string = '';
  @Input() appointments: Appointment[] = [];

  calendarFilter: string = '';

  // 🆕 Jetzt auf `null` gesetzt, damit alle Termine angezeigt werden
  dateFromFilter: string | null = null;
  dateToFilter: string | null = null;

  calendars: Calendar[] = [];

  constructor(
    private appointmentService: AppointmentService,
    private modalController: ModalController,
    private alertController: AlertController,
    private calendarService: CalendarService,
    private notificationService: NotificationService
  ) {}

  async ngOnInit() {
    await this.loadAppointments();
    this.calendars = await this.calendarService.loadUserCalendars();
    this.filterGoat(); // Initiale Filterung (zeigt alle Termine)
  }

  isToday(appt: Appointment): boolean {
    const today = new Date();
    const date = new Date(appt.date);
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  }

  cancel() {
    this.modalController.dismiss(null, 'cancel');
  }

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
      await this.notificationService.cancelReminder(data.appointment.id);
      await this.notificationService.scheduleReminder(data.appointment);
      await this.loadAppointments();
      this.filterGoat();
    }
  }

  async deleteAppointment(appt: Appointment) {
    const alert = await this.alertController.create({
      header: 'Termin löschen?',
      message: `Möchtest du den Termin "${appt.title}" wirklich löschen?`,
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        {
          text: 'Löschen',
          role: 'confirm',
          handler: () => {
            this.appointmentService.delete(appt.id);
            this.appointments = this.appointments.filter(t => t.id !== appt.id);
            this.loadAppointments();
            this.filterGoat();
          },
        },
      ],
    });

    await this.notificationService.cancelReminder(appt.id);
    await alert.present();
  }

  async openSlidingItem(slidingItem: IonItemSliding) {
    await slidingItem.open('end');
  }

  filterGoat() {
    const calendar = this.calendarFilter?.trim();
    const dateFrom = this.dateFromFilter ? new Date(this.dateFromFilter) : null;
    const dateTo = this.dateToFilter ? new Date(this.dateToFilter) : null;
    const search = this.searchTerm?.toLowerCase().trim();

    let filtered = this.appointmentService.findAll();

    if (calendar) {
      filtered = filtered.filter(app => app.calendar_id === calendar);
    }

    if (dateFrom) {
      filtered = filtered.filter(app => new Date(app.end_date) >= dateFrom);
    }

    if (dateTo) {
      filtered = filtered.filter(app => new Date(app.date) <= dateTo);
    }

    if (search && search.length > 0) {
      filtered = filtered.filter(app => app.title.toLowerCase().includes(search));
    }

    this.appointments = filtered.sort((a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }

  toggleFilterOptions() {
    const filterOptions = document.getElementsByClassName("filter-options")[0] as HTMLElement;
    if (filterOptions) {
      filterOptions.classList.toggle('show-filters');
    }
  }

  isSameDay(date1: string | Date, date2: string | Date): boolean {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  }

  private async loadAppointments() {
    await this.appointmentService.ensureDataLoaded();
    this.appointments = this.appointmentService.findAll();
  }
}
