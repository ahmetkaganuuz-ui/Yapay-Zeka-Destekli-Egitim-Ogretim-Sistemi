import postgres from 'postgres';
import type { ChatMessage, Difficulty, GameMode, GameSession, LobbyStyle, Player, Question, Quiz, SessionStatus } from '@/lib/types';
import { mapPlayerRow, mapQuestionRow } from '@/lib/scoring';

export interface CreateQuizInput {
  teacherEmail: string;
  title: string;
  subject: string;
  difficulty: Difficulty;
  gameMode: GameMode;
  lobbyStyle: LobbyStyle;
  questions: Array<{
    questionText: string;
    imageUrl: string | null;
    options: string[];
    correctOptionIndex: number;
    timeLimit: number;
  }>;
}

export interface CreatedGame {
  quizId: string;
  sessionId: string;
  pinCode: string;
  hostToken: string;
}

export interface DataStore {
  readonly kind: 'supabase' | 'memory';
  isProMember(email: string): Promise<boolean>;
  createQuizWithSession(input: CreateQuizInput): Promise<CreatedGame>;
  getSessionByPin(pin: string): Promise<GameSession | null>;
  /** Oturum ve oyuncuları tek sorguda getirir (yoklama gecikmesini yarıya indirir). */
  getSessionSnapshot(pin: string): Promise<{ session: GameSession; players: Player[] } | null>;
  getQuiz(quizId: string): Promise<Quiz | null>;
  getQuestions(quizId: string): Promise<Question[]>;
  updateSession(
    sessionId: string,
    patch: Partial<Pick<GameSession, 'status' | 'currentQuestionIndex' | 'questionStartedAt'>>,
  ): Promise<void>;
  /** Yer varsa oyuncuyu ekler; oda doluysa null döner (kontrol + ekleme tek adımda). */
  addPlayerIfRoom(
    sessionId: string,
    nickname: string,
    skin: string,
    accountId: string | null | undefined,
    realName: string,
    maxPlayers: number,
  ): Promise<Player | null>;
  getPlayers(sessionId: string): Promise<Player[]>;
  getPlayer(playerId: string): Promise<Player | null>;
  /** Oturum + oyuncuyu tek sorguda getirir (cevap isteğinde bir gidiş-dönüş tasarrufu). */
  getAnswerPair(
    pin: string,
    playerId: string,
  ): Promise<{ session: GameSession; player: Player | null } | null>;
  updatePlayer(
    playerId: string,
    patch: Partial<
      Pick<
        Player,
        'score' | 'correctCount' | 'streak' | 'bestStreak' | 'position3d' | 'answers' | 'answerMs' | 'selectedSkin'
      >
    >,
  ): Promise<void>;
  /** Lobi sohbeti: son mesajlar (eskiden yeniye). Tablo yoksa boş dizi döner. */
  getChatMessages(sessionId: string, limit?: number): Promise<ChatMessage[]>;
  addChatMessage(sessionId: string, playerId: string, nickname: string, text: string): Promise<ChatMessage>;
  /**
   * Bir sorunun görselini değiştirir.
   * - change: ilk değişiklikte önceki görsel yedek olarak sunucuda saklanır.
   * - restore: sunucudaki yedek adrese döner, yedeği temizler.
   * - adopt: tarayıcıda kalan eski yedeği sunucuya taşır (görseli değiştirmez).
   */
  updateQuestionImage(
    quizId: string,
    questionId: string,
    imageUrl: string | null,
    mode?: 'change' | 'restore' | 'adopt',
  ): Promise<void>;
}

export function generatePin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function generateToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/* ========================================================================== */
/*  Bellek içi demo deposu                                                    */
/*  DATABASE_URL yokken uygulamanın tamamı çalışsın diye kullanılır.          */
/* ========================================================================== */

interface MemoryDb {
  quizzes: Map<string, Quiz>;
  questions: Map<string, Question[]>;
  sessions: Map<string, GameSession>;
  players: Map<string, Player>;
  proUsers: Set<string>;
  chat: Map<string, ChatMessage[]>;
}

const globalForStore = globalThis as unknown as { __tubitakDb?: MemoryDb };

function memoryDb(): MemoryDb {
  if (!globalForStore.__tubitakDb) {
    globalForStore.__tubitakDb = {
      quizzes: new Map(),
      questions: new Map(),
      sessions: new Map(),
      players: new Map(),
      proUsers: new Set(),
      chat: new Map(),
    };
  }
  return globalForStore.__tubitakDb;
}

const memoryStore: DataStore = {
  kind: 'memory',
  async isProMember(email) {
    // Demo modunda görsel üretimi denenebilsin diye Pro kabul edilir.
    memoryDb().proUsers.add(email.toLowerCase());
    return true;
  },
  async createQuizWithSession(input) {
    const db = memoryDb();
    const quizId = crypto.randomUUID();
    const quiz: Quiz = {
      id: quizId,
      teacherId: input.teacherEmail,
      title: input.title,
      subject: input.subject,
      difficulty: input.difficulty,
      gameMode: input.gameMode,
      createdAt: new Date().toISOString(),
    };
    db.quizzes.set(quizId, quiz);
    db.questions.set(
      quizId,
      input.questions.map((q) => ({
        id: crypto.randomUUID(),
        quizId,
        questionText: q.questionText,
        imageUrl: q.imageUrl,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex,
        timeLimit: q.timeLimit,
      })),
    );

    let pinCode = generatePin();
    while ([...db.sessions.values()].some((s) => s.pinCode === pinCode)) pinCode = generatePin();

    const session: GameSession = {
      id: crypto.randomUUID(),
      quizId,
      pinCode,
      gameMode: input.gameMode,
      lobbyStyle: input.lobbyStyle,
      status: 'waiting',
      currentQuestionIndex: 0,
      questionStartedAt: null,
      hostToken: generateToken(),
      createdAt: new Date().toISOString(),
    };
    db.sessions.set(session.id, session);
    return { quizId, sessionId: session.id, pinCode, hostToken: session.hostToken };
  },
  async getSessionByPin(pin) {
    return [...memoryDb().sessions.values()].find((s) => s.pinCode === pin) ?? null;
  },
  async getSessionSnapshot(pin) {
    const session = [...memoryDb().sessions.values()].find((s) => s.pinCode === pin);
    if (!session) return null;
    return { session, players: await memoryStore.getPlayers(session.id) };
  },
  async getQuiz(quizId) {
    return memoryDb().quizzes.get(quizId) ?? null;
  },
  async getQuestions(quizId) {
    return memoryDb().questions.get(quizId) ?? [];
  },
  async updateSession(sessionId, patch) {
    const db = memoryDb();
    const session = db.sessions.get(sessionId);
    if (!session) return;
    db.sessions.set(sessionId, { ...session, ...patch });
  },
  async addPlayerIfRoom(sessionId, nickname, skin, _accountId, realName, maxPlayers) {
    const db = memoryDb();
    const room = [...db.players.values()].filter((p) => p.sessionId === sessionId);
    if (room.length >= maxPlayers) return null;
    if (room.some((p) => p.nickname.toLowerCase() === nickname.toLowerCase())) {
      throw new Error('Bu takma ad bu odada kullanılıyor.');
    }
    const player: Player = {
      id: crypto.randomUUID(),
      sessionId,
      nickname,
      realName: realName ?? '',
      selectedSkin: skin,
      score: 0,
      correctCount: 0,
      streak: 0,
      bestStreak: 0,
      position3d: { progress: 0, step: 0 },
      answers: {},
      answerMs: {},
      joinedAt: new Date().toISOString(),
    };
    db.players.set(player.id, player);
    return player;
  },
  async getPlayers(sessionId) {
    return [...memoryDb().players.values()]
      .filter((p) => p.sessionId === sessionId)
      .sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname));
  },
  async getPlayer(playerId) {
    return memoryDb().players.get(playerId) ?? null;
  },
  async getAnswerPair(pin, playerId) {
    const session = await memoryStore.getSessionByPin(pin);
    if (!session) return null;
    return { session, player: await memoryStore.getPlayer(playerId) };
  },
  async updatePlayer(playerId, patch) {
    const db = memoryDb();
    const player = db.players.get(playerId);
    if (!player) return;
    db.players.set(playerId, { ...player, ...patch });
  },
  async getChatMessages(sessionId, limit = 40) {
    return (memoryDb().chat.get(sessionId) ?? []).slice(-limit);
  },
  async addChatMessage(sessionId, playerId, nickname, text) {
    const db = memoryDb();
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      playerId,
      nickname,
      text,
      createdAt: new Date().toISOString(),
    };
    const list = db.chat.get(sessionId) ?? [];
    list.push(message);
    // Bellek şişmesin: oturum başına en fazla 200 mesaj tutulur.
    db.chat.set(sessionId, list.slice(-200));
    return message;
  },
  async updateQuestionImage(quizId, questionId, imageUrl, mode = 'change') {
    const db = memoryDb();
    const list = db.questions.get(quizId);
    if (!list) return;
    db.questions.set(
      quizId,
      list.map((question) => {
        if (question.id !== questionId) return question;
        if (mode === 'restore') {
          if (!question.imageOverridden) return question;
          return {
            ...question,
            imageUrl: question.backupImageUrl ?? null,
            backupImageUrl: null,
            imageOverridden: false,
          };
        }
        if (mode === 'adopt') {
          if (question.imageOverridden) return question;
          return { ...question, backupImageUrl: imageUrl, imageOverridden: true };
        }
        const overridden = Boolean(question.imageOverridden);
        return {
          ...question,
          backupImageUrl: overridden ? (question.backupImageUrl ?? null) : question.imageUrl,
          imageOverridden: true,
          imageUrl,
        };
      }),
    );
  },
};

/* ========================================================================== */
/*  Supabase deposu — doğrudan Postgres bağlantısı (DATABASE_URL)             */
/*                                                                            */
/*  Sunucu `postgres` rolüyle bağlanır; bu rol RLS'i atlar, böylece puanlama  */
/*  ve test kaydı service_role anahtarı gerektirmeden yapılabilir. Doğru      */
/*  cevaplar yalnızca sunucuda kalır, tarayıcıya sızmaz.                      */
/* ========================================================================== */

type SqlClient = ReturnType<typeof postgres>;

const globalForSql = globalThis as unknown as { __tubitakSql?: SqlClient };

export function sqlClient(): SqlClient {
  if (globalForSql.__tubitakSql) return globalForSql.__tubitakSql;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL tanımlı değil.');
  // Supabase transaction pooler (6543) prepared statement kabul etmez; Vercel gibi
  // sunucusuz ortamlarda her istek için tek bağlantı yeterlidir.
  const pooled = /:6543(\/|\?|$)/.test(url) || /[?&]pgbouncer=true/.test(url);
  globalForSql.__tubitakSql = postgres(url, {
    ssl: 'require',
    max: pooled ? 1 : 5,
    // Supabase bağlantı havuzunun istemci sınırı var (200). Sunucusuz ortamda her
    // örnek bir bağlantı açar; boşta duran bağlantılar kısa sürede kapanmalı ki
    // kalabalık oyunlarda yeni istekler bağlantı bulabilsin.
    idle_timeout: 5,
    connect_timeout: 15,
    prepare: !pooled,
    onnotice: () => {},
  });
  return globalForSql.__tubitakSql;
}

/**
 * Veri nereye yazılsın? "memory" seçilirse veritabanı hiç denenmez; demo
 * sunucusu dış bağımlılık olmadan çalışır (jüri provası için).
 */
export function dataBackend(): 'supabase' | 'memory' {
  const choice = (process.env.DATA_BACKEND ?? '').trim().toLowerCase();
  if (choice === 'memory') return 'memory';
  return process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgres')
    ? 'supabase'
    : 'memory';
}

/** Supabase Postgres'e bağlanacak bağlantı dizesi var mı? */
export function isDatabaseConfigured(): boolean {
  return dataBackend() === 'supabase';
}

interface SessionRow {
  id: string;
  quiz_id: string;
  pin_code: string;
  game_mode: GameMode;
  lobby_style: LobbyStyle;
  status: SessionStatus;
  current_question_index: number;
  question_started_at: string | null;
  host_token: string;
  created_at: string;
}

interface QuizRow {
  id: string;
  teacher_id: string;
  title: string;
  subject: string;
  difficulty: Difficulty;
  game_mode: GameMode;
  created_at: string;
}

function mapSessionRow(row: SessionRow): GameSession {
  return {
    id: row.id,
    quizId: row.quiz_id,
    pinCode: row.pin_code,
    gameMode: row.game_mode,
    lobbyStyle: row.lobby_style === 'classic' ? 'classic' : 'solar',
    status: row.status,
    currentQuestionIndex: row.current_question_index,
    questionStartedAt: row.question_started_at,
    hostToken: row.host_token,
    createdAt: row.created_at,
  };
}

const postgresStore: DataStore = {
  kind: 'supabase',

  async isProMember(email) {
    const rows = (await sqlClient()`
      select is_pro_member from public.users where lower(email) = lower(${email}) limit 1
    `) as Array<{ is_pro_member: boolean }>;
    return Boolean(rows[0]?.is_pro_member);
  },

  async createQuizWithSession(input) {
    return sqlClient().begin(async (tx) => {
      const existing = (await tx`
        select id from public.users where lower(email) = lower(${input.teacherEmail}) limit 1
      `) as Array<{ id: string }>;

      let teacherId = existing[0]?.id;
      if (!teacherId) {
        const created = (await tx`
          insert into public.users (email, role)
          values (${input.teacherEmail}, 'teacher')
          returning id
        `) as Array<{ id: string }>;
        teacherId = created[0].id;
      }

      const quizRows = (await tx`
        insert into public.quizzes (teacher_id, title, subject, difficulty, game_mode)
        values (${teacherId}, ${input.title}, ${input.subject}, ${input.difficulty}, ${input.gameMode})
        returning id
      `) as Array<{ id: string }>;
      const quizId = quizRows[0].id;

      if (input.questions.length > 0) {
        const rows = input.questions.map((q, index) => ({
          quiz_id: quizId,
          question_text: q.questionText,
          image_url: q.imageUrl,
          options: tx.json(q.options),
          correct_option_index: q.correctOptionIndex,
          time_limit: q.timeLimit,
          sort_order: index,
        }));
        await tx`insert into public.questions ${tx(rows)}`;
      }

      const hostToken = generateToken();
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const pinRows = (await tx`select public.generate_game_pin() as pin`) as Array<{ pin: string }>;
        const pinCode = String(pinRows[0]?.pin ?? generatePin());
        try {
          const sessionRows = (await tx`
            insert into public.game_sessions (quiz_id, pin_code, game_mode, lobby_style, status, host_token)
            values (${quizId}, ${pinCode}, ${input.gameMode}, ${input.lobbyStyle}, 'waiting', ${hostToken})
            returning id
          `) as Array<{ id: string }>;
          return { quizId, sessionId: sessionRows[0].id, pinCode, hostToken };
        } catch (error) {
          if ((error as { code?: string }).code !== '23505') throw error;
        }
      }
      throw new Error('Uygun PIN üretilemedi, lütfen tekrar deneyin.');
    });
  },

  async getSessionByPin(pin) {
    const rows = (await sqlClient()`
      select * from public.game_sessions where pin_code = ${pin} limit 1
    `) as SessionRow[];
    return rows[0] ? mapSessionRow(rows[0]) : null;
  },

  async getSessionSnapshot(pin) {
    // Tek tur: oturum + oyuncular (iki ayrı gidiş-dönüş yerine bir tane).
    const rows = (await sqlClient()`
      select
        s.id, s.quiz_id, s.pin_code, s.game_mode, s.lobby_style, s.status, s.current_question_index,
        s.question_started_at, s.host_token, s.created_at,
        coalesce(
          -- Yalnızca durum için gerekli alanlar: answers/answer_ms büyür, her yoklamada taşınmaz.
          jsonb_agg(
            jsonb_build_object(
              'id', p.id, 'session_id', p.session_id, 'nickname', p.nickname,
              'real_name', p.real_name, 'selected_skin', p.selected_skin,
              'score', p.score, 'correct_count', p.correct_count, 'streak', p.streak,
              'best_streak', p.best_streak, 'position_3d', p.position_3d, 'joined_at', p.joined_at
            ) order by p.score desc, p.joined_at asc
          ) filter (where p.id is not null),
          '[]'::jsonb
        ) as players
      from public.game_sessions s
      left join public.players p on p.session_id = s.id
      where s.pin_code = ${pin}
      group by s.id
      limit 1
    `) as Array<SessionRow & { players: Array<Parameters<typeof mapPlayerRow>[0]> }>;
    const row = rows[0];
    if (!row) return null;
    return {
      session: mapSessionRow(row),
      players: (row.players ?? []).map(mapPlayerRow),
    };
  },

  async getQuiz(quizId) {
    const rows = (await sqlClient()`
      select * from public.quizzes where id = ${quizId} limit 1
    `) as QuizRow[];
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      teacherId: row.teacher_id,
      title: row.title,
      subject: row.subject,
      difficulty: row.difficulty,
      gameMode: row.game_mode,
      createdAt: row.created_at,
    };
  },

  async getQuestions(quizId) {
    const rows = (await sqlClient()`
      select * from public.questions where quiz_id = ${quizId} order by sort_order asc
    `) as Array<Parameters<typeof mapQuestionRow>[0]>;
    return rows.map(mapQuestionRow);
  },

  async updateSession(sessionId, patch) {
    // Tek UPDATE: alanlar ayrı ayrı sorgu göndermek yerine tek turda yazılır.
    const status = patch.status ?? null;
    const questionIndex = patch.currentQuestionIndex ?? null;
    const startedAt = patch.questionStartedAt ?? null;
    if (status === null && questionIndex === null && startedAt === null) return;
    await sqlClient()`
      update public.game_sessions set
        status = coalesce(${status}, status),
        current_question_index = coalesce(${questionIndex}::int, current_question_index),
        question_started_at = coalesce(${startedAt}::timestamptz, question_started_at)
      where id = ${sessionId}
    `;
  },

  async addPlayerIfRoom(sessionId, nickname, skin, accountId, realName, maxPlayers) {
    try {
      // Kilit koymadan ekle: eşzamanlı katılımlar birbirini beklemez.
      // Hesap silinmişse (eski çerez) bağlantı null olarak yazılır, istek düşmez.
      const rows = (await sqlClient()`
        insert into public.players (session_id, nickname, real_name, selected_skin, account_id)
        values (
          ${sessionId},
          ${nickname},
          ${realName ?? ''},
          ${skin},
          (select a.id from public.accounts a where a.id = ${accountId ?? null}::uuid)
        )
        returning *
      `) as Array<Parameters<typeof mapPlayerRow>[0]>;
      const player = mapPlayerRow(rows[0]);
      // Sınırı aşan en yeni katılımcıları (bu oyuncu dahil) sil. Böylece kalabalık
      // katılımda bile odada en fazla maxPlayers kişi kalır ve kimse sırada beklemez.
      // Silinen satırların kimliklerini geri döndür: bu oyuncu da silindiyse oda dolu.
      // Böylece ayrı bir "kaldı mı?" sorgusu gerekmez (katılımda bir gidiş-dönüş az).
      const removed = (await sqlClient()`
        delete from public.players
        where session_id = ${sessionId}
          and id in (
            select id from public.players
            where session_id = ${sessionId}
            order by joined_at asc, id asc
            offset ${maxPlayers}
          )
        returning id
      `) as Array<{ id: string }>;
      return removed.some((row) => row.id === player.id) ? null : player;
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new Error('Bu takma ad bu odada kullanılıyor.');
      }
      throw new Error(`Oyuncu eklenemedi: ${(error as Error).message}`);
    }
  },

  async getPlayers(sessionId) {
    const rows = (await sqlClient()`
      select * from public.players where session_id = ${sessionId} order by score desc, joined_at asc
    `) as Array<Parameters<typeof mapPlayerRow>[0]>;
    return rows.map(mapPlayerRow);
  },

  async getPlayer(playerId) {
    const rows = (await sqlClient()`
      select * from public.players where id = ${playerId} limit 1
    `) as Array<Parameters<typeof mapPlayerRow>[0]>;
    return rows[0] ? mapPlayerRow(rows[0]) : null;
  },

  async getAnswerPair(pin, playerId) {
    const rows = (await sqlClient()`
      select
        (select to_jsonb(s) from public.game_sessions s where s.pin_code = ${pin} limit 1) as session,
        (select to_jsonb(p) from public.players p where p.id::text = ${playerId} limit 1) as player
    `) as Array<{
      session: SessionRow | null;
      player: Parameters<typeof mapPlayerRow>[0] | null;
    }>;
    const row = rows[0];
    if (!row?.session) return null;
    return {
      session: mapSessionRow(row.session),
      player: row.player ? mapPlayerRow(row.player) : null,
    };
  },

  async updatePlayer(playerId, patch) {
    // Tek UPDATE: cevap başına 6 ayrı gidiş-dönüş yerine tek sorgu.
    const score = patch.score ?? null;
    const correctCount = patch.correctCount ?? null;
    const streak = patch.streak ?? null;
    const bestStreak = patch.bestStreak ?? null;
    const selectedSkin = patch.selectedSkin ?? null;
    // Not: JSON.stringify + ::jsonb çift kodlamaya yol açar (jsonb string olur).
    // sql.json() değeri tek kez JSON olarak gönderir.
    const jsonArg = (value: unknown) => (value === undefined ? null : sqlClient().json(value));
    const position3d = jsonArg(patch.position3d);
    const answers = jsonArg(patch.answers);
    const answerMs = jsonArg(patch.answerMs);
    if (
      score === null &&
      correctCount === null &&
      streak === null &&
      bestStreak === null &&
      selectedSkin === null &&
      position3d === null &&
      answers === null &&
      answerMs === null
    ) {
      return;
    }
    await sqlClient()`
      update public.players set
        score = coalesce(${score}::int, score),
        correct_count = coalesce(${correctCount}::int, correct_count),
        streak = coalesce(${streak}::int, streak),
        best_streak = coalesce(${bestStreak}::int, best_streak),
        selected_skin = coalesce(${selectedSkin}, selected_skin),
        position_3d = coalesce(${position3d}::jsonb, position_3d),
        answers = coalesce(${answers}::jsonb, answers),
        answer_ms = coalesce(${answerMs}::jsonb, answer_ms)
      where id = ${playerId}
    `;
  },

  async getChatMessages(sessionId, limit = 40) {
    try {
      const rows = (await sqlClient()`
        select id, player_id, nickname, text, created_at
        from public.game_chat
        where session_id = ${sessionId}
        order by created_at desc
        limit ${limit}
      `) as Array<{ id: string; player_id: string; nickname: string; text: string; created_at: string }>;
      return rows
        .map((row) => ({
          id: row.id,
          playerId: row.player_id,
          nickname: row.nickname,
          text: row.text,
          createdAt: row.created_at,
        }))
        .reverse();
    } catch (error) {
      // Sohbet tablosu henüz kurulmadıysa (supabase/chat.sql) oyun yine çalışsın.
      if ((error as { code?: string }).code === '42P01') return [];
      throw error;
    }
  },

  async addChatMessage(sessionId, playerId, nickname, text) {
    const rows = (await sqlClient()`
      insert into public.game_chat (session_id, player_id, nickname, text)
      values (${sessionId}, ${playerId}, ${nickname}, ${text})
      returning id, player_id, nickname, text, created_at
    `) as Array<{ id: string; player_id: string; nickname: string; text: string; created_at: string }>;
    const row = rows[0];
    return {
      id: row.id,
      playerId: row.player_id,
      nickname: row.nickname,
      text: row.text,
      createdAt: row.created_at,
    };
  },

  async updateQuestionImage(quizId, questionId, imageUrl, mode = 'change') {
    if (mode === 'restore') {
      await sqlClient()`
        update public.questions
        set image_url = backup_image_url,
            backup_image_url = null,
            image_overridden = false
        where id = ${questionId} and quiz_id = ${quizId} and image_overridden = true
      `;
      return;
    }
    if (mode === 'adopt') {
      await sqlClient()`
        update public.questions
        set backup_image_url = ${imageUrl}, image_overridden = true
        where id = ${questionId} and quiz_id = ${quizId} and image_overridden = false
      `;
      return;
    }
    await sqlClient()`
      update public.questions
      set backup_image_url = case when image_overridden then backup_image_url else image_url end,
          image_overridden = true,
          image_url = ${imageUrl}
      where id = ${questionId} and quiz_id = ${quizId}
    `;
  },
};

const globalForStoreLog = globalThis as unknown as { __tubitakStoreLogged?: boolean };

export function getStore(): DataStore {
  const store = isDatabaseConfigured() ? postgresStore : memoryStore;
  if (!globalForStoreLog.__tubitakStoreLogged) {
    globalForStoreLog.__tubitakStoreLogged = true;
    console.log(`[store] veri deposu: ${store.kind}`);
  }
  return store;
}
