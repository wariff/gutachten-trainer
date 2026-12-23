# Claude-Plugin über MCP anbinden

Der MCP-Server läuft als Route der Web-App: `https://<deine-domain>/api/mcp` (Streamable HTTP, JSON-Antworten, ohne Sessions).

1. In der Web-App unter **Einstellungen → Claude-Plugin verbinden** einen Schlüssel erzeugen (`gt_…`). Er wird nur einmal angezeigt.
2. Im Plugin (`gutachten-trainer` v0.2) den Server eintragen, z. B. in `.mcp.json`:

```json
{
  "mcpServers": {
    "gutachten-trainer": {
      "type": "http",
      "url": "https://<deine-domain>/api/mcp",
      "headers": { "Authorization": "Bearer ${GUTACHTEN_TRAINER_KEY}" }
    }
  }
}
```

## Werkzeuge

| Werkzeug | Zweck |
|---|---|
| `faelle_auflisten` | Bibliotheksfälle, optional nach Rechtsgebiet |
| `fall_lesen` | Sachverhalt und Fallfrage |
| `abgabe_einreichen` | Gliederung + Text → Punktespanne, Fehlerursachen, Tutor-Feedback, `abgabe_id` |
| `tutor_fragen` | Rückfrage an den Tutor (keine Lösung) |
| `lernstand_abrufen` | Beherrschung je Konzept, Fehlermuster, empfohlener Fall |
| `musterloesung_abrufen` | Musterlösung – nur Bibliotheksfälle und nur nach eigener Abgabe |

Später (Phase „Plugin + Abo“): Schlüssel nur mit aktivem Stripe-Abo ausgeben.
