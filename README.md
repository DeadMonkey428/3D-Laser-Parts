# 3D Laser Parts

Sammlung von Laser-Projekten: laserfertige Dateien, Quellmodelle, Werkzeuge und erprobte Laserwerte.

![Kampfjet als Raster-Modell auf dem Ständer](kampfjet/bilder/ansicht.png)

## Modelle

| Modell | Art | Material | Platten | Ordner |
|---|---|---|---|---|
| Kampfjet (Tarnkappen-Stil) mit Ständer, optional Lenkwaffen | Steckmodell (Sliceform) | 2 mm Pappelsperrholz | 2 × 400 × 300 mm | [kampfjet](kampfjet/) |
| Raumschiff (Sternenkreuzer mit Untertasse und zwei Gondeln) mit Ständer | Steckmodell (Sliceform) | 2 mm Pappelsperrholz | 3 × 400 × 300 mm | [raumschiff](raumschiff/) |

**Steckmodell (Sliceform):** flache Platten mit Schlitzen, die ineinandergesteckt ein räumliches Raster-Modell ergeben – ohne Leim.

## Aufbau eines Modellordners

- `svg_platten/` – fertig angeordnete Platten zum Lasern (rot = schneiden, blau = gravieren)
- `svg_bausatz/`, `svg_optional_*/` – jedes Teil einzeln als SVG
- `dxf_bausatz/`, `dxf_optional_*/` – Quellteile als DXF (Grundlage für die Plattenanordnung)
- `cad/` – SolidCraft-Modell, `bilder/` – Ansichten und Bauplan

## Werkzeuge

```sh
# DXF-Teile -> einzelne SVGs
python werkzeuge/dxf2svg.py kampfjet/dxf_bausatz kampfjet/svg_bausatz

# Teile auf Platten anordnen (Standard 400 x 300 mm, andere Grösse als Argumente)
python werkzeuge/nest.py kampfjet
python werkzeuge/nest.py kampfjet 600 400
```

Benötigt Python 3 mit `numpy` und `pillow`.

## Lasern

1. Zuerst nur den **Prüfkamm** (Schlitze 1.8–2.2 mm) schneiden und testen, welcher Schlitz satt sitzt; bei Bedarf Kerf-Ausgleich in der Laser-Software anpassen.
2. Haltestege und Kerf werden in der Laser-Software eingestellt, nicht in den Dateien.
3. Rot = schneiden, Blau = gravieren (Teilenamen).

## Laserwerte

Erprobte Einstellungen, gesammelt in [laserwerte](laserwerte/).

**100 W CO2-Laser**

| Material | Dicke | Vorgang | Geschwindigkeit | Leistung max | Leistung min | Air Assist |
|---|---|---|---|---|---|---|
| Pappelsperrholz | 4 mm | Schneiden | 25 mm/s | 65 % | 20 % | an |
| Pappelsperrholz | 4 mm | Gravieren | 300 mm/s | 20 % | – | – |
