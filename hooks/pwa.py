"""MkDocs-Hook für die Progressive Web App.

Erzeugt nach dem Build:
- je Sprache ein Web-App-Manifest (manifest-de/uk/ru.webmanifest), damit die App
  nur in der gewählten Sprache installiert wird (eigene ID und Startseite je Sprache)
- den Service Worker (sw.js) mit Versionsnummer und Dateiliste für den Offline-Cache.
  Die Version ergibt sich aus dem Inhalt aller Dateien; ändert sich etwas, erkennt
  die installierte App das Update.
"""

import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urlparse

HOOK_DIR = Path(__file__).parent
SPRACHEN = ("de", "uk", "ru")

# Texte der Manifeste je Sprache
APP_TEXTE = {
    "de": {
        "name": "MTA Lernplattform · FF Goldkronach",
        "short_name": "MTA Lernen",
        "description": "Lerninhalte und Prüfungs-Quiz zur Modularen Truppausbildung (MTA)",
        "quiz": "Prüfungs-Quiz",
        "fragen": "Prüfungsfragen",
    },
    "uk": {
        "name": "MTA – навчання · ДПК Гольдкронах",
        "short_name": "MTA навчання",
        "description": "Навчальні матеріали та тест до модульної підготовки ланки (MTA)",
        "quiz": "Тест",
        "fragen": "Питання до іспиту",
    },
    "ru": {
        "name": "MTA – обучение · ДПК Гольдкронах",
        "short_name": "MTA обучение",
        "description": "Учебные материалы и тест к модульной подготовке звена (MTA)",
        "quiz": "Тест",
        "fragen": "Вопросы к экзамену",
    },
}

# Nicht in den Offline-Cache: Service Worker, Sitemaps, Source-Maps und die Icon-Vorlage
AUSGESCHLOSSEN = {"sw.js", "sitemap.xml", "sitemap.xml.gz", "assets/pwa/icons/icon.svg"}
AUSGESCHLOSSENE_ENDUNGEN = (".map",)


def _basis_pfad(config):
    """Pfad der Seite auf dem Server, z. B. /mta-lernplattform/."""
    pfad = urlparse(config.get("site_url") or "/").path or "/"
    return pfad if pfad.endswith("/") else pfad + "/"


def _sprache_der_datei(rel):
    """Ordnet eine Datei einer Sprache zu; None = wird von allen Sprachen gebraucht."""
    erster = rel.split("/", 1)[0]
    if erster in ("uk", "ru"):
        return erster
    # Quiz-Übersetzungen (questions-…-uk.json / -ru.json)
    quiz = re.fullmatch(r"quiz/questions-.+-(uk|ru)\.json", rel)
    if quiz:
        return quiz.group(1)
    # Deutsche Lernseiten (von MkDocs erzeugte index.html außerhalb von quiz/)
    if rel.endswith("index.html") and not rel.startswith(("quiz/", "assets/")):
        return "de"
    return None


def _manifest(lang, basis):
    texte = APP_TEXTE[lang]
    start = basis if lang == "de" else f"{basis}{lang}/"
    seiten = "" if lang == "de" else f"{lang}/"
    icons = f"{basis}assets/pwa/icons/"
    return {
        "id": f"{basis}?app={lang}",
        "name": texte["name"],
        "short_name": texte["short_name"],
        "description": texte["description"],
        "lang": lang,
        "dir": "ltr",
        "start_url": f"{start}?source=pwa",
        "scope": basis,
        "display": "standalone",
        "orientation": "any",
        "theme_color": "#c62828",
        "background_color": "#ffffff",
        "categories": ["education"],
        "icons": [
            {"src": f"{icons}icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
            {"src": f"{icons}icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
            {"src": f"{icons}icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable"},
            {"src": f"{icons}icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
        "shortcuts": [
            {"name": texte["quiz"], "url": f"{basis}quiz/?lang={lang}"},
            {"name": texte["fragen"], "url": f"{basis}{seiten}pruefung/fragen/"},
        ],
    }


def on_post_build(config, **kwargs):
    site = Path(config["site_dir"])
    basis = _basis_pfad(config)

    for lang in SPRACHEN:
        ziel = site / f"manifest-{lang}.webmanifest"
        ziel.write_text(json.dumps(_manifest(lang, basis), ensure_ascii=False, indent=2), encoding="utf-8")

    dateien = {"common": {}, **{lang: {} for lang in SPRACHEN}}
    gesamt = hashlib.sha256()
    for datei in sorted(p for p in site.rglob("*") if p.is_file()):
        rel = datei.relative_to(site).as_posix()
        if rel in AUSGESCHLOSSEN or rel.endswith(AUSGESCHLOSSENE_ENDUNGEN):
            continue
        inhalt = hashlib.sha256(datei.read_bytes()).hexdigest()[:16]
        gesamt.update(f"{rel}:{inhalt}\n".encode())
        dateien[_sprache_der_datei(rel) or "common"][rel] = inhalt

    # Externe Skripte, die Material bei Bedarf nachlädt (Mermaid für Diagramme)
    extern = sorted({
        url for bundle in site.glob("assets/javascripts/bundle.*.min.js")
        for url in re.findall(r"https://unpkg\.com/mermaid@[^\"'`]+\.js", bundle.read_text(encoding="utf-8"))
    })

    vorlage = (HOOK_DIR / "sw.template.js").read_text(encoding="utf-8")
    kopf = (
        "// Automatisch erzeugt von hooks/pwa.py – nicht von Hand bearbeiten.\n"
        f"const VERSION = {json.dumps(gesamt.hexdigest()[:12])};\n"
        f"const BASE = {json.dumps(basis)};\n"
        f"const PRECACHE = {json.dumps(dateien, separators=(',', ':'))};\n"
        f"const EXTERNAL = {json.dumps(extern)};\n\n"
    )
    (site / "sw.js").write_text(kopf + vorlage, encoding="utf-8")
