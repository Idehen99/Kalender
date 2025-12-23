import { Component, ViewChild } from '@angular/core';
import { ViewWillLeave } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonInput,
  IonItem,
  IonNote,
  ToastController
} from '@ionic/angular/standalone';
import { Router } from "@angular/router";
import { LoadingController } from "@ionic/angular";
import { AuthService } from "../../services/auth.service";

/**
 * Die LoginPage ermöglicht Nutzern das Einloggen per E-Mail und Passwort.
 * Bei erfolgreichem Login wird der Benutzer zur Startseite weitergeleitet.
 */
@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonItem,
    IonInput,
    IonNote,
    IonButton
  ]
})
export class LoginPage implements ViewWillLeave {

  /**
   * Das Login-Formular mit Feldern für E-Mail und Passwort.
   */
  loginForm: FormGroup;

  /**
   * Gibt an, ob ein Loginfehler aufgetreten ist (z.B. ungültige Zugangsdaten).
   */
  loginError = false;

  /**
   * Referenz auf das E-Mail-Eingabefeld, um z.B. Fokus zu setzen.
   */
  @ViewChild('emailInput')
  protected emailInput: IonInput | undefined;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private loadingController: LoadingController,
    private authService: AuthService,
    private toastController: ToastController
  ) {
    // Initialisiert das Login-Formular mit Validierungen
    this.loginForm = this.fb.group({
      email: ['', [Validators.required]],
      password: ['', Validators.required],
    });

    // Setzt bei Betreten der Seite den Fokus auf das E-Mail-Feld
    this.onViewDidEnter();
  }

  /**
   * Wird aufgerufen, wenn die Seite verlassen wird – setzt das Formular zurück.
   */
  ionViewWillLeave() {
    this.loginForm.reset();
  }

  /**
   * Führt den Login-Vorgang durch.
   * Zeigt bei Erfolg eine Toast-Nachricht und navigiert zur Startseite.
   */
  async onLogin() {
    this.loginError = false;

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.loginError = true;
      return;
    }

    const loading = await this.loadingController.create();
    await loading.present();

    this.authService.signIn(this.loginForm.getRawValue())
      .then(async () => {
        await loading.dismiss();
        await this.showSuccessToast();
        await this.router.navigate(['/']);
      })
      .catch(async () => {
        await loading.dismiss();
        this.loginError = true;
      });
  }

  /**
   * Zeigt nach erfolgreichem Login eine Erfolgsmeldung per Toast.
   */
  async showSuccessToast() {
    const toast = await this.toastController.create({
      message: 'Erfolgreich eingeloggt!',
      duration: 2000,
      position: 'top',
      color: 'success',
      cssClass: 'success-toast'
    });
    await toast.present();
  }

  /**
   * Wird beim Betreten der Seite aufgerufen und setzt den Fokus auf das E-Mail-Feld.
   */
  onViewDidEnter() {
    if (this.emailInput) {
      this.emailInput.setFocus();
    }
  }

  /**
   * Öffnet die "Passwort vergessen"-Funktionalität (noch nicht implementiert).
   */
  onForgotPassword() {
    // TODO: Passwort-Vergessen-Logik
  }

  /**
   * Navigiert zur Registrierungsseite.
   */
  onRegister() {
    this.router.navigate(['/register']);
  }
}
