import {Component, OnInit, ViewChild} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonBackButton,
  IonButton, IonButtons, IonCol,
  IonContent, IonFab, IonFabButton, IonFooter, IonGrid,
  IonHeader, IonIcon,
  IonInput,
  IonItem,
  IonLabel, IonList, IonRow,
  IonTitle,
  IonToolbar
} from '@ionic/angular/standalone';
import {Profile, AuthService} from "../../services/auth.service";
import {Router} from "@angular/router";
import {AlertController, LoadingController} from "@ionic/angular";
import {AvatarComponent} from "../../shared/avatar/avatar.component";

/**
 * Profilseite des angemeldeten Nutzers.
 * Zeigt Benutzerinformationen an und ermöglicht Änderungen an E-Mail, Passwort und Profilbild.
 */
@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonItem, IonInput, IonLabel, IonButton, AvatarComponent, IonButtons, IonBackButton, IonGrid, IonRow, IonCol, IonIcon, IonList, IonFab, IonFabButton, IonFooter]
})
export class ProfilePage implements OnInit {

  /**
   * Referenz zur Avatar-Komponente.
   */
  @ViewChild(AvatarComponent) avatarComponent!: AvatarComponent;

  /**
   * Benutzerprofil (Name, Avatar).
   */
  profile: Profile = {
    full_name: '',
    avatar_url: '',
  }

  /**
   * Aktuell eingeloggte E-Mail-Adresse.
   */
  email = '';

  constructor(
    private readonly supabase: AuthService,
    private router: Router,
    private loadingController: LoadingController,
    private alertController: AlertController,
  ) {}

  /**
   * Initialisiert die Komponente: Lädt E-Mail und Profilinformationen.
   */
  ngOnInit() {
    this.getEmail();
    this.getProfile();
  }

  /**
   * Holt die E-Mail des aktuell angemeldeten Nutzers.
   */
  async getEmail() {
    this.email = await this.supabase.user.then((user) => user?.email || '');
  }

  /**
   * Holt die Profildaten aus Supabase.
   */
  async getProfile() {
    try {
      const {data: profile, error, status } = await this.supabase.profile;
      if (error && status !== 406) {
        console.error(error);
        return;
      }
      if (profile) {
        this.profile = profile;
      }
    } catch (error: any) {
      alert(error.message);
    }
  }

  /**
   * Öffnet ein Alert zum Ändern der E-Mail-Adresse.
   */
  async openEmailChangeAlert() {
    const alert = await this.alertController.create({
      header: 'E-Mail ändern',
      inputs: [
        {
          name: 'currentEmail',
          type: 'email',
          placeholder: 'Aktuelle E-Mail-Adresse',
          attributes: {
            autofocus: true
          }
        },
        {
          name: 'newEmail',
          type: 'email',
          placeholder: 'Neue E-Mail-Adresse'
        },
        {
          name: 'currentPassword',
          type: 'password',
          placeholder: 'Aktuelles Passwort'
        }
      ],
      buttons: [
        {
          text: 'Abbrechen',
          role: 'cancel'
        },
        {
          text: 'Ändern',
          handler: async (data) => {
            const { currentEmail, newEmail, currentPassword } = data;

            const userEmail = await this.supabase.user.then(user => user?.email);

            if (!this.validateEmail(currentEmail)) {
              await this.showAlert('Ungültige Eingabe', 'Bitte gib deine aktuelle E-Mail-Adresse korrekt ein.');
              return false;
            }

            if (currentEmail !== userEmail) {
              await this.showAlert('Fehler', 'Die angegebene aktuelle E-Mail-Adresse stimmt nicht mit deinem Konto überein.');
              return false;
            }

            if (!this.validateEmail(newEmail)) {
              await this.showAlert('Ungültige Eingabe', 'Bitte gib eine gültige neue E-Mail-Adresse ein.');
              return false;
            }

            if (!currentPassword) {
              await this.showAlert('Fehlende Eingabe', 'Bitte gib dein aktuelles Passwort ein.');
              return false;
            }

            await this.updateEmail(newEmail, currentPassword);
            return true;
          }
        }
      ]
    });

    await alert.present();
  }

  /**
   * Öffnet ein Alert zum Ändern des Passworts.
   */
  async openPasswordChangeAlert() {
    const alert = await this.alertController.create({
      header: 'Passwort ändern',
      inputs: [
        {
          name: 'password',
          type: 'password',
          placeholder: 'Neues Passwort',
          attributes: {
            autofocus: true,
            minlength: 6
          }
        },
        {
          name: 'confirmPassword',
          type: 'password',
          placeholder: 'Passwort bestätigen'
        },
        {
          name: 'currentPassword',
          type: 'password',
          placeholder: 'Aktuelles Passwort'
        }
      ],
      buttons: [
        {
          text: 'Abbrechen',
          role: 'cancel'
        },
        {
          text: 'Ändern',
          handler: async (data) => {
            const { password, confirmPassword, currentPassword } = data;

            if (password.length < 6) {
              await this.showAlert('Ungültiges Passwort', 'Das neue Passwort muss mindestens 6 Zeichen lang sein.');
              return false;
            }

            if (password !== confirmPassword) {
              await this.showAlert('Fehler', 'Die Passwörter stimmen nicht überein.');
              return false;
            }

            if (!currentPassword) {
              await this.showAlert('Fehlende Eingabe', 'Bitte gib dein aktuelles Passwort ein.');
              return false;
            }

            if (password === currentPassword) {
              await this.showAlert('Fehler', 'Das neue Passwort darf nicht mit dem aktuellen übereinstimmen.');
              return false;
            }

            await this.updatePassword(password, currentPassword);
            return true;
          }

        }
      ]
    });

    await alert.present();
  }

  /**
   * Prüft, ob eine E-Mail-Adresse ein valides Format hat.
   * @param email Zu überprüfende E-Mail
   */
  validateEmail(email: string): boolean {
    const strictRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return strictRegex.test(email);
  }

  /**
   * Führt die Änderung der E-Mail-Adresse durch.
   * @param newEmail Neue E-Mail
   * @param currentPassword Aktuelles Passwort zur Authentifizierung
   */
  async updateEmail(newEmail: string, currentPassword: string) {
    const loading = await this.loadingController.create();
    await loading.present();

    try {
      const currentEmail = await this.supabase.user.then(u => u?.email);
      if (!currentEmail) {
        console.error('Aktuelle E-Mail nicht gefunden.');
        return;
      }

      await this.supabase.signIn({ email: currentEmail, password: currentPassword });
      await this.supabase.updateEmail(newEmail);

      await this.showAlert('Erfolg', 'Deine E-Mail wurde aktualisiert.');
      await this.getEmail();
    } catch (error: any) {
      const msg = error.message?.toLowerCase().includes('invalid login credentials')
        ? 'Das aktuelle Passwort ist falsch.'
        : error.message;
      await this.showAlert('Fehler', msg);
    } finally {
      await loading.dismiss();
    }
  }

  /**
   * Aktualisiert das Passwort des Nutzers.
   * @param newPassword Neues Passwort
   * @param currentPassword Aktuelles Passwort zur Bestätigung
   */
  async updatePassword(newPassword: string, currentPassword: string) {
    const loading = await this.loadingController.create();
    await loading.present();

    try {
      const currentEmail = await this.supabase.user.then(u => u?.email);
      if (!currentEmail) {
        console.error('Aktuelle E-Mail nicht gefunden.');
        return;
      }

      await this.supabase.signIn({ email: currentEmail, password: currentPassword });
      await this.supabase.updatePassword(newPassword);

      await this.showAlert('Erfolg', 'Dein Passwort wurde aktualisiert.');
    } catch (error: any) {
      const msg = error.message?.toLowerCase().includes('invalid login credentials')
        ? 'Das aktuelle Passwort ist falsch.'
        : error.message;
      await this.showAlert('Fehler', msg);
    } finally {
      await loading.dismiss();
    }
  }

  /**
   * Aktualisiert das Nutzerprofil (inkl. Avatar).
   * @param avatar_url Neue Avatar-URL (optional)
   */
  async updateProfile(avatar_url: string = '') {
    const loading = await this.loadingController.create();
    await loading.present();

    try {
      const updateData = {
        ...this.profile,
        ...(avatar_url && { avatar_url }) // avatar_url nur hinzufügen, wenn nicht leer
      };

      const { error } = await this.supabase.updateProfile(updateData);
      if (error) console.error('Fehler: ', error);

      await this.getProfile();
      await loading.dismiss();
    } catch (error: any) {
      await loading.dismiss();
      await this.showAlert('Es ist ein Fehler aufgetreten', error.message);
    }
  }

  /**
   * Zeigt ein Alert mit benutzerdefiniertem Titel und Text.
   * @param title Titel des Dialogs
   * @param msg Nachrichtentext
   */
  async showAlert(title: string, msg: string) {
    const alert = await this.alertController.create({
      header: title,
      message: msg,
      buttons: ['OK'],
    })
    await alert.present();
  }

  /**
   * Meldet den Benutzer ab und navigiert zur Startseite.
   */
  async signOut() {
    const loading = await this.loadingController.create();
    await loading.present();
    await this.supabase.signOut().then(async () => {
      await loading.dismiss();
    })
    await this.router.navigate(['/'], {replaceUrl: true});
  }

  /**
   * Öffnet das Avatar-Upload-Feld (über AvatarComponent).
   */
  openAvatarUpload() {
    this.avatarComponent.uploadAvatar();
  }
}
