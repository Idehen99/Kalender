import {Component, Input} from '@angular/core';
import {IonicModule} from "@ionic/angular";
import {TodayButtonComponent} from "../today-button/today-button.component";
import {SearchButtonComponent} from "../search-button/search-button.component";

/**
 * NavBarComponent
 *
 * Eine einfache Navigationsleiste mit optionalem Symbol sowie eingebetteten Unterkomponenten
 * wie TodayButton und SearchButton.
 *
 * Dient als übergeordnete Container-Komponente für Navigationsaktionen im Kalenderbereich.
 */
@Component({
  selector: 'app-nav-bar',
  templateUrl: './nav-bar.component.html',
  styleUrls: ['./nav-bar.component.scss'],
  standalone: true,
  imports: [
    IonicModule,
    TodayButtonComponent,
    SearchButtonComponent
  ]
})
export class NavBarComponent {

  /**
   * Das Icon, das in der Navigationsleiste angezeigt wird.
   * Standard ist `calendar-outline`.
   */
  @Input() iconName: string = 'calendar-outline';

}
