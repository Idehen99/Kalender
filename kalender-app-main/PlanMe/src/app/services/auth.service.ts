import { Injectable } from '@angular/core';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

/**
 * Benutzerprofil-Datenstruktur.
 */
export interface Profile {
  full_name: string;
  avatar_url: string;
}

/**
 * Service für Authentifizierung, Benutzerprofile und Supabase-Datenzugriff.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  /**
   * Supabase-Clientinstanz zur Kommunikation mit der Backend-Datenbank.
   */
  private supabase: SupabaseClient;

  /**
   * Repräsentiert den aktuell angemeldeten Benutzer als Observable (oder `false`, falls abgemeldet).
   */
  private currentUser: BehaviorSubject<User | boolean> = new BehaviorSubject(null as unknown as User | boolean);

  /**
   * Initialisiert den Supabase-Client und überwacht Authentifizierungsänderungen.
   */
  constructor() {
    this.supabase = createClient(environment.supabaseUrl, environment.supabaseKey);

    this.supabase.auth.onAuthStateChange((event, sess) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        if (sess) {
          this.currentUser.next(sess.user);
        }
      } else {
        this.currentUser.next(false);
      }
    });

    this.loadUser();
  }

  /**
   * Gibt den aktuellen Benutzer aus der Supabase-Session zurück.
   */
  get user() {
    return this.supabase.auth.getUser().then(({ data }) => data?.user);
  }

  /**
   * Ruft das Benutzerprofil (Name & Avatar) aus der Tabelle `users` ab.
   */
  get profile() {
    return this.user
      .then((user) => user?.id)
      .then((id) =>
        this.supabase.from('users').select(`full_name, avatar_url`).eq('id', id).single()
      );
  }

  /**
   * Aktualisiert das Benutzerprofil in der Tabelle `users`.
   * @param profile - Neues Profil mit `full_name` und `avatar_url`
   */
  async updateProfile(profile: Profile) {
    const user = await this.user;
    const update = {
      ...profile,
      id: user?.id,
      updated_at: new Date(),
    };
    return this.supabase.from('users').upsert(update);
  }

  /**
   * Aktualisiert die E-Mail-Adresse des Benutzers.
   * @param newEmail - Neue E-Mail-Adresse
   */
  async updateEmail(newEmail: string) {
    const { data, error } = await this.supabase.auth.updateUser({ email: newEmail });
    if (error) throw error;
    return data;
  }

  /**
   * Aktualisiert das Benutzerpasswort.
   * @param newPassword - Neues Passwort
   */
  async updatePassword(newPassword: string) {
    const { data, error } = await this.supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return data;
  }

  /**
   * Lädt die aktuelle Benutzersession und aktualisiert den `currentUser`-State.
   */
  async loadUser() {
    if (this.currentUser.value) {
      return;
    }
    const user = await this.supabase.auth.getUser();

    if (user.data.user) {
      this.currentUser.next(user.data.user);
    } else {
      this.currentUser.next(false);
    }
  }

  /**
   * Registriert einen neuen Benutzer bei Supabase.
   * @param credentials - E-Mail und Passwort
   */
  async signUp(credentials: { email: string; password: string }) {
    const { data, error } = await this.supabase.auth.signUp(credentials);

    if (error) {
      throw error;
    }

    const user = data.user;
    if (user) {
      const { error: insertError } = await this.supabase.from('users').insert([
        {
          id: user.id,
          email: user.email,
        },
      ]);

      if (insertError) {
        console.error('Benutzer registrieren fehlgeschlagen:', insertError.message);
      }
    }
  }

  /**
   * Führt eine Anmeldung mit E-Mail und Passwort durch.
   * @param credentials - E-Mail und Passwort
   */
  async signIn(credentials: { email: string; password: string }) {
    const { data, error } = await this.supabase.auth.signInWithPassword(credentials);
    if (error) {
      throw error;
    }
    return data;
  }

  /**
   * Sendet eine E-Mail zum Zurücksetzen des Passworts.
   * @param email - E-Mail-Adresse
   */
  sendPwReset(email: string) {
    return this.supabase.auth.resetPasswordForEmail(email);
  }

  /**
   * Meldet den aktuellen Benutzer ab.
   */
  async signOut() {
    await this.supabase.auth.signOut();
  }

  /**
   * Gibt den aktuellen Benutzer als `Observable<User | boolean>` zurück.
   * @returns Observable mit Benutzer oder `false`
   */
  getCurrentUser(): Observable<User | boolean> {
    if (this.currentUser.value === null) {
      this.loadUser();
    }
    return this.currentUser.asObservable();
  }

  /**
   * Gibt die aktuelle Session zurück.
   */
  getSession() {
    return this.supabase.auth.getSession();
  }

  /**
   * Gibt die ID des aktuellen Benutzers zurück, oder `null`, falls nicht angemeldet.
   */
  getCurrentUserId(): string | null {
    this.loadUser();
    if (this.currentUser.value) {
      return (this.currentUser.value as User).id;
    } else {
      return null;
    }
  }

  /**
   * Setzt eine bestehende Session mit Tokens.
   * @param access_token - Zugriffstoken
   * @param refresh_token - Aktualisierungstoken
   */
  async setSession(access_token: string, refresh_token: string) {
    return this.supabase.auth.setSession({ access_token, refresh_token });
  }

  /**
   * Lädt ein Avatar-Bild aus dem Supabase Storage.
   * @param path - Pfad zur Bilddatei
   */
  downLoadImage(path: string) {
    return this.supabase.storage.from('avatars').download(path);
  }

  /**
   * Lädt ein neues Avatar-Bild in den Supabase Storage hoch.
   * @param filePath - Zielpfad im Storage
   * @param file - Bilddatei
   */
  uploadAvatar(filePath: string, file: File) {
    return this.supabase.storage.from('avatars').upload(filePath, file, {
      upsert: true,
    });
  }

  /**
   * Fügt einen neuen Termin in die `Terminplan`-Tabelle ein.
   * @param termin - Terminobjekt
   */
  async addTermin(termin: any) {
    const { data, error } = await this.supabase.from('Terminplan').insert([termin]);
    if (error) throw error;
    return data;
  }

  /**
   * Ruft alle Termine des aktuellen Benutzers ab.
   * @returns Liste von Terminen
   */
  async getAppointments() {
    const user = await this.user;
    if (!user) {
      return [];
    }
    const { data, error } = await this.supabase
      .from('Terminplan')
      .select('*')
      .eq('user_id', user.id);
    if (error) {
      console.error('Fehler beim Abrufen der Termine:', error.message);
      throw error;
    }
    return data;
  }

  /**
   * Gibt den Supabase-Client zur externen Verwendung frei.
   */
  public get client(): SupabaseClient {
    return this.supabase;
  }

  /**
   * Ruft alle Kalender ab, die dem Benutzer gehören oder mit ihm geteilt sind.
   */
  async getCalendars(): Promise<any[]> {
    const userId = (await this.getSession()).data.session?.user?.id;

    const { data, error } = await this.supabase
      .from('calendar')
      .select('*')
      .or(`user_id.eq.${userId},shared_with.cs.{${userId}}`);

    if (error) {
      console.error('Fehler beim Laden der Kalender:', error);
      return [];
    }

    return data;
  }

  /**
   * Erstellt einen neuen Kalender mit Name und Farbe.
   * @param name - Kalendername
   * @param color - Farbcode
   * @returns Die ID des erstellten Kalenders oder `null` bei Fehler
   */
  async addCalendar(name: string, color: string): Promise<string | null> {
    const userId = (await this.getSession()).data.session?.user?.id;

    const { data, error } = await this.supabase
      .from('calendar')
      .insert({ name, color, user_id: userId })
      .select('id')
      .maybeSingle();

    if (error) {
      console.error('Fehler beim Erstellen des Kalenders:', error);
      return null;
    }

    return data?.id ?? null;
  }

  /**
   * Sucht nach einem Kalender anhand des Namens
   * @param name - Kalendername
   * @returns Den Kalender
   */
  async findCalendarByName(name: string): Promise<any | null> {
    const userId = (await this.getSession()).data.session?.user?.id;

    const { data, error } = await this.supabase
      .from('calendar')
      .select('id')
      .eq('name', name)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('Fehler beim Suchen nach dem Kalender:', error);
      return null;
    }
    return data;
  }
}
