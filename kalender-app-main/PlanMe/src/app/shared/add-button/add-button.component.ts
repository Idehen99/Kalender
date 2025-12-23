import { Component, Input } from '@angular/core';
import { ModalController } from '@ionic/angular';
import {EditPage} from "../../pages/edit/edit.page";
import {IonFab, IonFabButton, IonIcon} from "@ionic/angular/standalone";

/**
 * AddButtonComponent
 *
 * Diese Komponente stellt einen schwebenden Aktionsbutton (FAB) bereit, um einen neuen Termin hinzuzufügen.
 * Beim Klick wird ein Modal mit der `EditPage` geöffnet, vorausgefüllt mit dem übergebenen Datum.
 *
 * Nach dem Schließen des Modals (bei erfolgreichem Speichern) wird eine Callback-Funktion ausgeführt,
 * um z.B. eine Terminliste neu zu laden.
 */
@Component({
  selector: 'app-add-button',
  templateUrl: './add-button.component.html',
  styleUrls: ['./add-button.component.scss'],
  imports: [
    IonFab,
    IonFabButton,
    IonIcon
  ]
})
export class AddButtonComponent {

  /**
   * Ausgewähltes Datum, das beim Öffnen des Modals vorausgefüllt werden soll.
   * Muss im Format `Date` übergeben werden.
   */
  @Input() selectedDate!: Date;

  /**
   * Callback-Funktion, die nach dem erfolgreichen Speichern eines Termins im Modal aufgerufen wird.
   * Erwartet eine asynchrone Funktion, z.B. zum Neuladen von Terminen.
   */
  @Input() loadAppointmentsCallback!: () => Promise<void>;

  constructor(private modalCtrl: ModalController) {}

  /**
   * Öffnet das `EditPage`-Modal, um einen neuen Termin zu erstellen.
   * Falls das Modal erfolgreich (mit `role: 'confirm'`) geschlossen wird,
   * wird die Callback-Funktion `loadAppointmentsCallback` aufgerufen.
   */
  async openAddEventModal() {
    const modal = await this.modalCtrl.create({
      component: EditPage,
      componentProps: {
        selectedDate: this.selectedDate.toISOString().split('T')[0],
      },
    });

    modal.onDidDismiss().then(async (result) => {
      if (result.role === 'confirm' && result.data && this.loadAppointmentsCallback) {
        await this.loadAppointmentsCallback();
      }
    });

    await modal.present();
  }
}
