# Raumschiff

Sternenkreuzer mit grosser Untertasse, langem Rumpf und zwei Antriebsgondeln an schrägen Streben, als Raster-Steckmodell. Das Schiff steht leicht steigend und in Kurvenlage auf einem Ständer.

![Ansicht](bilder/ansicht.png)

## Daten

- Material: 2 mm Pappelsperrholz, Raster 8 mm
- Länge ca. 315 mm, Breite ca. 208 mm, Höhe auf dem Ständer ca. 164 mm
- 101 Teile:
  - 43 Spanten (F…)
  - 25 Rippen (R0, Rp…/Rm…)
  - Gondeln: je 12 Spanten (NL…/NR…) und 3 Rippen (NL1–3/NR1–3)
  - Ständer S1–S3
  - dazu ein Prüfkamm
- Alles passt auf 3 Platten 400 × 300 mm: [Platte 1](svg_platten/Platte_1.svg), [Platte 2](svg_platten/Platte_2.svg), [Platte 3](svg_platten/Platte_3.svg)

![Plattenanordnung](bilder/plattenlayout.png)

## Teile

- **Spanten F + Zahl:** Position in mm ab der Spitze der Untertasse.
  - F005–F157 bilden die Untertasse, F129–F305 den Hals und den Rumpf.
- **Rippen:** R0 ist die Mitte, Rp liegt rechts, Rm links. Die Zahl ist der Abstand in mm.
  - R0, Rp/Rm8 und Rp/Rm16 laufen von der Untertasse durch den Hals bis in den Rumpf.
- **Gondeln:** NL ist die linke, NR die rechte Gondel.
  - Spanten NL/NR + Position, Rippen NL1–3/NR1–3.
- **F225 und F273** tragen die Streben. Jede Strebe ist mit dem Gondelspant am selben Ort zu einem Teil verbunden.
- **F145** trägt das Bein des Ständers.

## Zusammenbau

Die meisten Spanten haben ihre Schlitze unten. F129, F137, F145, F153, F225, F273 und alle Gondelspanten haben sie oben.

1. **Spanten mit Schlitzen oben aufstellen:** F129, F137, F145, F153, F225, F273 und alle Gondelspanten. F225 und F273 bringen die Gondelspanten 225 und 273 gleich mit.
2. **Rippen von oben aufstecken:** zuerst die Gondelrippen NL1–3/NR1–3, dann R0, Rp8/Rm8 und Rp16/Rm16.
3. **Äussere Rippen:** Die übrigen Rippen paarweise nach aussen aufrecht daneben stellen (Rp24/Rm24, Rp32/Rm32 usw.).
4. **Restliche Spanten:** Alle übrigen Spanten von oben aufschieben, zuerst die Untertasse, dann den Rumpf.
5. **Ständer:** Das Bein an F145 in den Turm von S1 stecken, S2 und S3 quer von unten in S1.

## Dateien

- `svg_platten/` – Laserplatten (rot = schneiden, blau = gravieren)
- `svg_bausatz/` – Einzelteile
- `dxf_bausatz/` – Quellteile
- `cad/Raster-Raumschiff.scd` – SolidCraft-Modell mit Ständer
- `ship_raster.ts` – Generator-Skript für SolidCraft (Form, Raster, Streben und Ständer als Parameter)
- `bilder/entwurf-*.png` – frühere Entwürfe
