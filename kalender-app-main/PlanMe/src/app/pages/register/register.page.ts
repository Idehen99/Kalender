import {Component, ViewChild} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  NonNullableFormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
  ValidationErrors, FormControl, AbstractControl
} from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonInput,
  IonItem,
  IonNote,
} from '@ionic/angular/standalone';
import {Router} from "@angular/router";
import {AuthService} from "../../services/auth.service";
import {AlertController, LoadingController} from "@ionic/angular";

/**
 * Seite zur Registrierung neuer Benutzer.
 * Bietet Formularvalidierung und Kommunikation mit dem AuthService zur Erstellung eines neuen Accounts.
 */
@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule, FormsModule, ReactiveFormsModule, IonItem, IonInput, IonNote, IonButton]
})
export class RegisterPage {

  /**
   * Registrierungsformular mit E-Mail, Passwort und Passwortbestätigung.
   */
  registerForm!: FormGroup<{
    email: FormControl<string>;
    password: FormControl<string>;
    confirmPassword: FormControl<string>;
  }>;

  /**
   * Flag, ob das Formular schon abgeschickt wurde (für Validierung).
   */
  submitted = false;

  /**
   * ViewChild-Referenz zum E-Mail-Input-Feld (für automatischen Fokus).
   */
  @ViewChild('emailInput')
  protected emailInput: IonInput | undefined;

  constructor(
    private fb: NonNullableFormBuilder,
    private authService: AuthService,
    private loadingController: LoadingController,
    private alertController: AlertController,
    private router: Router,
  ) {
    // Formularinitialisierung mit Validierungen
    this.registerForm = this.fb.group(
      {
        email: this.fb.control('', [Validators.required, this.emailValidator]),
        password: this.fb.control('', [Validators.required, Validators.minLength(6)]),
        confirmPassword: this.fb.control('', Validators.required),
      },
      { validators: (form) => this.passwordMatchValidator(form as FormGroup) }
    );
    this.onViewDidEnter();
  }

  /**
   * Validator für strikte E-Mail-Syntaxprüfung.
   * @param control Eingabefeld (FormControl)
   * @returns Fehlerobjekt oder null
   */
  emailValidator(control: AbstractControl): ValidationErrors | null {
    const email = control.value;
    const strictRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return strictRegex.test(email) ? null : { strictEmail: true };
  }

  /**
   * Validator zur Prüfung, ob Passwort und Bestätigung übereinstimmen.
   * @param form Das gesamte Formular
   * @returns Fehlerobjekt oder null
   */
  passwordMatchValidator(form: FormGroup): ValidationErrors | null {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  /**
   * Getter für den vereinfachten Zugriff auf FormControls.
   */
  get f() {
    return this.registerForm.controls;
  }

  /**
   * Wird beim Absenden des Formulars aufgerufen.
   * Führt Registrierung durch und zeigt ggf. eine Erfolgsmeldung.
   */
  async onSubmit() {
    this.submitted = true;
    if (this.registerForm.invalid) {
      return;
    }

    const loading = await this.loadingController.create();
    await loading.present();

    this.authService.signUp(this.registerForm.getRawValue())
      .then(async () => {
        await loading.dismiss();
        await this.showAlert('Erfolgreich registriert', '');
        await this.router.navigate(['/']);
      })
      .catch(async () => {
        await loading.dismiss();
        await this.showAlert('Registrieren fehlgeschlagen', 'Es existiert bereits ein Benutzer mit dieser Email Adresse.');
      });
  }

  /**
   * Zeigt ein Alert mit benutzerdefiniertem Titel und Text.
   * @param title Titelzeile
   * @param msg Nachrichtentext
   */
  async showAlert(title: string, msg: string) {
    const alert = await this.alertController.create({
      header: title,
      message: msg,
      buttons: ['OK'],
    });
    await alert.present();
  }

  /**
   * Setzt den Fokus beim Eintritt auf das E-Mail-Feld.
   */
  onViewDidEnter() {
    if (this.emailInput) {
      this.emailInput.setFocus();
    }
  }

  /**
   * Navigiert zur Login-Seite.
   */
  onLogin() {
    this.router.navigate(['/login']);
  }
}
