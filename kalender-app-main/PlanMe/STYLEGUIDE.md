# 🧭 Style Guide für Angular & Ionic App-Entwicklung

## 🔧 Allgemeine Prinzipien

- **KISS** (Keep It Simple, Stupid)
- **DRY** (Don't Repeat Yourself)
- **Separation of Concerns**: Klare Trennung von Logik, Template und Styles
- **Responsive by Default** (Ionic ist Mobile-First)
- **Vermeide Overengineering**

---

## 📁 Projektstruktur (Beispiel)
src/\
│\
├── app/\
│   ├── guards/           	# Singleton-Services, Guards, Interceptors\
│   │   └── start-redirect.guard\
│   ├── model/
│   │   ├── appointment.model.ts\
│   │   └── calendar.model.ts\
│   ├── pages/          	# Feature-Module (jede Seite als Modul)\
│   │   └── day/\
│   │   	├── day.page.html\
│   │   	├── day.page.scss\
│   │   	└── day.page.ts\
│   │   └── edit/\
│   │   	├── edit.page.html\
│   │   	├── edit.page.scss\
│   │   	└── edit.page.ts\
│   │   └── login/\
│   │   	├── login.page.html\
│   │   	├── login.page.scss\
│   │   	└── login.page.ts\
│   │   └── month/\
│   │   	├── month.page.html\
│   │   	├── month.page.scss\
│   │   	└── month.page.ts\
│   │   └── monthly-detail/\
│   │   	├── day.page.html\
│   │   	├── day.page.scss\
│   │   	└── day.page.ts\
│   │   └── profile/\
│   │   	├── profile.page.html\
│   │   	├── profile.page.scss\
│   │   	└── profile.page.ts\
│   │   └── register/\
│   │   	├── register.page.html\
│   │   	├── register.page.scss\
│   │   	└── register.page.ts\
│   │   └── schedule/\
│   │   	├── schedule.page.html\
│   │   	├── schedule.page.scss\
│   │   	└── schedule.page.ts\
│   │   └── week/\
│   │   	├── week.page.html\
│   │   	├── week.page.scss\
│   │   	└── week.page.ts\
│   │   └── year/\
│   │   	├── year.page.html\
│   │   	├── year.page.scss\
│   │   	└── year.page.ts\
│   ├── services/\
│   │   ├── appointment.service.ts/\
│   │   ├── auth.service.ts/\
│   │   ├── calendar.service.ts/\
│   │   └── notification.service.ts/\
│   ├── shared/         	# Wiederverwendbare Komponenten, Pipes, Direktiven\
│   │   └── add-button/\
│   │   	├── add-button.component.html\
│   │   	├── add-button.component.scss\
│   │   	└── add-button.component.ts\
│   │   └── avatar/\
│   │   	├── avatar.component.html\
│   │   	├── avatar.component.scss\
│   │   	└── avatar.component.ts\
│   │   └── date-navigation/\
│   │   	├── date-navigation.component.html\
│   │   	├── date-navigation.component.scss\
│   │   	└── date-navigation.component.ts\
│   │   └── date-picker-modal/\
│   │   	└── date-picker-modal.component.ts\
│   │   └── nav-bar/\
│   │   	├── nav-bar.component.html\
│   │   	├── nav-bar.component.scss\
│   │   	└── nav-bar.component.ts\
│   │   └── search-button/\
│   │   	├── search-button.component.html\
│   │   	├── search-button.component.scss\
│   │   	└── search-button.component.ts\
│   │   └── search-modal/\
│   │   	├── search-modal.component.html\
│   │   	├── search-modal.component.scss\
│   │   	└── search-modal.component.ts\
│   │   └── today-button/\
│   │   	├── today-button.component.html\
│   │   	├── today-button.component.scss\
│   │   	└── today-button.component.ts\
│   ├── app.component.html\
│   ├── app.component.scss\
│   ├── app.component.ts\
│   └── app.routes.ts\
│\
├── assets/\
├── environments/\
├── theme/\              	# Ionic Styles (variables.scss)\
├── global.scss\
├── index.html\
├── main.ts\
├── polyfill.ts\
├── test.ts\
└── zone-flags.ts\

---

## 📦 Modularisierung

- **Lazy Loading** mit `loadChildren` in `app-routing.module.ts`
- Feature-basiert modulieren
- Verwende `CoreModule` und `SharedModule` nach Angular-Best-Practice

---

## 📛 Namenskonventionen

| Art         	| Konvention                         	| Beispiel              	|
|------------------|-----------------------------------------|---------------------------|
| Dateien      	| kebab-case                         	| `login.page.ts`       	|
| Komponenten  	| PascalCase + Suffix `Component`    	| `LoginComponent`      	|
| Services     	| PascalCase + Suffix `Service`      	| `AuthService`         	|
| Direktiven   	| PascalCase + Suffix `Directive`    	| `AutoFocusDirective`  	|
| Pipes        	| PascalCase + Suffix `Pipe`         	| `CapitalizePipe`      	|
| Variablen    	| camelCase                          	| `isLoading`, `userList`   |
| CSS-Klassen  	| BEM (Block__Element--Modifier)     	| `btn__icon--active`   	|

---

## 🧩 Komponenten

- Dumb Components: Präsentationslogik via `@Input` / `@Output`
- Smart Components: Kommunikation mit Services
- `@ViewChild` nur bei Bedarf
- Template-Logik auf ein Minimum beschränken

---

## 🎨 Styles & CSS mit Ionic

- Nutze Ionic Variablen (`--ion-color-primary`) in `variables.scss`
- Vermeide Inline-Styles
- Verwende SCSS-Funktionen (`map-get`, `mixins`)
- Shadow DOM: Nutze `:host`, `:host-context`

---

## 🔐 Security Best Practices

- Vermeide `innerHTML` (XSS-Risiko)
- Verwende `DomSanitizer` nur gezielt
- Auth Guards für geschützte Routen
- Eingaben immer validieren (Template + Reactive)

---

## 🔄 State Management

| Szenario         	| Lösung                	|
|----------------------|---------------------------|
| Kleine App       	| Service mit `BehaviorSubject` |
| Komplexere App   	| NgRx, NGXS oder Akita 	|
| Persistenter Storage | `Capacitor Storage API`   |

---

## ✅ Testing

- **Unit Tests**: Jasmine/Karma
- **E2E Tests**: Cypress oder Playwright
- `TestBed.configureTestingModule()` verwenden
- Ziel: 80%+ Coverage

---

## 🧰 Tools & Erweiterungen

| Tool               	| Zweck                     	|
|------------------------|-------------------------------|
| ESLint + Prettier  	| Codequalität & Formatierung   |
| Husky + lint-staged	| Git Hooks                 	|
| Angular CLI        	| Konsistenz & Generierung  	|
| Ionic CLI          	| App-Management, Dev-Server	|
| Commitizen         	| Semantische Commits       	|

---

## 🧪 Beispiel: Login-Komponente

```ts
@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss']
})
export class LoginPage {
  loginForm = this.fb.group({
	email: ['', [Validators.required, Validators.email]],
	password: ['', Validators.required]
  });

  constructor(private fb: FormBuilder, private authService: AuthService) {}

  onSubmit() {
	if (this.loginForm.valid) {
  	this.authService.login(this.loginForm.value).subscribe();
	}
  }
}
