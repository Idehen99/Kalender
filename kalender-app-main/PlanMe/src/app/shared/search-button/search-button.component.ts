import { Component } from '@angular/core';
import { SearchModalComponent } from '../search-modal/search-modal.component';
import { IonIcon, ModalController } from '@ionic/angular/standalone';

/**
 * SearchButtonComponent
 *
 * Stellt einen Icon-Button dar, der ein modales Suchfenster (`SearchModalComponent`) öffnet.
 * Kann in beliebigen UI-Bereichen eingebettet werden, z.B. in einer Navigationsleiste.
 */
@Component({
  selector: 'app-search-button',
  standalone: true,
  templateUrl: './search-button.component.html',
  styleUrls: ['./search-button.component.scss'],
  imports: [
    IonIcon,
  ],
  providers: [ModalController]
})
export class SearchButtonComponent {

  /**
   * Konstruktor mit `ModalController` zum Öffnen von Modalfenstern.
   * @param modalController Der ModalController von Ionic zur Steuerung von modalen Komponenten.
   */
  constructor(private modalController: ModalController) { }

  /**
   * Öffnet das Suchmodal (`SearchModalComponent`) zur Eingabe von Suchbegriffen.
   * Wird typischerweise durch einen Klick auf das Icon ausgelöst.
   */
  async openSearchModal() {
    const modal = await this.modalController.create({
      component: SearchModalComponent,
    });
    await modal.present();
  }
}
