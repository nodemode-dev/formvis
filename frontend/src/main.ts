import { hideBrowserMenu } from './ui/browser-menu';
import { bootScale } from './ui/ui-scale';
import { applyPlatform } from './io/android';
import { markNativeMenus } from './ui/native-menu';
import { windowKeyReady } from './io/window-key';
import { startApp } from './app';
import { carryOver } from './io/legacy';
import { keepWindowStorage } from './io/window-storage';
import { useNativeFilePicker } from './io/native-file-picker';
import { startLanguage, startPageTranslator } from './ui/i18n';
import { carryUiZoom } from './ui/prefs';

hideBrowserMenu();
applyPlatform();
markNativeMenus();
bootScale();
void carryUiZoom();

// Data saved before the rename moves across first (settings, brushes, links, recovery), then the app starts.
// The saved interface language's table is loaded before the interface is built, so nothing shows in English first
// (36.32); the page translator then follows every change.
useNativeFilePicker();
void windowKeyReady().then(() => carryOver()).then(() => keepWindowStorage(), () => keepWindowStorage()).finally(() => startLanguage().finally(() => { startApp(); startPageTranslator(); }));
