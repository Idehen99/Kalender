import { Component, Input } from '@angular/core';
import { ModalController, IonicModule, IonDatetime, IonButton, IonHeader, IonToolbar, IonTitle, IonButtons, IonContent } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

/**
 * DatePickerModalComponent
 *
 * Eine modale Komponente zur Auswahl eines Datums mithilfe von `ion-datetime`.
 * Ermöglicht die Auswahl eines Datums und Rückgabe an die aufrufende Komponente.
 */
@Component({
  selector: 'app-date-picker-modal',
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Datum auswählen</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="dismiss()">Schließen</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-datetime
        [value]="selectedDate"
        presentation="date"
        (ionChange)="onDateChange($event)">
      </ion-datetime>
      <ion-button expand="block" (click)="confirm()">Bestätigen</ion-button>
    </ion-content>
  `,
  standalone: true,
  imports: [
    IonicModule,
    CommonModule,
    FormsModule
  ]
})
export class DatePickerModalComponent {

  /**
   * Vorbelegtes Datum (ISO-Format: YYYY-MM-DD) zur Anzeige im Picker.
   */
  @Input() selectedDate?: string;

  constructor(private modalCtrl: ModalController) {}

  /**
   * Wird aufgerufen, wenn sich das Datum im Picker ändert.
   * Speichert den neuen Wert in `selectedDate`.
   *
   * @param ev - Ereignis mit dem neuen Datum (`ev.detail.value`)
   */
  onDateChange(ev: any) {
    this.selectedDate = ev.detail.value;
  }

  /**
   * Schließt das Modal und übergibt das ausgewählte Datum.
   */
  confirm() {
    this.modalCtrl.dismiss(this.selectedDate, 'confirm');
  }

  /**
   * Schließt das Modal ohne Rückgabe eines Datums.
   */
  dismiss() {
    this.modalCtrl.dismiss(null, 'cancel');
  }
}
