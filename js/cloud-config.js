// Zugangsdaten des Firebase-Projekts. Alle drei Werte sind öffentlich, geschützt wird über die Regeln in firestore.rules.
// Solange etwas leer ist, bleibt die Anmeldung im Spiel ausgeblendet.
export const CLOUD = {
  apiKey: '',     // Web-API-Schlüssel, beginnt mit AIza
  projectId: '',  // zum Beispiel nachlicht-12345
  clientId: '',   // OAuth-Web-Client, endet auf .apps.googleusercontent.com
};
