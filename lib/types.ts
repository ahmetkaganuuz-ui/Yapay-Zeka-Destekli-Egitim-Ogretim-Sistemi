export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameMode =
  | 'tower'
  | 'race'
  | 'defense'
  | 'station'
  | 'volcano'
  | 'submarine'
  | 'ice'
  | 'cloud'
  | 'desert';
export type SessionStatus = 'waiting' | 'active' | 'finished';
/** Lobi görünümü: güneş sistemi keşfi veya eski klasik lobi. */
export type LobbyStyle = 'solar' | 'classic';

export interface Question {
  id: string;
  quizId: string;
  questionText: string;
  imageUrl: string | null;
  /** İlk görsel değişikliğinden önceki adres; sunucuda saklanır. */
  backupImageUrl?: string | null;
  /** Görsel en az bir kez değiştirildi mi? (Yedek "görsel yok" olabilir.) */
  imageOverridden?: boolean;
  options: string[];
  correctOptionIndex: number;
  timeLimit: number;
}

export interface Quiz {
  id: string;
  teacherId: string;
  title: string;
  subject: string;
  difficulty: Difficulty;
  gameMode: GameMode;
  createdAt: string;
}

export interface GameSession {
  id: string;
  quizId: string;
  pinCode: string;
  gameMode: GameMode;
  lobbyStyle: LobbyStyle;
  status: SessionStatus;
  currentQuestionIndex: number;
  questionStartedAt: string | null;
  hostToken: string;
  createdAt: string;
}

export interface Player {
  id: string;
  sessionId: string;
  nickname: string;
  /** Öğrencinin gerçek adı; yalnızca öğretmen özetinde görünür. */
  realName: string;
  selectedSkin: string;
  score: number;
  correctCount: number;
  streak: number;
  bestStreak: number;
  position3d: { progress: number; step: number };
  answers: Record<string, number>;
  /** Soru indeksi -> cevap süresi (ms). */
  answerMs: Record<string, number>;
  joinedAt: string;
}

/** Takım modu (uzay istasyonu) takım durumu. */
export interface TeamState {
  id: string;
  name: string;
  color: string;
  score: number;
  correctCount: number;
  /** Tamamlanan modül sayısı (güneş paneli, yaşam kapsülü, anten...). */
  modules: number;
  members: number;
  progress: number;
  /** İlk sırada mı? (lider) */
  leading: boolean;
}

/** Öğretmen özeti: soru başına sınıf istatistikleri. */
export interface QuestionStat {
  index: number;
  text: string;
  options: string[];
  correctOptionIndex: number;
  answered: number;
  correct: number;
  wrong: number;
  skipped: number;
  avgMs: number;
  wrongRate: number;
  /** En çok seçilen yanlış seçenek (kavram yanılgısı olabilir). */
  topWrong: { optionIndex: number; text: string; count: number } | null;
}

/** Öğretmen özeti: öğrenci başına döküm (gerçek ad + takma ad). */
export interface StudentSummary {
  id: string;
  realName: string;
  nickname: string;
  score: number;
  correctCount: number;
  answered: number;
  avgMs: number;
  wrongQuestions: number[];
  /** Yanlış yapılan sorular: soru indeksi -> öğrencinin seçtiği seçenek indeksi. */
  wrongChoices: Record<number, number>;
  /** Cevaplanan soru indeksleri; boş bırakılan soruyu bulmak için. */
  answeredQuestions: number[];
  /** Doğru cevap oranı (0-100). */
  accuracy: number;
  /** En uzun ardışık doğru serisi. */
  bestStreak: number;
  /** Doğru cevaplar arasındaki en hızlı süre (ms); yoksa null. */
  fastestMs: number | null;
}

/** Öğretmen özeti: sınıf geneli göstergeleri. */
export interface TeacherOverview {
  totalAnswered: number;
  totalCorrect: number;
  /** Sınıfın ortalama puanı (tam sayıya yuvarlanır). */
  avgScore: number;
  /** Cevapların ortalama süresi (ms). */
  avgMs: number;
  /** Sınıfın en hızlı doğru cevabı. */
  fastest: { realName: string; nickname: string; questionIndex: number; ms: number } | null;
  /** Sınıfın en çok zorlandığı soru indeksi; yanlış yoksa null. */
  hardestQuestionIndex: number | null;
}

/** Takım modu özeti: takım başına puan, modül ve doğruluk. */
export interface TeamSummary {
  id: string;
  name: string;
  color: string;
  score: number;
  correctCount: number;
  modules: number;
  members: number;
  /** Takımın cevap doğruluğu (0-100). */
  accuracy: number;
}

/** Yalnızca ev sahibine (öğretmen) gönderilen bitiş özeti. */
export interface TeacherReport {
  subject: string;
  totalQuestions: number;
  totalPlayers: number;
  accuracy: number;
  /** Takım modunda (uzay istasyonu) takım özeti; bireysel modda boş dizi. */
  teams: TeamSummary[];
  overview: TeacherOverview;
  questionStats: QuestionStat[];
  weak: QuestionStat[];
  slowest: QuestionStat | null;
  students: StudentSummary[];
  feedback: string[];
}

/** Puanlamada kullanılan ham veri — şans faktörü içermez. */
export interface AnswerResult {
  correct: boolean;
  correctOptionIndex: number;
  gained: number;
  score: number;
  streak: number;
  speedMs: number;
  /** Bu soru meteor sorusu muydu? (doğru cevap 2 kat puan) */
  meteor?: boolean;
  /** Sorudan sonra açılan sürpriz kutu (herkese aynı, hıza bağlı). */
  box?: import('@/lib/gameplay').SurpriseBox;
  /** Cevap daha önce kaydedilmişse (ağ tekrarı) true döner; puan ikinci kez eklenmez. */
  duplicate?: boolean;
}

/** Lobi sohbet mesajı. */
export interface ChatMessage {
  id: string;
  playerId: string;
  nickname: string;
  text: string;
  createdAt: string;
}

export interface PublicPlayer {
  id: string;
  nickname: string;
  selectedSkin: string;
  score: number;
  streak: number;
  correctCount: number;
  progress: number;
  /** Kuledeki basamak (0..summitSteps). */
  step: number;
  /** Zirveye ulaştı mı? */
  summit: boolean;
}

export interface GameState {
  session: {
    /** Oturum kimliği — Realtime aboneliğini filtrelemek için kullanılır. */
    id: string;
    pinCode: string;
    title: string;
    subject: string;
    gameMode: GameMode;
    lobbyStyle: LobbyStyle;
    status: SessionStatus;
    currentQuestionIndex: number;
    totalQuestions: number;
    questionStartedAt: string | null;
    /** Geçerli soruyu kaç oyuncu cevapladı? */
    answeredCount: number;
    /** Sunucunun yanıt anındaki saati (ms). Kalan süre cihaz saatine bağlı kalmasın. */
    serverNow: number;
    question: {
      index: number;
      text: string;
      imageUrl: string | null;
      /** Ev sahibi için: sunucuda saklanan yedek görsel adresi. */
      backupImageUrl?: string | null;
      /** Ev sahibi için: görsel değiştirildi mi? */
      imageOverridden?: boolean;
      options: string[];
      timeLimit: number;
      /** Meteor sorusu: doğru cevap 2 kat puan verir. */
      meteor: boolean;
    } | null;
  };
  players: PublicPlayer[];
  me: PublicPlayer | null;
  reveal: { correctOptionIndex: number } | null;
  /** Oyun bittiğinde zirveye en yakın (kazanan) oyuncu; beraberlikte ilk sıradaki. */
  winner: PublicPlayer | null;
  /** Oyun bittiğinde en yüksek puanlı tüm oyuncular; beraberlikte birden fazla olur. */
  winners: PublicPlayer[];
  /** Tırmanma oyununun kuralları — arayüz aynı sabitleri gösterir. */
  play: { questionSeconds: number; summitSteps: number; stepsPerCorrect: number; fastStepBonus: number };
  /** Takım modu takımları (yalnızca station modunda dolu). */
  teams: TeamState[] | null;
  /** Takım modunda kazanan takım; beraberlikte ilk sıradaki. */
  winnerTeam: TeamState | null;
  /** Takım modunda en yüksek puanlı tüm takımlar; beraberlikte birden fazla olur. */
  winnerTeams: TeamState[];
  /** Öğretmen özeti; yalnızca host token ile ve oyun bitince dolar. */
  report: TeacherReport | null;
  /** Lobi sohbeti: son mesajlar (eskiden yeniye). Oyun bitince boş dizi. */
  chat: ChatMessage[];
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Kolay',
  medium: 'Orta',
  hard: 'Zor',
};

export const LOBBY_STYLE_LABELS: Record<LobbyStyle, string> = {
  solar: 'Güneş Sistemi',
  classic: 'Normal',
};

export const GAME_MODE_LABELS: Record<GameMode, string> = {
  tower: '3D Kule Tırmanışı',
  race: '3D Uzay Pist Yarışı',
  defense: '3D Kale Savunması',
  station: '🤝 Uzay İstasyonu (Takım)',
  volcano: '3D Volkan Kaçışı',
  submarine: '3D Denizaltı Dalışı',
  ice: '3D Buzul Tırmanışı',
  cloud: '3D Bulut Koşusu',
  desert: '3D Çöl Kervanı',
};
