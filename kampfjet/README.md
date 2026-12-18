# Kampfjet

Stilisierter Kampfjet im Tarnkappen-Stil als Raster-Steckmodell, in steigender Kurvenlage auf einem Ständer. Optional mit zwei Lenkwaffen an Pylonen.

![Ansicht](bilder/ansicht.png)

## Daten

- Material: 2 mm Pappelsperrholz, Raster 8 mm
- Länge ca. 312 mm, Spannweite ca. 200 mm, Höhe auf dem Ständer ca. 173 mm
- Teile: 36 Spanten (F…), 33 Rippen (R0, Rp…/Rm…; a/b = zwei Teilstücke derselben Rippenreihe), Ständer S1–S3, Prüfkamm
- Optional: F196-PYLON, LW-A-L/R, LW-B-L/R (Lenkwaffen)
- Alles passt auf 2 Platten 400 × 300 mm: [Platte 1](svg_platten/Platte_1.svg), [Platte 2](svg_platten/Platte_2.svg)

![Plattenanordnung](bilder/plattenlayout.png)

## Zusammenbau

- **Spanten** (F + Position in mm ab Nase) haben die Schlitze von oben, **Rippen** (R0 = Mitte, Rp = rechts, Rm = links, Zahl = Abstand in mm) von unten.
- Spanten der Reihe nach aufstellen, dann die Rippen von oben aufstecken: zuerst R0, danach paarweise nach aussen (Rp8/Rm8, Rp16/Rm16, …).
- F180 trägt das Bein des Ständers: Bein in den Fuss S1 stecken, S2 und S3 quer in S1.
- **Mit Lenkwaffen:** F196-PYLON statt F196 verwenden. LW-A (senkrecht) und LW-B (waagrecht) über Kreuz stecken und mit der Lasche von unten in den Pylon schieben.

![Bauplan](bilder/bauplan.png)

## Dateien

- `svg_platten/` – Laserplatten, `svg_bausatz/` + `svg_optional_lenkwaffen/` – Einzelteile
- `dxf_bausatz/` + `dxf_optional_lenkwaffen/` – Quellteile
- `cad/Raster-Jet.scd` – SolidCraft-Modell (komplett mit Ständer und Lenkwaffen)
- `jet_raster.ts` – Generator-Skript für SolidCraft (Form, Raster, Ständer, Lenkwaffen als Parameter)
