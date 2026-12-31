import { modules } from './core.js';

export const languages = { en: 'English', de: 'Deutsch', bs: 'Bosanski' };

const rows = {
    language: ['Language', 'Sprache', 'Jezik'],
    title: ['The CV Vault', 'Der Lebenslauf-Tresor', 'Trezor biografije'],
    description: [
        'Explore Amar Dželo’s portfolio through five games or open the CV directly.',
        'Entdecke Amar Dželos Portfolio in fünf Spielen oder öffne direkt den Lebenslauf.',
        'Istraži portfolio Amara Džele kroz pet igara ili odmah otvori biografiju.',
    ],
    leftView: ['Look left', 'Nach links schauen', 'Pogledaj lijevo'],
    rightView: ['Look right', 'Nach rechts schauen', 'Pogledaj desno'],
    of: ['of', 'von', 'od'],
    systems: ['Vault systems', 'Tresorsysteme', 'Sistemi trezora'],
    door: ['Vault door', 'Tresortür', 'Vrata trezora'],
    controls: ['Vault controls', 'Tresorsteuerung', 'Kontrole trezora'],
    drag: ['Drag to look around', 'Zum Umsehen ziehen', 'Povuci za pregled'],
    canvas: [
        '3D vault. Select a monitor, the arcade, the red button or the door.',
        '3D-Tresor. Wähle einen Monitor, den Spielautomaten, den roten Knopf oder die Tür.',
        '3D trezor. Odaberi ekran, automat za igre, crveno dugme ili vrata.',
    ],
    fallback: [
        '3D graphics unavailable. Use the module controls or',
        '3D nicht verfügbar. Nutze die Modultasten oder',
        '3D prikaz nije dostupan. Koristi dugmad modula ili',
    ],
    restoring: ['Restoring 3D graphics.', '3D wird wiederhergestellt.', 'Obnavljanje 3D prikaza.'],
    openCV: ['Open CV', 'Lebenslauf öffnen', 'Otvori CV'],
    skip: ['Skip to CV', 'Direkt zum CV', 'Idi na CV'],
    recruiter: ['Recruiter mode', 'Recruiter-Modus', 'Za poslodavce'],
    unlocked: ['Unlocked', 'Freigeschaltet', 'Otključano'],
    progress: ['View progress', 'Fortschritt anzeigen', 'Prikaži napredak'],
    help: ['How to play', 'Spielanleitung', 'Kako igrati'],
    guide: ['Vault guide', 'Tresoranleitung', 'Vodič kroz trezor'],
    guide1: [
        'Drag to look around. Select a terminal to play. Clear the first level of each game to unlock its CV section.',
        'Ziehe zum Umsehen. Wähle zum Spielen ein Terminal. Die erste geschaffte Stufe jedes Spiels schaltet einen Abschnitt des Lebenslaufs frei.',
        'Povuci za pregled prostorije. Odaberi terminal za igru. Pređi prvi nivo svake igre da otključaš odgovarajući dio biografije.',
    ],
    guide2: [
        'Unlock all five sections to open the vault. Each game has five levels and a local top 10. Free play leaves the vault unchanged.',
        'Schalte alle fünf Abschnitte frei, um den Tresor zu öffnen. Jedes Spiel hat fünf Stufen und eine lokale Bestenliste. Freies Spiel ändert den Tresorstand nicht.',
        'Otključaj svih pet dijelova da otvoriš trezor. Svaka igra ima pet nivoa i lokalnu listu deset najboljih. Slobodna igra ne mijenja napredak u trezoru.',
    ],
    guide3: [
        'The red button opens the CV immediately. Press Escape to leave a screen.',
        'Der rote Knopf öffnet sofort den Lebenslauf. Mit Escape verlässt du den Bildschirm.',
        'Crveno dugme odmah otvara CV. Pritisni Escape za izlaz iz prikaza.',
    ],
    explore: ['Explore vault', 'Tresor erkunden', 'Istraži trezor'],
    reset: ['Reset progress', 'Fortschritt zurücksetzen', 'Poništi napredak'],
    settings: ['Vault settings', 'Tresoreinstellungen', 'Postavke trezora'],
    cancel: ['Cancel', 'Abbrechen', 'Odustani'],
    resetText: [
        'This locks all five sections again in this browser. Your scores stay saved.',
        'Alle fünf Abschnitte werden in diesem Browser wieder gesperrt. Deine Punkte bleiben erhalten.',
        'Svih pet dijelova se ponovo zaključava u ovom pregledniku. Rezultati ostaju sačuvani.',
    ],
    locked: ['Vault locked', 'Tresor gesperrt', 'Trezor je zaključan'],
    lockedText: [
        'Unlock each section to open the door and see the full CV.',
        'Schalte alle Abschnitte frei, um die Tür zu öffnen und den ganzen Lebenslauf zu sehen.',
        'Otključaj sve dijelove da otvoriš vrata i vidiš kompletnu biografiju.',
    ],
    enable: ['Enable sound', 'Ton einschalten', 'Uključi zvuk'],
    mute: ['Mute sound', 'Ton ausschalten', 'Isključi zvuk'],
    full: ['Fullscreen', 'Vollbild', 'Cijeli ekran'],
    exitFull: ['Exit fullscreen', 'Vollbild beenden', 'Izađi iz cijelog ekrana'],
    close: ['Close', 'Schließen', 'Zatvori'],
    back: ['Back to vault', 'Zum Tresor', 'Nazad u trezor'],
    display: ['Display', 'Bildschirm', 'Ekran'],
    opening: ['Opening module', 'Modul wird geöffnet', 'Otvaranje modula'],
    loading: ['Loading', 'Laden', 'Učitavanje'],
    boot: ['Starting arcade', 'Spielhalle startet', 'Pokretanje igraonice'],
    access: ['Access granted', 'Zugriff gewährt', 'Pristup odobren'],
    allOpen: ['Vault unlocked', 'Tresor offen', 'Trezor otključan'],
    replay: ['Replay game', 'Erneut spielen', 'Igraj ponovo'],
    keep: ['Keep reading', 'Weiterlesen', 'Nastavi čitati'],
    career: ['Work & education', 'Beruf & Studium', 'Rad i obrazovanje'],
    timeline: ['Timeline', 'Zeitachse', 'Vremenska linija'],
    tree: ['Skill tree', 'Fähigkeitsbaum', 'Stablo vještina'],
    desktop: ['Desktop', 'Schreibtisch', 'Radna površina'],
    folders: ['Folders', 'Ordner', 'Folderi'],
    files: ['All projects', 'Alle Projekte', 'Svi projekti'],
    next: ['Next', 'Weiter', 'Dalje'],
    prev: ['Previous', 'Zurück', 'Nazad'],
    tools: ['Tools', 'Werkzeuge', 'Alati'],
    education: ['Education', 'Ausbildung', 'Obrazovanje'],
    selected: ['Selected projects', 'Projektauswahl', 'Odabrani projekti'],
    technical: ['Technical skills', 'Technische Kenntnisse', 'Tehničke vještine'],
    cv: ['CV controls', 'Lebenslaufmenü', 'CV meni'],
    print: ['Print CV', 'Lebenslauf drucken', 'Štampaj CV'],
    download: ['Download PDF', 'PDF herunterladen (EN)', 'Preuzmi PDF'],
    projects: ['Projects', 'Projekte', 'Projekti'],
    experience: ['Experience', 'Erfahrung', 'Iskustvo'],
    skills: ['Skills', 'Kenntnisse', 'Vještine'],
    about: ['About', 'Über mich', 'O meni'],
    contact: ['Contact', 'Kontakt', 'Kontakt'],
    arcade: ['Arcade', 'Spielhalle', 'Igraonica'],
    free: ['Free play', 'Freies Spiel', 'Slobodna igra'],
    start: ['Press start', 'Start drücken', 'Pritisni start'],
    chooseGame: ['Choose a game', 'Spiel wählen', 'Odaberi igru'],
    play: ['Play', 'Spielen', 'Igraj'],
    allGames: ['All games', 'Alle Spiele', 'Sve igre'],
    game0: [modules[0].game, 'Tic-Tac-Toe', 'Iks-oks'],
    game1: [modules[1].game, 'Paarsuche', 'Parovi'],
    game2: [modules[2].game, 'Licht aus', 'Ugasi svjetla'],
    game3: [modules[3].game, 'Signalecho', 'Odjek signala'],
    game4: [modules[4].game, 'Datenpfad', 'Put podataka'],
    goal0: [
        modules[0].goal,
        'Spiele X. Schaffe eine Dreierreihe oder ein Remis.',
        'Igraš kao X. Spoji tri znaka ili izbori remi.',
    ],
    goal1: [
        modules[1].goal,
        'Drehe je zwei Karten um. Finde alle Paare, bevor die Züge ausgehen.',
        'Okreći po dvije karte. Pronađi sve parove prije nego što potrošiš poteze.',
    ],
    goal2: [
        modules[2].goal,
        'Lösche alle Lichter. Jeder Druck schaltet ein Kreuz um. Tipps kosten Punkte.',
        'Ugasi sva svjetla. Pritisak mijenja polja u obliku križa. Pomoć košta bodove.',
    ],
    goal3: [
        modules[3].goal,
        'Merke dir die Lichtfolge und wiederhole sie in derselben Reihenfolge.',
        'Zapamti redoslijed svjetala pa ponovi niz.',
    ],
    goal4: [
        modules[4].goal,
        'Erreiche den Umschlag. Tippe auf Nachbarfelder oder nutze die Pfeiltasten.',
        'Dođi do koverte. Dodirni susjedna polja ili koristi strelice.',
    ],
    level: ['Level', 'Stufe', 'Nivo'],
    score: ['Score', 'Punkte', 'Bodovi'],
    lives: ['Lives', 'Leben', 'Životi'],
    top: ['Top 10', 'Top 10', 'Top 10'],
    tag: ['Player ID', 'Spieler-ID', 'Oznaka igrača'],
    save: ['Save', 'Speichern', 'Sačuvaj'],
    local: ['Local scores', 'Lokale Punkte', 'Lokalni rezultati'],
    best: ['Best', 'Rekord', 'Rekord'],
    cleared: ['Level clear', 'Stufe geschafft', 'Nivo završen'],
    won: ['Game cleared', 'Spiel geschafft', 'Igra završena'],
    over: ['Game over', 'Spiel vorbei', 'Kraj igre'],
    lost: ['Life lost', 'Leben verloren', 'Izgubljen život'],
    nextLevel: ['Next level', 'Nächste Stufe', 'Sljedeći nivo'],
    again: ['Try again', 'Nochmal', 'Pokušaj opet'],
    restart: ['Restart', 'Neustart', 'Ispočetka'],
    resume: ['Resume', 'Weiter', 'Nastavi'],
    read: ['Open section', 'Abschnitt öffnen', 'Otvori odjeljak'],
    turns: ['Turns left', 'Züge übrig', 'Preostali potezi'],
    pairs: ['Pairs', 'Paare', 'Parovi'],
    tile: ['Tile', 'Feld', 'Polje'],
    thinking: ['CPU thinking', 'CPU denkt', 'Računar razmišlja'],
    your: ['Your turn', 'Du bist dran', 'Tvoj potez'],
    draw: ['Draw', 'Remis', 'Remi'],
    hint: ['Hint', 'Tipp', 'Pomoć'],
    lit: ['Lit', 'An', 'Upaljeno'],
    light: ['Light', 'Licht', 'Svjetlo'],
    watch: ['Watch', 'Aufpassen', 'Prati'],
    repeat: ['Repeat', 'Wiederholen', 'Ponovi'],
    ready: ['Ready', 'Bereit', 'Spreman'],
    seq: ['Start sequence', 'Folge starten', 'Pokreni niz'],
    repeatSeq: ['Replay sequence', 'Erneut zeigen', 'Prikaži ponovo'],
    row: ['Row', 'Zeile', 'Red'],
    column: ['Column', 'Spalte', 'Kolona'],
    destination: ['Destination', 'Ziel', 'Cilj'],
    Left: ['Left', 'Links', 'Lijevo'],
    Right: ['Right', 'Rechts', 'Desno'],
    Up: ['Up', 'Oben', 'Gore'],
    Down: ['Down', 'Unten', 'Dolje'],
    idle: ['idle', 'inaktiv', 'mirovanje'],
    draws: ['draws', 'Aufrufe', 'pozivi'],
    triangles: ['triangles', 'Dreiecke', 'trouglovi'],
    textures: ['textures', 'Texturen', 'teksture'],
    spikes: ['spikes', 'Spitzen', 'skokovi'],
};

export const strings = Object.fromEntries(
    Object.keys(languages).map((lang, i) => [
        lang,
        Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v[i]])),
    ])
);

export const localModules = (t) =>
    modules.map((m, i) => ({ ...m, name: t[m.id], game: t['game' + i], goal: t['goal' + i] }));

export function translate(value, lang)
{
    if (Array.isArray(value))
    {
        return value.map((v) => translate(v, lang));
    }

    if (!value || typeof value !== 'object')
    {
        return value;
    }

    if (Object.hasOwn(value, 'en'))
    {
        return value[lang] || value.en;
    }

    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, translate(v, lang)]));
}
