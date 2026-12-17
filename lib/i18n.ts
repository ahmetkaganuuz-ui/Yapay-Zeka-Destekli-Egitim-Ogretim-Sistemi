'use client';

import { useCallback, useEffect, useState } from 'react';

export type Lang = 'tr' | 'en' | 'de';

export const LANG_LABELS: Record<Lang, string> = {
  tr: 'Türkçe',
  en: 'English',
  de: 'Deutsch',
};

const STORAGE_KEY = 'yorunge:lang';
const EVENT = 'yorunge:lang';

type Dict = Record<string, string>;

const tr: Dict = {
  'nav.games': 'Oyunlar',
  'nav.settings': 'Ayarlar',
  'nav.account': 'Hesabım',
  'nav.teacher': 'Öğretmen',
  'nav.join': 'Oyuna Katıl',
  'nav.home': 'Ana sayfa',
  'home.brandSub': 'TÜBİTAK · 3D Bilgi Yarışması',
  'home.badge': 'Yapay zekâ destekli soru üretimi',
  'home.h1a': 'Bilgi yarışması,',
  'home.h1b': '3D sahnede',
  'home.desc':
    'Öğretmen konuyu veya dokümanı yükler, yapay zekâ soruları hazırlar. Öğrenciler PIN ile lobiye girer, sevimli karakterini seçer ve kule tırmanışı, uzay yarışı ya da kale savunmasında yarışır.',
  'home.create': 'Yarışma Oluştur',
  'home.joinPin': '6 Haneli PIN ile Katıl',
  'home.noLuck': 'Şans faktörü yok: puanlar yalnızca doğru cevap, seri ve cevaplama hızından gelir. Rastgele sandık, puan çalma veya yer değiştirme yoktur.',
  'home.modes': 'Oyun Modları',
  'home.mode.tower':
    'Her doğru cevap ve hız, karakterini bir basamak yukarı taşır. Zirveye en hızlı ve doğru bilen ulaşır.',
  'home.mode.race':
    'Doğru cevap sabit hız takviyesi verir, yanlış cevap yavaşlatır. Pistte bilgi konuşur.',
  'home.mode.defense': 'Doğru cevaplarla kendi adandaki kale bloklarını yükselt, en güçlü savunmayı kur.',
  'home.footer1': 'Yörünge · Next.js + React Three Fiber + Supabase',
  'home.footer2': 'Öğretmen paneli · Öğrenci lobisi · 3D podyum',
  'home.try': 'Oyunu Dene',
  'home.preparing': 'Hazırlanıyor…',
  'mode.tower': '3D Kule Tırmanışı',
  'mode.race': '3D Uzay Pist Yarışı',
  'mode.defense': '3D Kale Savunması',
  'mode.station': '🤝 Uzay İstasyonu (Takım)',
  'play.realName': 'Ad Soyad',
  'play.realNamePlaceholder': 'Örn: Zeynep Yılmaz',
  'play.realNameNote': 'Öğretmen özetinde gerçek adın ve parantez içinde takma adın görünür.',
  'play.errRealName': 'Adını ve soyadını gir.',
  'settings.access': 'Erişilebilirlik ve Performans',
  'settings.highContrast': 'Yüksek kontrast',
  'settings.contrastSub': 'Akıllı tahtada yazıları ve kenarlıkları belirginleştirir.',
  'settings.fps': 'Performans (FPS) modu',
  'settings.fpsSub': 'Düşük donanımlı tablet ve bilgisayarlarda çözünürlüğü düşürür, parçacıkları kapatır.',
  'settings.on': 'Açık',
  'settings.off': 'Kapalı',
  'common.loading': 'Yükleniyor…',
  'common.back': 'Geri dön',
  'common.finish': 'Bitir',
  'common.finished': '🏁 Oyunu Bitir',
  'common.next': 'Sonraki Soru →',
  'common.start': '▶ Oyunu Başlat',
  'settings.title': 'Ayarlar',
  'settings.sub': 'Tema, dil, tuş atamaları ve fare hassasiyetini kendi oyun tarzına göre ayarla.',
  'settings.appearance': 'Görünüm ve Dil',
  'settings.appearanceSub': 'Karanlık veya parlak modu seç, arayüz dilini değiştir.',
  'settings.theme': 'Tema',
  'settings.dark': '🌙 Karanlık',
  'settings.light': '☀️ Parlak',
  'settings.lang': 'Dil',
  'settings.howto': 'Nasıl oynanır?',
  'settings.howto1': '• Oyun sahnesine tıkladığında fare kilidi açılır ve 1. şahıs bakış başlar.',
  'settings.howto2': '• Fare ile etrafına bak, atadığın tuşlarla yürü, koş tuşuyla hızlan.',
  'settings.howto3': '• ESC tuşu fare kilidini bırakır; sayfa normal kullanıma döner.',
  'settings.howto4': '• Mobil cihazlarda fare kilidi olmadığı için sahne sabit açıdan görünür.',
  'play.title': 'Oyuna Katıl',
  'play.sub': 'Öğretmenin ekranındaki 6 haneli PIN kodunu gir, karakterini seç.',
  'play.pin': 'Oyun PIN',
  'play.nick': 'Takma ad',
  'play.nickPlaceholder': 'Örn: Zeynep42',
  'play.joining': 'Katılıyor…',
  'play.enter': 'Lobiye Gir →',
  'play.pickSkin': 'Karakterini Seç',
  'play.customSkin': 'Kendi karakterim',
  'play.skinNote': 'Seçtiğin karakter 3D lobide ve yarış sahnesinde seni temsil eder.',
  'play.drawSkin': 'Kendi karakterini çiz →',
  'play.errPin': '6 haneli oyun PIN kodunu gir.',
  'play.errNick': 'Bir takma ad seç.',
  'play.errNickBad': 'Bu takma ad uygun değil. Lütfen başka bir ad seç.',
  'play.errJoin': 'Oyuna katılınamadı.',
  'room.waitingTeacher': 'Öğretmenin başlatması bekleniyor…',
  'room.playersInLobby': '{n} oyuncu lobide',
  'room.step': 'Basamak',
  'room.score': 'Puan',
  'room.question': 'Soru',
  'room.stepProgress': '{step} / {summit} basamak',
  'room.rule': 'İlerleme yalnızca doğru cevapla olur. Hızlı doğru cevap +{min} ile +{max} basamak kazandırır; yanlış cevap basamak kaybettirmez. Zirveye ilk ulaşan oyunu kazanır; yeni soru her {sec} saniyede gelir.',
  'room.path': '🏔️ Parkur · Kule Tırmanışı',
  'room.sending': 'gönderiliyor…',
  'room.correct': 'Doğru! +{pts} puan ({sec} sn, seri {streak})',
  'room.wrong': 'Yanlış cevap. Seri sıfırlandı, sonraki soruda toparla!',
  'room.timeUp': 'Süre doldu.',
  'room.rank': 'Sıralaman: {rank} · Seri: {streak}',
  'room.finished': 'Oyun bitti!',
  'room.newGame': 'Yeni Oyuna Katıl',
  'room.notJoined': 'Bu odaya katılmadın.',
  'room.rejoin': 'PIN ve takma adını girerek lobiye dön.',
  'room.connecting': 'Odaya bağlanılıyor…',
  'room.demo': 'Deneme modu · ev sahibi kontrolü',
  'room.winnerSummit': 'zirveye ulaştı ve oyunu kazandı!',
  'room.winnerTop': 'kulede en yüksekte bitirip oyunu kazandı!',
  'host.title': 'Katılım',
  'host.joinText': 'Öğrenciler {url} adresine girip PIN olarak {pin} yazsın.',
  'host.players': '{n} oyuncu',
  'host.rule': 'Her {sec} saniyede yeni soru gelir. İlerleme yalnızca doğru cevapla olur: hızlı doğru cevap +{min} ile +{max} basamak kazandırır. Zirveye ilk ulaşan kazanır.',
  'host.waiting': 'Oyuncu bekleniyor…',
  'host.inLobby': 'Lobidekiler',
  'host.nobody': 'Henüz kimse katılmadı.',
  'host.liveScore': 'Canlı Skor',
  'host.summit': '🏆 zirve',
  'host.winner': '🏆 Zirve kazananı',
  'host.winnerSummit': '🚩 Zirveye ulaştı!',
  'host.winnerTop': 'Kulede en yüksekte bitirdi.',
  'host.results': 'Sonuçlar',
  'host.newGame': 'Yeni Yarışma',
  'host.backTeacher': 'Öğretmen paneline dön',
  'host.loading': 'Oyun yükleniyor…',
  'host.secondsRule': '{n} soru · her {sec} sn yeni soru',
  'host.pin': 'Oyun PIN',
  'host.correct': '✓ doğru',
  'games.title': 'Oyunlar',
  'games.sub': 'Kendi HTML oyununu yükle, listeden seç ve doğrudan oynat.',
  'games.uploaded': 'Yüklenen oyunlar',
  'games.none': 'Henüz oyun yüklenmedi. Yukarıdan bir dosya seçerek ilk oyunu ekle.',
  'games.play': 'Oyna →',
  'account.title': 'Hesabım',
  'account.sub': 'Kazandığın oyunlar, çizdiğin karakter ve tüm cihazlarda aynı kimlik.',
};

const en: Dict = {
  'nav.games': 'Games',
  'nav.settings': 'Settings',
  'nav.account': 'My Account',
  'nav.teacher': 'Teacher',
  'nav.join': 'Join Game',
  'nav.home': 'Home',
  'home.brandSub': 'TÜBİTAK · 3D Quiz Game',
  'home.badge': 'AI-assisted question generation',
  'home.h1a': 'Quiz competition,',
  'home.h1b': 'on a 3D stage',
  'home.desc':
    'The teacher uploads a topic or document and AI prepares the questions. Students join with a PIN, pick a cute character and race in tower climb, space race or castle defense.',
  'home.create': 'Create a Quiz',
  'home.joinPin': 'Join with a 6-digit PIN',
  'home.noLuck': 'No luck factor: points come only from correct answers, streaks and answer speed. No random boxes, stealing or swapping.',
  'home.modes': 'Game Modes',
  'home.mode.tower': 'Each correct answer and your speed move your character one step up. The fastest and most accurate player reaches the summit.',
  'home.mode.race': 'A correct answer gives a steady speed boost; a wrong answer slows you down. Knowledge decides the race.',
  'home.mode.defense': 'Raise the castle blocks on your island with correct answers and build the strongest defense.',
  'home.footer1': 'Yörünge · Next.js + React Three Fiber + Supabase',
  'home.footer2': 'Teacher panel · Student lobby · 3D podium',
  'home.try': 'Try the Game',
  'home.preparing': 'Preparing…',
  'mode.tower': '3D Tower Climb',
  'mode.race': '3D Space Race',
  'mode.defense': '3D Castle Defense',
  'mode.station': '🤝 Space Station (Team)',
  'play.realName': 'Full Name',
  'play.realNamePlaceholder': 'e.g. Zeynep Yılmaz',
  'play.realNameNote': 'The teacher summary shows your real name with your nickname in brackets.',
  'play.errRealName': 'Enter your full name.',
  'settings.access': 'Accessibility and Performance',
  'settings.highContrast': 'High contrast',
  'settings.contrastSub': 'Makes text and borders clearer on interactive boards.',
  'settings.fps': 'Performance (FPS) mode',
  'settings.fpsSub': 'Lowers resolution and turns off particles on low-end tablets and computers.',
  'settings.on': 'On',
  'settings.off': 'Off',
  'common.loading': 'Loading…',
  'common.back': 'Go back',
  'common.finish': 'Finish',
  'common.finished': '🏁 Finish Game',
  'common.next': 'Next Question →',
  'common.start': '▶ Start Game',
  'settings.title': 'Settings',
  'settings.sub': 'Set the theme, language, key bindings and mouse sensitivity to your play style.',
  'settings.appearance': 'Appearance and Language',
  'settings.appearanceSub': 'Choose dark or light mode and change the interface language.',
  'settings.theme': 'Theme',
  'settings.dark': '🌙 Dark',
  'settings.light': '☀️ Light',
  'settings.lang': 'Language',
  'settings.howto': 'How to play?',
  'settings.howto1': '• Click the game scene to lock the mouse and start first-person view.',
  'settings.howto2': '• Look around with the mouse, walk with your keys and sprint for more speed.',
  'settings.howto3': '• ESC releases the mouse lock; the page returns to normal use.',
  'settings.howto4': '• Mobile devices have no mouse lock, so the scene shows a fixed view.',
  'play.title': 'Join Game',
  'play.sub': 'Enter the 6-digit PIN on your teacher’s screen and pick your character.',
  'play.pin': 'Game PIN',
  'play.nick': 'Nickname',
  'play.nickPlaceholder': 'e.g. Zeynep42',
  'play.joining': 'Joining…',
  'play.enter': 'Enter Lobby →',
  'play.pickSkin': 'Pick Your Character',
  'play.customSkin': 'My own character',
  'play.skinNote': 'Your character represents you in the 3D lobby and the game scene.',
  'play.drawSkin': 'Draw your own character →',
  'play.errPin': 'Enter the 6-digit game PIN.',
  'play.errNick': 'Choose a nickname.',
  'play.errNickBad': 'That nickname is not allowed. Please choose another name.',
  'play.errJoin': 'Could not join the game.',
  'room.waitingTeacher': 'Waiting for the teacher to start…',
  'room.playersInLobby': '{n} players in lobby',
  'room.step': 'Step',
  'room.score': 'Score',
  'room.question': 'Question',
  'room.stepProgress': '{step} / {summit} steps',
  'room.rule': 'Progress happens only with correct answers. A fast correct answer gives +{min} to +{max} steps; a wrong answer takes no steps away. The first to reach the summit wins; a new question comes every {sec} seconds.',
  'room.path': '🏔️ Track · Tower Climb',
  'room.sending': 'sending…',
  'room.correct': 'Correct! +{pts} points ({sec} s, streak {streak})',
  'room.wrong': 'Wrong answer. Streak reset, catch up on the next question!',
  'room.timeUp': 'Time is up.',
  'room.rank': 'Your rank: {rank} · Streak: {streak}',
  'room.finished': 'Game over!',
  'room.newGame': 'Join a New Game',
  'room.notJoined': 'You did not join this room.',
  'room.rejoin': 'Enter your PIN and nickname to return to the lobby.',
  'room.connecting': 'Connecting to room…',
  'room.demo': 'Demo mode · host controls',
  'room.winnerSummit': 'reached the summit and won the game!',
  'room.winnerTop': 'finished highest on the tower and won the game!',
  'host.title': 'Join',
  'host.joinText': 'Students go to {url} and enter {pin} as the PIN.',
  'host.players': '{n} players',
  'host.rule': 'A new question arrives every {sec} seconds. Progress happens only with correct answers: a fast correct answer gives +{min} to +{max} steps. The first to reach the summit wins.',
  'host.waiting': 'Waiting for players…',
  'host.inLobby': 'In the lobby',
  'host.nobody': 'Nobody has joined yet.',
  'host.liveScore': 'Live Score',
  'host.summit': '🏆 summit',
  'host.winner': '🏆 Summit winner',
  'host.winnerSummit': '🚩 Reached the summit!',
  'host.winnerTop': 'Finished highest on the tower.',
  'host.results': 'Results',
  'host.newGame': 'New Quiz',
  'host.backTeacher': 'Back to teacher panel',
  'host.loading': 'Loading game…',
  'host.secondsRule': '{n} questions · new question every {sec} s',
  'host.pin': 'Game PIN',
  'host.correct': '✓ correct',
  'games.title': 'Games',
  'games.sub': 'Upload your own HTML game, pick it from the list and play it directly.',
  'games.uploaded': 'Uploaded games',
  'games.none': 'No game has been uploaded yet. Pick a file above to add the first game.',
  'games.play': 'Play →',
  'account.title': 'My Account',
  'account.sub': 'Your won games, your drawn character and the same identity on all devices.',
};

const de: Dict = {
  'nav.games': 'Spiele',
  'nav.settings': 'Einstellungen',
  'nav.account': 'Mein Konto',
  'nav.teacher': 'Lehrer',
  'nav.join': 'Spiel Beitreten',
  'nav.home': 'Startseite',
  'home.brandSub': 'TÜBİTAK · 3D Quiz-Wettbewerb',
  'home.badge': 'KI-gestützte Fragenerstellung',
  'home.h1a': 'Quiz-Wettbewerb,',
  'home.h1b': 'auf einer 3D-Bühne',
  'home.desc':
    'Die Lehrkraft lädt ein Thema oder Dokument hoch und die KI erstellt die Fragen. Schüler treten mit einer PIN bei, wählen eine Figur und spielen Turmklettern, Weltraumrennen oder Burgverteidigung.',
  'home.create': 'Quiz Erstellen',
  'home.joinPin': 'Mit 6-stelliger PIN Beitreten',
  'home.noLuck': 'Kein Glücksfaktor: Punkte gibt es nur für richtige Antworten, Serien und Antwortgeschwindigkeit. Keine Zufallskisten, kein Klauen oder Tauschen.',
  'home.modes': 'Spielmodi',
  'home.mode.tower': 'Jede richtige Antwort und dein Tempo bringen deine Figur eine Stufe nach oben. Wer am schnellsten und richtigsten antwortet, erreicht den Gipfel.',
  'home.mode.race': 'Eine richtige Antwort gibt konstanten Schub, eine falsche bremst dich. Auf der Bahn entscheidet Wissen.',
  'home.mode.defense': 'Errichte mit richtigen Antworten Burgblöcke auf deiner Insel und baue die stärkste Verteidigung.',
  'home.footer1': 'Yörünge · Next.js + React Three Fiber + Supabase',
  'home.footer2': 'Lehrerbereich · Schülerlobby · 3D-Podest',
  'home.try': 'Spiel Testen',
  'home.preparing': 'Wird vorbereitet…',
  'mode.tower': '3D-Turmklettern',
  'mode.race': '3D-Weltraumrennen',
  'mode.defense': '3D-Burgverteidigung',
  'mode.station': '🤝 Raumstation (Team)',
  'play.realName': 'Vor- und Nachname',
  'play.realNamePlaceholder': 'z. B. Zeynep Yılmaz',
  'play.realNameNote': 'In der Übersicht der Lehrkraft erscheint dein echter Name mit Spitznamen in Klammern.',
  'play.errRealName': 'Gib deinen Vor- und Nachnamen ein.',
  'settings.access': 'Barrierefreiheit und Leistung',
  'settings.highContrast': 'Hoher Kontrast',
  'settings.contrastSub': 'Macht Text und Rahmen auf interaktiven Tafeln deutlicher.',
  'settings.fps': 'Leistungsmodus (FPS)',
  'settings.fpsSub': 'Senkt die Auflösung und schaltet Partikel auf schwachen Geräten ab.',
  'settings.on': 'Ein',
  'settings.off': 'Aus',
  'common.loading': 'Wird geladen…',
  'common.back': 'Zurück',
  'common.finish': 'Beenden',
  'common.finished': '🏁 Spiel Beenden',
  'common.next': 'Nächste Frage →',
  'common.start': '▶ Spiel Starten',
  'settings.title': 'Einstellungen',
  'settings.sub': 'Stelle Design, Sprache, Tastenbelegung und Mausempfindlichkeit nach deinem Spielstil ein.',
  'settings.appearance': 'Design und Sprache',
  'settings.appearanceSub': 'Wähle dunklen oder hellen Modus und ändere die Sprache der Oberfläche.',
  'settings.theme': 'Design',
  'settings.dark': '🌙 Dunkel',
  'settings.light': '☀️ Hell',
  'settings.lang': 'Sprache',
  'settings.howto': 'Wie spielt man?',
  'settings.howto1': '• Klicke auf die Szene, um die Maus zu sperren und die Ego-Ansicht zu starten.',
  'settings.howto2': '• Sieh dich mit der Maus um, laufe mit deinen Tasten und renne für mehr Tempo.',
  'settings.howto3': '• ESC hebt die Maussperre auf; die Seite wird wieder normal nutzbar.',
  'settings.howto4': '• Auf Mobilgeräten gibt es keine Maussperre, daher ist die Szene fest eingestellt.',
  'play.title': 'Spiel Beitreten',
  'play.sub': 'Gib die 6-stellige PIN vom Bildschirm deiner Lehrkraft ein und wähle deine Figur.',
  'play.pin': 'Spiel-PIN',
  'play.nick': 'Spitzname',
  'play.nickPlaceholder': 'z. B. Zeynep42',
  'play.joining': 'Beitritt…',
  'play.enter': 'Zur Lobby →',
  'play.pickSkin': 'Figur Wählen',
  'play.customSkin': 'Meine Figur',
  'play.skinNote': 'Deine Figur vertritt dich in der 3D-Lobby und in der Spielszene.',
  'play.drawSkin': 'Zeichne deine eigene Figur →',
  'play.errPin': 'Gib die 6-stellige Spiel-PIN ein.',
  'play.errNick': 'Wähle einen Spitznamen.',
  'play.errNickBad': 'Dieser Spitzname ist nicht erlaubt. Bitte wähle einen anderen Namen.',
  'play.errJoin': 'Beitritt zum Spiel fehlgeschlagen.',
  'room.waitingTeacher': 'Warten auf den Start durch die Lehrkraft…',
  'room.playersInLobby': '{n} Spieler in der Lobby',
  'room.step': 'Stufe',
  'room.score': 'Punkte',
  'room.question': 'Frage',
  'room.stepProgress': '{step} / {summit} Stufen',
  'room.rule': 'Fortschritt gibt es nur mit richtigen Antworten. Eine schnelle richtige Antwort bringt +{min} bis +{max} Stufen; eine falsche Antwort kostet keine Stufen. Wer zuerst den Gipfel erreicht, gewinnt; alle {sec} Sekunden kommt eine neue Frage.',
  'room.path': '🏔️ Strecke · Turmklettern',
  'room.sending': 'wird gesendet…',
  'room.correct': 'Richtig! +{pts} Punkte ({sec} s, Serie {streak})',
  'room.wrong': 'Falsche Antwort. Serie zurückgesetzt, hol es bei der nächsten Frage nach!',
  'room.timeUp': 'Zeit ist um.',
  'room.rank': 'Dein Platz: {rank} · Serie: {streak}',
  'room.finished': 'Spiel beendet!',
  'room.newGame': 'Neuem Spiel Beitreten',
  'room.notJoined': 'Du bist diesem Raum nicht beigetreten.',
  'room.rejoin': 'Gib PIN und Spitznamen ein, um zur Lobby zurückzukehren.',
  'room.connecting': 'Verbindung zum Raum…',
  'room.demo': 'Testmodus · Steuerung der Lehrkraft',
  'room.winnerSummit': 'hat den Gipfel erreicht und das Spiel gewonnen!',
  'room.winnerTop': 'hat am höchsten auf dem Turm beendet und das Spiel gewonnen!',
  'host.title': 'Beitritt',
  'host.joinText': 'Schüler gehen auf {url} und geben {pin} als PIN ein.',
  'host.players': '{n} Spieler',
  'host.rule': 'Alle {sec} Sekunden kommt eine neue Frage. Fortschritt gibt es nur mit richtigen Antworten: eine schnelle richtige Antwort bringt +{min} bis +{max} Stufen. Wer zuerst den Gipfel erreicht, gewinnt.',
  'host.waiting': 'Warten auf Spieler…',
  'host.inLobby': 'In der Lobby',
  'host.nobody': 'Noch niemand ist beigetreten.',
  'host.liveScore': 'Live-Punkte',
  'host.summit': '🏆 Gipfel',
  'host.winner': '🏆 Gipfelsieger',
  'host.winnerSummit': '🚩 Hat den Gipfel erreicht!',
  'host.winnerTop': 'Hat am höchsten auf dem Turm beendet.',
  'host.results': 'Ergebnisse',
  'host.newGame': 'Neues Quiz',
  'host.backTeacher': 'Zurück zum Lehrerbereich',
  'host.loading': 'Spiel wird geladen…',
  'host.secondsRule': '{n} Fragen · neue Frage alle {sec} s',
  'host.pin': 'Spiel-PIN',
  'host.correct': '✓ richtig',
  'games.title': 'Spiele',
  'games.sub': 'Lade dein eigenes HTML-Spiel hoch, wähle es aus der Liste und spiele es direkt.',
  'games.uploaded': 'Hochgeladene Spiele',
  'games.none': 'Noch kein Spiel hochgeladen. Wähle oben eine Datei, um das erste Spiel hinzuzufügen.',
  'games.play': 'Spielen →',
  'account.title': 'Mein Konto',
  'account.sub': 'Deine gewonnenen Spiele, deine gezeichnete Figur und dieselbe Identität auf allen Geräten.',
};

const DICTS: Record<Lang, Dict> = { tr, en, de };

export function isLang(value: unknown): value is Lang {
  return value === 'tr' || value === 'en' || value === 'de';
}

export function getStoredLang(): Lang {
  if (typeof window === 'undefined') return 'tr';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return isLang(raw) ? raw : 'tr';
  } catch {
    return 'tr';
  }
}

export function applyLang(lang: Lang) {
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

export function setStoredLang(lang: Lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // depolama kapalıysa oturum boyunca geçerli olur
  }
  applyLang(lang);
  window.dispatchEvent(new Event(EVENT));
}

export function useI18n() {
  const [lang, setLangState] = useState<Lang>('tr');

  useEffect(() => {
    const sync = () => {
      const stored = getStoredLang();
      setLangState(stored);
      applyLang(stored);
    };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      let text = DICTS[lang][key] ?? tr[key] ?? key;
      if (vars) {
        for (const [name, value] of Object.entries(vars)) {
          text = text.replace(`{${name}}`, String(value));
        }
      }
      return text;
    },
    [lang],
  );

  return { lang, t };
}
