import { Component, OnInit, ViewChild } from '@angular/core';
import { AlertController } from '@ionic/angular';
import {ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive} from '@angular/router';
import {
  IonApp,
  IonSplitPane,
  IonMenu,
  IonContent,
  IonList,
  IonListHeader,
  IonMenuToggle,
  IonItem,
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonRouterLink,
  IonButton,
  IonInput,
  IonHeader,
  IonGrid,
  IonRow,
  IonCol,
  IonButtons,
  IonItemSliding, IonItemOption, IonItemOptions, IonModal,
  IonToolbar,
  IonTitle, IonText
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  mailOutline,
  mailSharp,
  paperPlaneOutline,
  paperPlaneSharp,
  heartOutline,
  heartSharp,
  archiveOutline,
  archiveSharp,
  trashOutline,
  trashSharp,
  warningOutline,
  warningSharp,
  bookmarkOutline,
  bookmarkSharp,
  person,
  calendarSharp,
  calendarOutline,
  chevronForwardOutline,
  chevronBackOutline,
  add,
  calendarNumberOutline,
  calendarNumberSharp,
  arrowBackCircleOutline,
  createOutline,
  addOutline,
  searchOutline,
  readerOutline,
  closeOutline,
  listOutline,
  listSharp,
  ellipse,
  ellipseOutline,
  ellipseSharp,
  addCircleSharp,
  addCircleOutline,
  addCircle,
  keySharp,
  keyOutline,
  key,
  personSharp,
  personOutline,
  personCircleOutline,
  pencil,
  pencilOutline,
  pencilSharp,
  timeSharp,
  timeOutline,
  alarmOutline,
  alarmSharp,
  syncOutline,
  syncSharp,
  notificationsSharp,
  notificationsOutline,
  locationOutline,
  locationSharp,
  lockClosedSharp,
  lockClosedOutline,
  filterSharp,
  filterOutline
} from 'ionicons/icons';
import { AvatarComponent } from "src/app/shared/avatar/avatar.component";
import { AuthService } from "./services/auth.service";
import {filter} from "rxjs";
import { CalendarService } from './services/calendar.service';
import { Calendar } from './model/calendar.model';
import {FormsModule} from "@angular/forms";
import {CommonModule} from "@angular/common";

/**
 * Hauptkomponente der Anwendung.
 * Steuert Navigation, Authentifizierungsstatus und Kalenderverwaltung.
 */
@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: true,
  imports: [
    RouterLink, RouterLinkActive, IonApp, IonSplitPane, IonMenu, IonContent,
    IonList, IonListHeader, IonMenuToggle, IonItem, IonIcon, IonLabel,
    IonRouterLink, IonRouterOutlet, IonButton, IonInput, FormsModule, CommonModule, IonHeader, IonGrid, IonRow, IonCol, IonButtons,
    AvatarComponent, IonItemSliding, IonItemOption, IonItemOptions, IonModal,
    IonToolbar,
    IonTitle, IonText
  ]
})
export class AppComponent implements OnInit {

  /**
   * Referenz auf das Modal zur Erstellung/Bearbeitung eines Kalenders.
   */
  @ViewChild('newCalendarModal', { static: false }) newCalendarModal!: IonModal;

  /**
   * Zeigt an, ob der Benutzer aktuell eingeloggt ist.
   */
  protected isLoggedIn: boolean = false;

  /**
   * URL des Benutzerprofilbildes.
   */
  public userProfileAvatarUrl: string | undefined;

  /**
   * Steuert, ob die Farbauswahl sichtbar ist.
   */
  public colorSelectOpen: boolean = false;

  /**
   * Gibt an, ob ein Kalender geteilt werden soll.
   */
  public isSharedCalendar: boolean = false;

  /**
   * E-Mail-Adresse, mit der der Kalender geteilt werden soll.
   */
  public sharedWithEmail: string = '';

  /**
   * Navigationseinträge im Seitenmenü.
   */
  public appPages = [
    { title: 'Jahr', url: '/year', icon: 'calendar-outline' },
    { title: 'Monat', url: '/month', icon: 'calendar-outline' },
    { title: 'Woche', url: '/week', icon: 'calendar-outline' },
    { title: 'Tag', url: '/day', icon: 'calendar-number-outline' },
    { title: 'Terminplan', url: '/schedule', icon: 'list-outline' }
  ];

  /**
   * Liste aller verfügbaren Kalender.
   */
  public labels: Calendar[] = [];

  /**
   * Aktiver Kalender (per Query-Parameter ausgewählt).
   */
  public activeCalendar: string | null = null;

  /**
   * Der aktuell bearbeitete Kalender.
   */
  public editingCalendar: Calendar | null = null;

  /**
   * Farboptionen zur Kalendererstellung.
   */
  readonly COLOR_OPTIONS = [
    { name: 'Rot',   hex: '#ea4335', value: 'red'    },
    { name: 'Blau',  hex: '#4285f4', value: 'blue'   },
    { name: 'Grün',  hex: '#34a853', value: 'green'  },
    { name: 'Orange',hex: '#ff9900', value: 'orange' },
    { name: 'Lila',  hex: '#800080', value: 'purple' },
    { name: 'Gelb',  hex: '#fbbc04', value: 'yellow' },
    { name: 'Pink',  hex: '#ff69b4', value: 'pink'   },
    { name: 'Gold',  hex: '#ffd700', value: 'gold'   },
    { name: 'Braun', hex: '#a52a2a', value: 'brown'  },
    { name: 'Grau',  hex: '#808080', value: 'grey'   },
    { name: 'Cyan',  hex: '#00ffff', value: 'cyan'   },
    { name: 'Magenta',hex:'#ff00ff', value: 'magenta'},
    { name: 'Schwarz',hex:'#000000', value: 'black'  }
  ];

  /**
   * Name des neuen oder zu bearbeitenden Kalenders.
   */
  public newCalendarName: string = '';

  /**
   * Aktuell ausgewählter Farbwert (HEX).
   */
  public selectedColorHex: string = this.COLOR_OPTIONS[0].hex;

  /**
   * Aktuell ausgewählter Farbwert (intern).
   */
  public selectedColorValue: string = this.COLOR_OPTIONS[0].value;

  constructor(
    private router: Router,
    private authService: AuthService,
    private calendarService: CalendarService,
    private route: ActivatedRoute,
    private alertCtrl: AlertController,
  ) {
    addIcons({ calendarSharp,calendarOutline ,mailOutline, mailSharp, paperPlaneOutline, paperPlaneSharp, heartOutline, heartSharp, archiveOutline, archiveSharp, trashOutline, trashSharp, warningOutline, warningSharp, bookmarkOutline, bookmarkSharp, person, chevronForwardOutline, chevronBackOutline, add, calendarNumberOutline, calendarNumberSharp,arrowBackCircleOutline, createOutline, addOutline, searchOutline, readerOutline, closeOutline,listOutline, listSharp, ellipseSharp, ellipseOutline, addCircle, addCircleOutline, addCircleSharp, key, keyOutline, keySharp, personOutline, personSharp, ellipse, personCircleOutline, pencil, pencilOutline, pencilSharp, timeSharp,
      timeOutline,
      alarmOutline,
      alarmSharp,
      syncOutline,
      syncSharp,
      notificationsSharp,
      notificationsOutline,
      locationOutline,
      locationSharp,
      lockClosedOutline,
      lockClosedSharp,
      filterOutline,
      filterSharp
    });

    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.checkAuthStatus();
        this.updateActiveCalendar();
        this.loadProfileAvatarUrl();
      });

    this.checkAuthStatus();
    this.updateActiveCalendar();
  }

  /**
   * Initialisiert den Componentenstatus nach dem Laden.
   */
  ngOnInit() {
    this.authService.getCurrentUser().subscribe(user => {
      if (user) {
        this.loadProfileAvatarUrl();
      } else {
        this.userProfileAvatarUrl = undefined;
      }
    });
  }

  /**
   * Öffnet das Modal zur Erstellung oder Bearbeitung eines Kalenders.
   * @param cal Optionaler Kalender zur Bearbeitung
   */
  openNewOrEditModal(cal?: Calendar) {
    if (cal) {
      this.editingCalendar    = cal;
      this.newCalendarName    = cal.name;
      this.selectedColorValue = cal.color;
      this.selectedColorHex   = this.COLOR_OPTIONS.find(o => o.value === cal.color)!.hex;
    } else {
      this.editingCalendar    = null;
      this.newCalendarName    = '';
      this.selectedColorValue = this.COLOR_OPTIONS[0].value;
      this.selectedColorHex   = this.COLOR_OPTIONS[0].hex;
    }
    this.colorSelectOpen = false;
    this.newCalendarModal.present();
  }

  /**
   * Lädt das Profilbild des aktuell eingeloggten Nutzers.
   */
  async loadProfileAvatarUrl() {
    this.authService.getCurrentUser().subscribe(async user => {
      if (user) {
        try {
          const {data: profile, error, status} = await this.authService.profile;
          if (error && status !== 406) {
            console.error('Fehler beim Laden des Profilbildes:', error.message);
          }
          if (profile && profile.avatar_url) {
            this.userProfileAvatarUrl = profile.avatar_url;
          } else {
            this.userProfileAvatarUrl = undefined;
          }
        } catch (error: any) {
          console.error('Fehler beim Laden des Profilbildes:', error.message);
          this.userProfileAvatarUrl = undefined;
        }
      }
    });
  }

  /**
   * Prüft, ob ein Nutzer eingeloggt ist und lädt ggf. Kalender.
   */
  private checkAuthStatus() {
    this.authService.getCurrentUser().subscribe(user => {
      const wasLoggedIn = this.isLoggedIn;
      this.isLoggedIn = (user && (user as any).id);

      if (this.isLoggedIn && !wasLoggedIn) {
        this.loadCalendars();
        this.loadProfileAvatarUrl();
      }
      if (!this.isLoggedIn && wasLoggedIn) {
        this.labels = [];
        this.userProfileAvatarUrl = undefined;
      }
    });
  }

  /**
   * Liest den aktuellen Kalender aus der URL (Query-Parameter).
   */
  private updateActiveCalendar() {
    this.activeCalendar = this.route.snapshot.queryParamMap.get('calendar');
  }

  /**
   * Navigiert zum Profil oder Login.
   */
  openProfile() {
    if (this.isLoggedIn) {
      this.router.navigate(['/profile']);
    } else {
      this.router.navigate(['/login']);
    }
  }

  /**
   * Öffnet einen Kalender (durch Navigation mit Query-Param).
   * @param label Kalender-Label oder `null`, um Auswahl zu löschen
   */
  openCalendar(label: { id: string, name: string } | null) {
    const currentUrl = this.router.url.split('?')[0];

    this.router.navigate([currentUrl], {
      queryParams: { calendar: label ? label.name : null },
      queryParamsHandling: 'merge'
    });
  }

  /**
   * Lädt alle Kalender des Benutzers.
   */
  private async loadCalendars() {
    try {
      this.labels = await this.calendarService.loadUserCalendars();
    } catch (err) {
      console.error('Kalender konnten nicht geladen werden:', err);
      this.labels = [];
    }
  }

  /**
   * Bricht das Erstellen eines Kalenders ab und setzt das Formular zurück.
   * Diese Methode wird von `confirmDiscard` (im Alert) aufgerufen.
   */
  cancelCreateForm() {
    this.newCalendarName  = '';
    this.selectedColorHex   = this.COLOR_OPTIONS[0].hex;
    this.selectedColorValue = this.COLOR_OPTIONS[0].value;
    this.isSharedCalendar  = false;
    this.sharedWithEmail   = '';
    this.colorSelectOpen   = false;
    this.newCalendarModal.dismiss();
  }

  /**
   * Erstellt einen neuen Kalender.
   */
  async submitNewCalendar() {
    if (!this.newCalendarName || !this.selectedColorHex) return;

    const id = await this.calendarService.createCalendar(this.newCalendarName,  this.selectedColorValue );
    if (id) {
      this.labels = await this.calendarService.loadUserCalendars();
      this.cancelCreateForm();
    }
  }

  /**
   * Speichert Änderungen oder erstellt einen neuen Kalender.
   */
  async submitCalendar() {
    if (!this.newCalendarName) return;
    this.newCalendarModal.dismiss();
    if (this.editingCalendar) {
      await this.calendarService.updateCalendar(
        this.editingCalendar.id,
        this.newCalendarName,
        this.selectedColorValue
      );
    } else {
      await this.calendarService.createCalendar(
        this.newCalendarName,
        this.selectedColorValue
      );
    }
    this.labels = await this.calendarService.loadUserCalendars();
    this.cancelCreateForm();
  }

  /**
   * Zeigt einen Bestätigungsdialog und löscht einen Kalender.
   * @param cal Der zu löschende Kalender
   */
  async confirmDeleteCalendar(cal: Calendar) {
    const alert = await this.alertCtrl.create({
      header: 'Kalender löschen?',
      message: `Soll "${cal.name}" wirklich gelöscht werden?`,
      buttons: [
        { text: 'Abbrechen', role: 'cancel', handler: () => {} },
        { text: 'Löschen', role: 'destructive', handler: () => true }
      ]
    });
    await alert.present();

    const { role } = await alert.onDidDismiss();
    if (role === 'destructive') {
      await this.calendarService.deleteCalendar(cal.id);
      this.labels = await this.calendarService.loadUserCalendars();
      if (this.router.url.startsWith('/month')) {
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { calendar: null },
          queryParamsHandling: 'merge'
        });
      }
    }
  }

  /**
   * Setzt die ausgewählte Kalenderfarbe.
   * @param option Farbauswahlobjekt
   */
  selectColor(option: { hex: string, value: string, name: string }) {
    this.selectedColorHex   = option.hex;
    this.selectedColorValue = option.value;
    this.colorSelectOpen    = false;
  }

  /**
   * Öffnet das Modal zur Kalendererstellung.
   */
  openNewCalendarModal() {
    this.newCalendarModal.present();
  }

  /**
   * Öffnet den Alert zur Bestätigung des Verwerfens von Änderungen.
   */
  async openDiscardModal() {
    const alert = await this.alertCtrl.create({
      header: 'Änderungen verwerfen?',
      message: 'Möchtest du deine Änderungen wirklich verwerfen?',
      buttons: [
        {
          text: 'Zurück',
          role: 'cancel',
          cssClass: 'alert-button-cancel',
          handler: () => {
          }
        },
        {
          text: 'Verwerfen',
          role: 'destructive',
          cssClass: 'alert-button-confirm',
          handler: () => {
            this.newCalendarModal.dismiss();
            this.cancelCreateForm();
          }
        }
      ]
    });

    await alert.present();
  }
}
