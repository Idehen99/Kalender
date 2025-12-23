import {Component, EventEmitter, Input, Output} from '@angular/core';
import {IonIcon} from "@ionic/angular/standalone";
import {addIcons} from "ionicons";
import {person} from "ionicons/icons";
import {AuthService} from "../../services/auth.service";
import {AlertController, LoadingController} from "@ionic/angular";
import {DomSanitizer, SafeResourceUrl} from "@angular/platform-browser";
import {Capacitor} from "@capacitor/core";
import {Camera, CameraResultType} from "@capacitor/camera";
import {NgIf} from "@angular/common";

/**
 * AvatarComponent
 *
 * Diese Komponente zeigt ein Benutzer-Avatarbild an. Der Avatar kann optional bearbeitet werden,
 * indem entweder ein neues Bild aus der Galerie/Kamera (mobil) oder vom Dateisystem (Web) hochgeladen wird.
 *
 * - Unterstützt `clickable`-Modus zum Hochladen.
 * - Nutzt Supabase für das Speichern und Laden von Avatarbildern.
 * - Lädt Bilder sicher als `SafeResourceUrl`.
 * - Sendet Events bei Klick und erfolgreichem Upload.
 */
@Component({
  selector: 'app-avatar',
  templateUrl: './avatar.component.html',
  styleUrls: ['./avatar.component.scss'],
  standalone: true,
  imports: [
    IonIcon,
    NgIf
  ]
})
export class AvatarComponent {

  /**
   * Interner Avatar-URL-Wert, wird sicher über Angulars `DomSanitizer` gesetzt.
   */
  _avatarUrl: SafeResourceUrl | undefined;

  /**
   * URL eines bestehenden Avatars. Wenn gesetzt, wird das Bild von Supabase heruntergeladen
   * und lokal angezeigt.
   */
  @Input()
  set avatarUrl(url: string | undefined) {
    if (url) {
      this.downloadImage(url);
    }
  }

  /**
   * Steuert, ob das Avatarbild klickbar ist (zur Bildauswahl).
   * Wenn `false`, wird nur das `clicked`-Event ausgelöst.
   */
  @Input() clickable: boolean = true;

  /**
   * Größe des Avatars in Pixel (z.B. 150).
   */
  @Input() size: number = 150;

  /**
   * Wird ausgelöst, wenn auf den Avatar geklickt wird und `clickable` auf `false` gesetzt ist.
   */
  @Output() clicked = new EventEmitter<void>();

  /**
   * Wird ausgelöst, wenn ein neues Avatarbild erfolgreich hochgeladen wurde.
   * Gibt den Dateinamen (Supabase-Path) zurück.
   */
  @Output() upload = new EventEmitter<string>();

  constructor(
    private readonly supabase: AuthService,
    private readonly dom: DomSanitizer,
    private loadingController: LoadingController,
    private alertController: AlertController,
  ) {
    addIcons({ person });
  }

  /**
   * Klick-Handler für das Avatarbild.
   * - Wenn `clickable`, wird der Avatar-Upload gestartet.
   * - Wenn nicht, wird das `clicked`-Event ausgelöst.
   */
  onClick() {
    if (this.clickable) {
      this.uploadAvatar();
    } else {
      this.clicked.emit();
    }
  }

  /**
   * Lädt ein Bild über die Supabase Storage API herunter
   * und wandelt es in ein sicheres URL-Format um.
   * @param path Der Pfad zur Bilddatei im Supabase-Speicher.
   */
  async downloadImage(path: string) {
    try {
      const { data, error } = await this.supabase.downLoadImage(path);
      if (error) throw error;
      this._avatarUrl = this.dom.bypassSecurityTrustResourceUrl(URL.createObjectURL(data!));
    } catch (error: any) {
      console.error('Fehler beim Laden des Bildes:', error.message);
    }
  }

  /**
   * Öffnet entweder die Kamera (mobil) oder Dateiauswahl (Web),
   * konvertiert die Bilddatei und lädt sie via Supabase hoch.
   * Nach erfolgreichem Upload wird das `upload`-Event ausgelöst.
   */
  async uploadAvatar() {
    const loading = await this.loadingController.create();

    try {
      const platform = Capacitor.getPlatform();
      let file: File;

      if (platform === 'web') {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.click();

        const filePromise = new Promise<File>((resolve, reject) => {
          input.onchange = () => {
            if (input.files && input.files.length > 0) {
              resolve(input.files[0]);
            } else {
              reject(new Error('Keine Datei ausgewählt.'));
            }
          };
        });

        file = await filePromise;
      } else {
        const photo = await Camera.getPhoto({
          resultType: CameraResultType.DataUrl,
        });

        const blob = await fetch(photo.dataUrl!).then((res) => res.blob());
        file = new File([blob], 'my-photo', { type: `image/${photo.format}` });
      }

      await loading.present();

      const userId = this.supabase.getCurrentUserId();
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}${file.name}.${fileExt}`; // TODO: Besseren Cache-Mechanismus einbauen

      const { error } = await this.supabase.uploadAvatar(fileName, file);

      if (error) throw error;

      this.upload.emit(fileName);
    } catch (error: any) {
      await this.showAlert('Fehler beim Hochladen', error.message || 'Unbekannter Fehler');
    } finally {
      await loading.dismiss();
    }
  }

  /**
   * Zeigt einen Alert mit Titel und Nachricht.
   * @param title Titel des Alerts.
   * @param msg Nachricht bzw. Fehlertext.
   */
  async showAlert(title: string, msg: string) {
    const alert = await this.alertController.create({
      header: title,
      message: msg,
      buttons: ['OK'],
    });
    await alert.present();
  }
}
