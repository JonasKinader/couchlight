/* Einstellungen. Ohne Koordinaten bleibt das Wetter aus, und die App geht nie ins Internet. */
window.CONFIG = {
  language: 'de',           // Sprache der Oberfläche / interface language: 'de' = Deutsch, 'en' = English
  place: null,              // Ort fürs Wetter, z. B. {name: 'Berlin', lat: 52.52, lon: 13.41}. null = kein Wetter, Sonnenstand ungefähr für Süddeutschland
  first: ['tv', 'netflix', 'primevideo', 'crunchyroll', 'disney+', 'youtube', 'ardmediathek', 'zdf', 'spotify', 'appletv', 'joyn', 'rtl+', 'arte'], // diese Apps stehen anfangs vorn, in dieser Reihenfolge (Kleinbuchstaben, ohne Leerzeichen)
  select: 'netflix',        // diese App ist beim Start ausgewählt
  background: 'winter',     // Hintergrund, solange auf dem TV keiner gewählt ist ('winter' = lebendig, 'auto' = Bergsee nach Uhrzeit)
  tv: '',                   // App-ID, die die Kachel TV öffnet, '' = normales Fernsehen
  music: 'musik.m4a',       // leise Musik auf der Startseite, '' = keine
  homeTone: 'an',           // Home-Taste am Tastenton erkennen: 'an' = zurück hierher, 'messen' = nur mitschreiben, '' = aus
  hidden: [],               // App-Namen, die nicht erscheinen sollen
  photos: []                // eigene Hintergrundbilder, z. B. {name: 'Urlaub', file: 'bilder/urlaub.jpg'}, am besten 1920 x 1080
};
