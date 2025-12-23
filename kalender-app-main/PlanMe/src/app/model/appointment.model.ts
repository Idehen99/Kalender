/**
 * Repräsentiert einen einzelnen Kalendereintrag.
 */
export class Appointment {
  /**
   * Erlaubt den Zugriff auf beliebige zusätzliche Eigenschaften.
   */
  [id: string]: any;

  /**
   * Eindeutige ID des Termins.
   */
  public id: number;

  /**
   * Startdatum bzw. Startzeit des Termins.
   */
  public date: Date;

  /**
   * Titel oder Betreff des Termins.
   */
  public title: string;

  /**
   * Ort, an dem der Termin stattfindet.
   */
  public location: string;

  /**
   * Erinnerungszeit in Minuten vor dem Termin.
   */
  public reminder: number;

  /**
   * Zusätzliche Notizen oder Beschreibung.
   */
  public note: string;

  /**
   * Farbe zur visuellen Darstellung des Termins.
   */
  public colour: string;

  /**
   * ID des Benutzers, dem der Termin gehört.
   */
  public user_id: string;

  /**
   * Gibt an, ob der Termin ganztägig ist.
   */
  public all_day: boolean;

  /**
   * Enddatum bzw. Endzeit des Termins.
   */
  public end_date: Date;

  /**
   * Zugehöriger Kalender des Termins.
   */
  public calendar_id: string;

  /**
   * Erstellt ein neues Appointment-Objekt.
   *
   * @param id - Eindeutige ID des Termins
   * @param date - Startdatum/-zeit
   * @param title - Titel des Termins
   * @param location - Veranstaltungsort
   * @param reminder - Erinnerungszeit in Minuten
   * @param note - Notiztext
   * @param colour - Farbcode zur Darstellung
   * @param user_id - ID des zugehörigen Benutzers
   * @param all_day - Ganztägiger Termin?
   * @param end_date - Endzeitpunkt
   * @param calendar_id - Zugehöriger Kalender
   */
  constructor(
    id: number,
    date: Date,
    title: string,
    location: string,
    reminder: number,
    note: string,
    colour: string,
    user_id: string,
    all_day: boolean,
    end_date: Date,
    calendar_id: string
  ) {
    this.id = id;
    this.date = date;
    this.title = title;
    this.location = location;
    this.reminder = reminder;
    this.note = note;
    this.colour = colour;
    this.user_id = user_id;
    this.all_day = all_day;
    this.end_date = end_date;
    this.calendar_id = calendar_id;
  }
}
