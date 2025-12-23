# EMA-Projekt: Kalendar-App

**Kurs:** CS2018 Entwicklung mobiler Applikationen SS25  
**Gruppenmitglieder:** Bastian Röth, Berre Nur Celik, Idehen Idahor, Jasmin Sandhu, Sümeyye Aysel

Dieses Projekt wurde im Rahmen der Prüfungsleistung entwickelt und erfüllt umfangreiche Anforderungen für eine Kalendar-App.

---

##  **Dokumentation**
-  Api-Dokumentation: Um die Api zu generieren geben sie npx compodoc -p tsconfig.app.json -d documentation -s in die Konsole ein
- [Software-Dokumentation](https://git.thm.de/ema-praktikum/ss2025/kalender-app/-/wikis/Einleitung)


---

##  **Features**
### 1. **CRUD-Funktionalität**
- Erstellung, Bearbeitung und Löschung eigener Termine.
- Ein Termin umfasst:
  - Name
  - Start Datum
  - End Datum
  - Ganztägig
  - Ort des Termins
  - Erinnerung an den Termin in
  - Notiz
  - Farbe

### 2. **Terminplan**
- Es können alle Termine in einem Terminplan aufgelistet werden.

### 3. **Ansicht Wechsel**
- Man kann für die Termine 5 verschiedene Ansichten auswählen:
  - Jahr
  - Monat
  - Woche
  - Tag
  - Terminplan

### 4. **Erinnerungen**
- Man kann im Termin eine Erinnerungs Zeit festlegen.
- Über eine Pop-up Nachricht wird man dann über den bevorstehenden Termin informiert.

### 5. **Filterfunktion**
- Man kann nach verschiedenen Terminen Suchen und dabei nach dem Zeitraum oder der Kalendarfarbe filtern.

### 6. **Verschiedene Kalendar**
- Man kann neue Kalendar anlegen aus einem Namen und einer Farbe.
- Termine können einem Kalendar zugewiesen werden.
- Man kann Kalendar ein und ausblenden um nur die Termine des jeweiligen Kalendar anzuzeigen.

### 7. **Sharing Funktion**
- Es gibt die Möglichkeit Kalendar zu teilen.
- Dadurch können mehrere Personen am selben Kalendar Termine erstellen und einsehen.

### 8. **Benutzerregistrierung und Anmeldung**
- Speicherung der Kontodaten auf einem Backend.


---

##  **Technologien und Anforderungen**

Das Projekt basiert auf den folgenden Technologien und Konzepten:
1. **Angular mit Ionic** als Framework für plattformübergreifende Entwicklung.
2. **Supabase** als Backend und Datenbankdienst.
3. **Autorisierung und Rechteverwaltung**, um Benutzerdaten zu schützen und Zugriffsrechte zu regeln. Dafür werden RLS Policys verwendet.

---

##  **Installation und Ausführung**

Führen Sie die folgenden Schritte aus, um die Anwendung lokal zu starten:

1. **Repository klonen**:
   ```bash
   git clone https://git.thm.de/ema-praktikum/ss2025/kalender-app

2. **Navigieren in den Ordner**:
   ```bash
   cd .\PlanMe\

3. **Abhängigkeiten installieren:**:
   ```bash
   npm install

4. **App Starten**:
   ```bash
   ionic serve
