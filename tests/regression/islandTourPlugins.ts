import { DEFAULT_CENTERED_CLOCK_SETTINGS } from "../../src/features/centered-clock/model.ts";
import { CENTERED_CLOCK_KEY } from "../../src/features/centered-clock/storage.ts";

/** Every market plugin installed and on, tabs in the default order. */
export function installTourPlugins() {
  const plugins = ["cursor", "kimiCode", "zcode", "hermes"];
  if (new URLSearchParams(location.search).has("centeredClock")) {
    plugins.push("clockWeather", "centeredClock");
    localStorage.setItem("fly-island-clock-weather", JSON.stringify({ showClock: true, showWeather: false, location: null }));
    localStorage.setItem(CENTERED_CLOCK_KEY, JSON.stringify({ ...DEFAULT_CENTERED_CLOCK_SETTINGS, showDate: true }));
  }
  localStorage.setItem("fly-island-native-plugins", JSON.stringify(plugins));
}
