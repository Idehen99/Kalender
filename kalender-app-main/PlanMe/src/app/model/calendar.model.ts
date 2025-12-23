/**
 * Repräsentiert einen Kalender, der einem Benutzer gehört
 * und optional mit anderen Benutzern geteilt ist.
 */
export class Calendar {
  /**
   * Erlaubt den Zugriff auf beliebige zusätzliche Eigenschaften.
   */
  [id: string]: any;

  /**
   * Eindeutige ID des Kalenders.
   */
  public id: string;

  /**
   * Anzeigename des Kalenders.
   */
  public name: string;

  /**
   * Farbcode zur visuellen Darstellung des Kalenders.
   */
  public color: string;

  /**
   * ID des Benutzers, dem der Kalender gehört.
   */
  public user_id: string;

  /**
   * Liste von Benutzer-IDs, mit denen dieser Kalender geteilt ist (optional).
   */
  public shared_with?: string[];

  /**
   * Erstellt ein neues Kalender-Objekt.
   *
   * @param id - Eindeutige ID des Kalenders
   * @param name - Name des Kalenders
   * @param color - Farbcode
   * @param user_id - ID des Eigentümers
   * @param shared_with - Liste von Benutzer-IDs, mit denen der Kalender geteilt ist
   */
  constructor(
    id: string,
    name: string,
    color: string,
    user_id: string,
    shared_with?: string[]
  ) {
    this.id = id;
    this.name = name;
    this.color = color;
    this.user_id = user_id;
    this.shared_with = shared_with;
  }
}
