# FL Assistent

Claude hört deinen Track und arbeitet direkt in FL Studio mit.

**[FL-Assistent-Setup.exe herunterladen](https://github.com/jsteiner4000/FL-Assistent/raw/main/FL-Assistent-Setup.exe)** · [Webseite mit Vorführung](https://jsteiner4000.github.io/FL-Assistent/)

Version 0.1, ganz frisch und noch kaum getestet. Speichere dein Projekt, bevor du Claude etwas ändern lässt.

## Was du brauchst

Windows 10 oder 11, FL Studio 2025 und die Claude-App mit eigenem Abo.

## Einrichten

1. Starte FL Studio einmal, falls es neu ist, und schließ es wieder.
2. Öffne `FL-Assistent-Setup.exe`. Das Setup ist nicht signiert. Warnt Windows, klick auf *Weitere Informationen* und dann auf *Trotzdem ausführen*.
3. Folge den vier Schritten in der App: loopMIDI, FL Studio, Claude, Test.

loopMIDI ist ein kleines Programm von Tobias Erichsen, privat kostenlos. Die App holt es mit deiner Zustimmung direkt vom Hersteller. Deine alten MIDI-Einstellungen sichert sie, bevor sie etwas ändert.

## Benutzen

Öffne dein Projekt in FL Studio, öffne Claude und schreib, was du willst:

- „Hör dir meinen Drop an. Was fehlt?“
- „Vergleich meinen Mix mit meiner Referenz.“
- „Mach die Bassline etwas dunkler.“

Claude kann keine Plugins einsetzen, keine Clips verschieben und nicht exportieren. Dafür sagt es dir die Klicks. Noten von Claude holst du im Piano Roll über *Tools > Scripting > ComposeWithLLM*.

Was Claude dabei misst und liest, geht an Claude, sonst nirgendwohin. Die App selbst sammelt nichts.

## Wenn etwas hakt

Öffne „FL Assistent“ im Startmenü. Die App zeigt die Stelle und repariert sie per Klick.

## Entfernen

Windows-Einstellungen, *Apps*, *FL Assistent*. In Claude entfernst du die Erweiterung unter *Einstellungen > Erweiterungen*. Die Sicherung deiner MIDI-Einstellungen liegt in *Dokumente\fl-studio-mcp\backup*.

## Rechte

Kein Open Source. Der Quellcode ist nicht veröffentlicht, alle Rechte vorbehalten. Ein eigenständiges Projekt, nicht von Image-Line oder Anthropic.

Die Lizenztexte der fremden Bausteine liegen nach der Installation als `Lizenzen.txt` im Programmordner.
