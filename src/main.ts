import './style.css';
import { installEmbedFit } from './ui/embedFit';
import './ui/app';
import { notifyWavedashLoaded } from './ui/wavedash';

installEmbedFit();

// Tell Wavedash the game has rendered so it lifts its loading screen.
// On itch.io and GitHub Pages there is no Wavedash, and this does nothing.
if (typeof requestAnimationFrame === 'function') {
  requestAnimationFrame(() => notifyWavedashLoaded());
} else {
  setTimeout(() => notifyWavedashLoaded(), 0);
}
