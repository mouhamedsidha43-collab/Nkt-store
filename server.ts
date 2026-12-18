import express from 'express';
import {execFile} from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import {promisify} from 'util';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const execFileAsync = promisify(execFile);
const MP4_EXPORT_DIR = path.join(os.tmpdir(), 'mauritania-mp4-exports');
import {
  ADMIN_APP_BLUEPRINTS,
  buildPersonalizedOrderPrompt,
} from './server/blueprints.ts';
import {
  getOrCreateEpicMp4,
  getOrCreateJourneyMp4,
} from './server/videoBuilder.ts';
import {getOrCreateVectorPromoMp4} from './server/vectorVideoBuilder.ts';
import {getOrCreateSignaturePromoMp4} from './server/signatureVideoBuilder.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'store-analytics.json');
const JOURNEY_VOICEOVER_FILE = path.join(DATA_DIR, 'journey-voiceover-45s.wav');
const EPIC_VOICEOVER_FILE = path.join(DATA_DIR, 'epic-voiceover-60s.wav');

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

let journeyVoiceoverPromise: Promise<Buffer> | null = null;

async function getOrCreateJourneyVoiceoverWav(): Promise<Buffer> {
  if (fs.existsSync(JOURNEY_VOICEOVER_FILE)) {
    const existing = fs.readFileSync(JOURNEY_VOICEOVER_FILE);
    if (existing.length > 1000) return existing;
  }

  if (journeyVoiceoverPromise) {
    return journeyVoiceoverPromise;
  }

  journeyVoiceoverPromise = (async () => {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const scriptLines = [
      'رابطٌ واحِد… وكُلُّ شَيءٍ بينَ يَدَيك.',
      'اخْتَرْ مِنْ بَيْنِ ثَلاثينَ تَطْبيقاً جاهِزاً.',
      'تَصَفَّحْ… اخْتَرْ ما يُناسِبُك… وَاطْلُبْهُ بِضَغْطَة.',
      'وَتابِعْ طَلَبَكَ خُطْوَةً بِخُطْوَة… حَتّى يَصِلَك.',
      'عِنْدَكَ فِكْرَةٌ خاصَّة؟ اكْتُبْها بِكَلِماتِك… وَاعْرِفِ السِّعْرَ وَالمُدَّةَ فَوْراً.',
      'وَفَريقُنا مَعَكَ عَلى واتْساب… دائِماً.',
      'شَرِكَةُ مورِيتانيا لِلتَّطْبيقات… تَطْبيقُكَ، بِأَيْدٍ مورِيتانِيَّة.',
    ].join('\n\n...\n\n');

    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: scriptLines,
              speechMetadata: {
                style:
                  'Warm, confident, friendly young Arab man speaking clear natural neutral Arabic at a steady medium pace with a gentle smile in his voice, distinct pauses between each sentence, no exaggerated commercial shouting, and noticeably slower and deeper on the final brand line.',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {voiceName: 'Charon'},
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('Empty audio payload from Gemini TTS');
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    fs.writeFileSync(JOURNEY_VOICEOVER_FILE, wavBuffer);
    return wavBuffer;
  })();

  try {
    return await journeyVoiceoverPromise;
  } finally {
    journeyVoiceoverPromise = null;
  }
}

let epicVoiceoverPromise: Promise<Buffer> | null = null;

async function getOrCreateEpicVoiceoverWav(): Promise<Buffer> {
  if (fs.existsSync(EPIC_VOICEOVER_FILE)) {
    const existing = fs.readFileSync(EPIC_VOICEOVER_FILE);
    if (existing.length > 1000) return existing;
  }

  if (epicVoiceoverPromise) {
    return epicVoiceoverPromise;
  }

  epicVoiceoverPromise = (async () => {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const scriptLines = [
      'مِنْ رِمالِ مورِيتانيا الذَّهَبِيَّة… يَبْدَأُ تَحَوُّلُ تِجارَتِكَ.',
      'أَرْبَعُ بَوّاباتٍ رَقْمِيَّةٍ فاخِرَةٍ… تَجْمَعُ كُلَّ أَعْمالِكَ في شاشَةٍ واحِدَةٍ.',
      'بِلَمْسَةٍ واحِدَةٍ… يَنْفَتِحُ أَمامَكَ ثَلاثونَ تَطْبيقاً جاهِزاً.',
      'تَطْبيقُكَ الخاصُّ يُضيءُ مَتْجَرَكَ… وَيَمْنَحُكَ حُضوراً عالَمِيّاً.',
      'مِنْ تَصْميمِ الفِكْرَةِ… إلى تَتَبُّعِ الشَّحْنةِ… وَتَسْجيلِ كُلِّ عَميلٍ بِأَمانٍ.',
      'ادْخُلْ عالَماً رَقْمِيّاً صُمِّمَ بِفَخامَةٍ لِيَليقَ بِطُموحِكَ.',
      'شَرِكَةُ مورِيتانيا لِلتَّطْبيقات… تَطْبيقُكَ يَبْدَأُ هُنا.',
    ].join('\n\n...\n\n');

    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: scriptLines,
              speechMetadata: {
                style:
                  'Crystal-clear studio-quality deep luxury commercial male voiceover speaking slowly, calmly, and clearly in Mauritanian-friendly Modern Standard Arabic with distinct pauses between sentences and a warm resonant delivery on the final tagline.',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {voiceName: 'Charon'},
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('Empty audio payload from Gemini TTS');
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    fs.writeFileSync(EPIC_VOICEOVER_FILE, wavBuffer);
    return wavBuffer;
  })();

  try {
    return await epicVoiceoverPromise;
  } finally {
    epicVoiceoverPromise = null;
  }
}
const RAW_ENV_ADMIN_TRACK_CODE = (process.env.ADMIN_TRACK_CODE || '').trim();
const ENV_ADMIN_TRACK_CODE =
  RAW_ENV_ADMIN_TRACK_CODE &&
  !/^(MY_|YOUR_|CHANGE_|REPLACE_|EXAMPLE_)/i.test(RAW_ENV_ADMIN_TRACK_CODE) &&
  !/placeholder/i.test(RAW_ENV_ADMIN_TRACK_CODE)
    ? RAW_ENV_ADMIN_TRACK_CODE
    : '';
const ENV_SESSION_SECRET = (process.env.SESSION_SECRET || '').trim();
const CUSTOMER_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ADMIN_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const ADMIN_SSE_TICKET_TTL_MS = 60 * 1000;
const OWNER_SHIELD_COOKIE = 'nkc_owner_shield';
let cachedSessionSecret = ENV_SESSION_SECRET;

type OrderStatus =
  | 'new'
  | 'contacted'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

type PaymentMethod = 'whatsapp' | 'bankily' | 'sedad' | 'masrivi' | 'cash';

const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  'new',
  'contacted',
  'in_progress',
  'completed',
  'cancelled',
]);

const VALID_PAYMENT_METHODS = new Set<PaymentMethod>([
  'whatsapp',
  'bankily',
  'sedad',
  'masrivi',
  'cash',
]);

function getSessionSecret(): string {
  if (cachedSessionSecret) return cachedSessionSecret;
  const store = ensureDataStore();
  if (store.sessionSecret) {
    cachedSessionSecret = store.sessionSecret;
    return cachedSessionSecret;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  store.sessionSecret = generated;
  saveDataStore(store);
  cachedSessionSecret = generated;
  return generated;
}

function signTokenPayload(payloadObj: Record<string, unknown>): string {
  const secret = getSessionSecret();
  const payload = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedTokenPayload(
  token: unknown
): Record<string, unknown> | null {
  if (typeof token !== 'string' || !token) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return null;

  const secret = getSessionSecret();
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest();
  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return null;
  }
  if (actualSig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(actualSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as Record<string, unknown>;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function createAdminToken(): string {
  return signTokenPayload({
    sub: 'admin',
    role: 'admin',
    exp: Date.now() + ADMIN_TOKEN_TTL_MS,
  });
}

function createAdminSseTicket(): string {
  return signTokenPayload({
    sub: 'admin_sse',
    role: 'admin_sse',
    exp: Date.now() + ADMIN_SSE_TICKET_TTL_MS,
  });
}

function verifyAdminSseTicket(req: express.Request): boolean {
  const ticket =
    typeof req.query.ticket === 'string' ? req.query.ticket.trim() : '';
  if (!ticket) return false;
  const payload = verifySignedTokenPayload(ticket);
  return Boolean(
    payload && payload.sub === 'admin_sse' && payload.role === 'admin_sse'
  );
}

function isAuthorizedAdminRequest(req: express.Request): boolean {
  const authHeader = req.header('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!token) return false;
  const payload = verifySignedTokenPayload(token);
  return Boolean(
    payload && payload.sub === 'admin' && payload.role === 'admin'
  );
}

function isTrustedRequestOrigin(req: express.Request): boolean {
  const originHeader = req.header('origin');
  if (!originHeader) return true;
  let originHost = '';
  try {
    originHost = new URL(originHeader).host.toLowerCase();
  } catch {
    return false;
  }
  const forwardedHost = (req.header('x-forwarded-host') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const host = (req.header('host') || '').trim().toLowerCase();
  const allowedHosts = new Set([forwardedHost, host].filter(Boolean));
  return allowedHosts.has(originHost);
}

function isHttpsRequest(req: express.Request): boolean {
  const proto = (req.header('x-forwarded-proto') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return req.secure || proto === 'https';
}

function parseCookieValue(req: express.Request, name: string): string {
  const rawCookie = req.header('cookie') || '';
  if (!rawCookie) return '';
  const pairs = rawCookie.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(pair.slice(idx + 1).trim());
      } catch {
        return pair.slice(idx + 1).trim();
      }
    }
  }
  return '';
}

function hashDeviceSecret(rawSecret: string): string {
  return crypto.createHash('sha256').update(rawSecret, 'utf8').digest('hex');
}

function isCurrentDeviceTrusted(
  req: express.Request,
  store: StoreAnalyticsData
): boolean {
  const hashes = Array.isArray(store.trustedDeviceHashes)
    ? store.trustedDeviceHashes
    : [];
  if (hashes.length === 0) return false;
  const token = parseCookieValue(req, OWNER_SHIELD_COOKIE);
  if (!token || token.length < 32) return false;
  const candidateHash = hashDeviceSecret(token);
  return hashes.some((h) => {
    if (typeof h !== 'string' || h.length !== candidateHash.length) {
      return false;
    }
    return crypto.timingSafeEqual(
      Buffer.from(h, 'utf8'),
      Buffer.from(candidateHash, 'utf8')
    );
  });
}

function setOwnerShieldCookie(
  req: express.Request,
  res: express.Response,
  rawToken: string
): void {
  const attrs = [
    `${OWNER_SHIELD_COOKIE}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'Max-Age=31536000',
    'HttpOnly',
  ];
  if (isHttpsRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function hashPasscodeScrypt(code: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(code, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscodeScrypt(code: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  let expectedBuf: Buffer;
  try {
    expectedBuf = Buffer.from(expectedHex, 'hex');
  } catch {
    return false;
  }
  if (expectedBuf.length !== 64) return false;
  const actualBuf = crypto.scryptSync(code, salt, 64);
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function verifyAdminTrackCode(
  candidate: string,
  store: StoreAnalyticsData
): boolean {
  if (!candidate) return false;
  if (store.adminPasscodeHash) {
    return verifyPasscodeScrypt(candidate, store.adminPasscodeHash);
  }
  if (ENV_ADMIN_TRACK_CODE) {
    const a = crypto.createHash('sha256').update(candidate, 'utf8').digest();
    const b = crypto
      .createHash('sha256')
      .update(ENV_ADMIN_TRACK_CODE, 'utf8')
      .digest();
    return crypto.timingSafeEqual(a, b);
  }
  return false;
}

function toAsciiDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function cleanFullName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 80);
}

function normalizeNameForComparison(raw: unknown): string {
  return cleanFullName(raw).toLowerCase();
}

function normalizePhoneE164(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const converted = toAsciiDigits(raw)
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .trim();
  if (!converted) return null;

  const hadPlus = converted.startsWith('+');
  let digits = converted.replace(/\D/g, '');
  if (!digits) return null;

  if (digits.startsWith('00222') && digits.length >= 13) {
    digits = digits.slice(2);
  } else if (digits.startsWith('00') && digits.length >= 10) {
    digits = digits.slice(2);
  }

  if (digits.startsWith('222') && digits.length === 11) {
    return `+${digits}`;
  }

  if (digits.length === 8 && !hadPlus) {
    return `+222${digits}`;
  }

  if (hadPlus && digits.length >= 8 && digits.length <= 15) {
    return `+${digits}`;
  }

  if (digits.length >= 8 && digits.length <= 15) {
    return digits.length === 8 ? `+222${digits}` : `+${digits}`;
  }

  return null;
}

function createCustomerToken(userId: string): string {
  return signTokenPayload({
    sub: userId,
    role: 'customer',
    exp: Date.now() + CUSTOMER_TOKEN_TTL_MS,
  });
}

function getAuthenticatedCustomer(
  req: express.Request,
  store: StoreAnalyticsData
): UserRecord | null {
  const authHeader = req.header('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parsed = verifySignedTokenPayload(token);
  if (!parsed || typeof parsed.sub !== 'string' || parsed.role === 'admin') {
    return null;
  }
  return store.users.find((u) => u.id === parsed.sub) || null;
}

function toPublicUser(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    phone: normalizePhoneE164(user.phone) || user.phone,
    createdAt: user.createdAt,
  };
}

interface UserRecord {
  id: string;
  name: string;
  phone: string;
  passwordHash?: string;
  createdAt: string;
}

interface VisitRecord {
  id: string;
  createdAt: string;
}

interface InstallRecord {
  id: string;
  deviceId?: string;
  platform: string;
  deviceLabel?: string;
  browser?: string;
  method?: 'native_prompt' | 'browser_menu' | 'standalone_launch';
  screen?: string;
  ipMask?: string;
  customerName?: string;
  customerPhone?: string;
  launchCount?: number;
  lastActiveAt?: string;
  createdAt: string;
}

interface SavedAdRecord {
  id: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  formatLabel: string;
  badge: string;
  videoUrl: string;
  downloadUrl: string;
  interactiveUrl: string;
  favorite: boolean;
  archived: boolean;
  createdAt: string;
}

interface IdeaRecord {
  id: string;
  idea: string;
  matchedCategory: string;
  price: number;
  days: number;
  ordered: boolean;
  createdAt: string;
}

interface OrderRecord {
  id: string;
  userId?: string;
  appId: string;
  appTitle: string;
  type: 'ready' | 'custom';
  price: number;
  days: number;
  customerName: string;
  customerPhone: string;
  paymentMethod?: PaymentMethod;
  status?: OrderStatus;
  managerNote?: string;
  ideaId?: string;
  ideaText?: string;
  createdAt: string;
  updatedAt?: string;
}

interface PromoCampaign {
  id: string;
  title: string;
  subtitle: string;
  discountAmount: number;
  startedAt: string;
  expiresAt: string;
  enabled?: boolean;
}

interface AppOverride {
  price?: number;
  days?: number;
  timeLabel?: string;
}

interface BlockedIpRecord {
  ip: string;
  reason: string;
  blockedAt: string;
  userAgent?: string;
}

interface SecurityEventRecord {
  id: string;
  ip: string;
  reason: string;
  kind: 'code_intrusion' | 'brute_force' | 'admin_probe';
  userAgent?: string;
  createdAt: string;
}

interface StoreAnalyticsData {
  visits: VisitRecord[];
  installs?: InstallRecord[];
  savedAds?: SavedAdRecord[];
  ideas: IdeaRecord[];
  orders: OrderRecord[];
  users: UserRecord[];
  promo?: PromoCampaign;
  appOverrides?: Record<string, AppOverride>;
  adminPasscodeHash?: string;
  deviceLockEnabled?: boolean;
  trustedDeviceHashes?: string[];
  blockedIps?: BlockedIpRecord[];
  securityEvents?: SecurityEventRecord[];
  sessionSecret?: string;
}

const DEFAULT_SAVED_ADS: SavedAdRecord[] = [
  {
    id: 'signature-30s',
    title: 'إعلان النبض الموريتاني — نسخة التوقيع (30 ثانية · 9:16)',
    subtitle:
      'إعلان موشن جرافيك فاخر بألوان الهوية الموريتانية: الافتتاحية المضيئة، شبكة 30 تطبيق، طلب الفكرة الخاصة، شريط التثبيت 1%→100% وتتبع NKC مع صوت وموسيقى مدمجة.',
    durationLabel: '30 ثانية',
    formatLabel: '9:16 عمودي (1080×1920)',
    badge: 'نسخة التوقيع ★',
    videoUrl: '/api/signature-video.mp4',
    downloadUrl: '/api/signature-video.mp4?download=1',
    interactiveUrl: '/signature',
    favorite: true,
    archived: false,
    createdAt: '2026-12-11T13:15:00.000Z',
  },
  {
    id: 'vector-promo-40s',
    title: 'إعلان الموشن جرافيك التفاعلي (40 ثانية · 9:16)',
    subtitle:
      'النسخة المعتمدة والمحفوظة: ألوان العلم الموريتاني، عرض 30 تطبيق، نموذج الطلب، تتبع NKC، واتساب، وتجميع الشعار.',
    durationLabel: '40 ثانية',
    formatLabel: '9:16 عمودي (1080×1920)',
    badge: 'محفوظ كمفضل ★',
    videoUrl: '/api/vector-video.mp4',
    downloadUrl: '/api/vector-video.mp4?download=1',
    interactiveUrl: '/ad',
    favorite: true,
    archived: false,
    createdAt: '2026-12-11T12:00:00.000Z',
  },
  {
    id: 'journey-45s',
    title: 'إعلان رحلة العميل الكاملة (45 ثانية)',
    subtitle:
      'تعليق صوتي عربي واضح يوضح اختيار التطبيق الجاهز أو طلب فكرة خاصة ومتابعة التنفيذ.',
    durationLabel: '45 ثانية',
    formatLabel: '9:16 عمودي (1080×1920)',
    badge: 'فيديو MP4 جاهز',
    videoUrl: '/api/journey-video.mp4',
    downloadUrl: '/api/journey-video.mp4?download=1',
    interactiveUrl: '/journey',
    favorite: false,
    archived: false,
    createdAt: '2026-12-11T11:00:00.000Z',
  },
  {
    id: 'epic-60s',
    title: 'الإعلان السينمائي الفاخر (60 ثانية)',
    subtitle:
      'إعلان سينمائي بلمسة صحراوية موريتانية بالأخضر والذهبي مع صوت فخم.',
    durationLabel: '60 ثانية',
    formatLabel: '9:16 عمودي (1080×1920)',
    badge: 'فيديو MP4 جاهز',
    videoUrl: '/api/epic-video.mp4',
    downloadUrl: '/api/epic-video.mp4?download=1',
    interactiveUrl: '/epic',
    favorite: false,
    archived: false,
    createdAt: '2026-12-11T10:00:00.000Z',
  },
];

function mergeSavedAdsWithDefaults(
  existing?: SavedAdRecord[]
): SavedAdRecord[] {
  const list = Array.isArray(existing) ? [...existing] : [];
  const missingDefaults = DEFAULT_SAVED_ADS.filter(
    (def) => !list.some((item) => item.id === def.id)
  ).map((def) => ({...def}));
  return [...missingDefaults, ...list];
}

const DEFAULT_PROMO: PromoCampaign = {
  id: 'independence-day-10k',
  title: 'بمناسبة عيد الاستقلال الوطني',
  subtitle: 'خصم 10,000 أوقية على جميع التطبيقات لمدة 3 أيام فقط',
  discountAmount: 10000,
  startedAt: '2026-11-27T12:40:00.000Z',
  expiresAt: '2026-11-30T12:40:00.000Z',
  enabled: false,
};

function isPromoActiveServer(promo?: PromoCampaign): boolean {
  if (!promo) return false;
  if (promo.enabled === false) return false;
  const now = Date.now();
  const start = new Date(promo.startedAt).getTime();
  const end = new Date(promo.expiresAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  return now >= start && now < end;
}

function formatArabicDaysLabelServer(days: number): string {
  if (days === 1) return '1 يوم';
  if (days === 2) return 'يومان';
  if (days >= 3 && days <= 10) return `${days} أيام`;
  return `${days} يوم`;
}

// Full blueprints are imported from ./server/blueprints.ts and served ONLY to authenticated manager endpoints.

function ensureDataStore(): StoreAnalyticsData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial: StoreAnalyticsData = {
      visits: [],
      ideas: [],
      orders: [],
      users: [],
      promo: DEFAULT_PROMO,
      appOverrides: {},
      blockedIps: [],
      securityEvents: [],
      trustedDeviceHashes: [],
      deviceLockEnabled: false,
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreAnalyticsData>;
    const normalized: StoreAnalyticsData = {
      visits: Array.isArray(parsed.visits) ? parsed.visits : [],
      installs: Array.isArray(parsed.installs) ? parsed.installs : [],
      savedAds: mergeSavedAdsWithDefaults(parsed.savedAds),
      ideas: Array.isArray(parsed.ideas) ? parsed.ideas : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      users: Array.isArray(parsed.users) ? parsed.users : [],
      promo: parsed.promo || DEFAULT_PROMO,
      appOverrides:
        parsed.appOverrides && typeof parsed.appOverrides === 'object'
          ? parsed.appOverrides
          : {},
      adminPasscodeHash:
        typeof parsed.adminPasscodeHash === 'string' &&
        parsed.adminPasscodeHash.includes(':')
          ? parsed.adminPasscodeHash
          : undefined,
      deviceLockEnabled: Boolean(parsed.deviceLockEnabled),
      trustedDeviceHashes: Array.isArray(parsed.trustedDeviceHashes)
        ? parsed.trustedDeviceHashes.filter((h) => typeof h === 'string')
        : [],
      blockedIps: Array.isArray(parsed.blockedIps) ? parsed.blockedIps : [],
      securityEvents: Array.isArray(parsed.securityEvents)
        ? parsed.securityEvents
        : [],
      sessionSecret:
        typeof parsed.sessionSecret === 'string' && parsed.sessionSecret
          ? parsed.sessionSecret
          : undefined,
    };
    if (!parsed.promo || !Array.isArray(parsed.savedAds)) {
      saveDataStore(normalized);
    }
    return normalized;
  } catch {
    const fallback: StoreAnalyticsData = {
      visits: [],
      installs: [],
      savedAds: mergeSavedAdsWithDefaults([]),
      ideas: [],
      orders: [],
      users: [],
      promo: DEFAULT_PROMO,
      appOverrides: {},
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function saveDataStore(data: StoreAnalyticsData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  const tmpFile = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function isSameDay(isoDate: string, ref: Date): boolean {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getUTCFullYear() === ref.getUTCFullYear() &&
    d.getUTCMonth() === ref.getUTCMonth() &&
    d.getUTCDate() === ref.getUTCDate()
  );
}

function isSameMonth(isoDate: string, ref: Date): boolean {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getUTCFullYear() === ref.getUTCFullYear() &&
    d.getUTCMonth() === ref.getUTCMonth()
  );
}

function getEffectivePriceServer(
  originalPrice: number,
  promo?: PromoCampaign
): number {
  if (!isPromoActiveServer(promo)) return originalPrice;
  const off = promo?.discountAmount ?? 0;
  return Math.max(0, originalPrice - off);
}

function calculateCustomQuoteServer(
  rawIdea: string,
  promo?: PromoCampaign
): {matchedCategory: string; price: number; days: number} {
  const normalized = rawIdea
    .trim()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه');
  let originalPrice = 85000;
  let days = 10;
  let matchedCategory = 'تطبيق متوسط مخصص';

  if (normalized.includes('توصيل')) {
    originalPrice = 150000;
    days = 14;
    matchedCategory = 'تطبيق توصيل (كبير)';
  } else if (normalized.includes('تاكسي') || normalized.includes('سفر')) {
    originalPrice = 140000;
    days = 14;
    matchedCategory = 'تطبيق نقل وسفر (كبير)';
  } else if (normalized.includes('مدرسه')) {
    originalPrice = 130000;
    days = 14;
    matchedCategory = 'تطبيق مدرسة (كبير)';
  } else if (normalized.includes('فندق')) {
    originalPrice = 125000;
    days = 13;
    matchedCategory = 'تطبيق فندق (كبير)';
  } else if (
    normalized.includes('طبيب') ||
    normalized.includes('عياده') ||
    normalized.includes('صيدليه')
  ) {
    originalPrice = 120000;
    days = 12;
    matchedCategory = 'تطبيق طبي وصحي (كبير)';
  } else if (normalized.includes('لعبه') || normalized.includes('العاب')) {
    originalPrice = 65000;
    days = 8;
    matchedCategory = 'تطبيق لعبة (خفيف)';
  } else if (normalized.includes('مطعم')) {
    originalPrice = 80000;
    days = 9;
    matchedCategory = 'تطبيق مطعم (متوسط)';
  } else if (normalized.includes('روضه') || normalized.includes('قاعه')) {
    originalPrice = 90000;
    days = 10;
    matchedCategory = 'تطبيق حجز وإدارة (متوسط)';
  } else if (
    normalized.includes('كافيه') ||
    normalized.includes('صالون') ||
    normalized.includes('مكتبه') ||
    normalized.includes('مسجد')
  ) {
    originalPrice = 60000;
    days = 8;
    matchedCategory = 'تطبيق خدمي خفيف';
  } else if (
    normalized.includes('بيع') ||
    normalized.includes('متجر') ||
    normalized.includes('خفيف')
  ) {
    originalPrice = 50000;
    days = 7;
    matchedCategory = 'تطبيق بيع (خفيف)';
  }

  return {
    matchedCategory,
    price: getEffectivePriceServer(originalPrice, promo),
    days,
  };
}

const authAttemptsByIp = new Map<string, number[]>();
const AUTH_RATE_WINDOW_MS = 10 * 60 * 1000;
const AUTH_RATE_MAX = 25;

const phoneLoginAttempts = new Map<string, number[]>();
const PHONE_RATE_WINDOW_MS = 60 * 1000;
const PHONE_RATE_MAX = 5;

function checkAuthRateLimit(req: express.Request, res: express.Response): boolean {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (authAttemptsByIp.get(key) || []).filter(
    (ts) => now - ts < AUTH_RATE_WINDOW_MS
  );
  if (recent.length >= AUTH_RATE_MAX) {
    res.status(429).json({
      error: 'محاولات كثيرة متكررة، يرجى الانتظار بضع دقائق ثم المحاولة مجدداً',
    });
    return false;
  }
  recent.push(now);
  authAttemptsByIp.set(key, recent);
  return true;
}

function checkPhoneLoginRateLimit(
  normalizedPhone: string,
  res: express.Response
): boolean {
  const now = Date.now();
  const recent = (phoneLoginAttempts.get(normalizedPhone) || []).filter(
    (ts) => now - ts < PHONE_RATE_WINDOW_MS
  );
  if (recent.length >= PHONE_RATE_MAX) {
    res.status(429).json({
      error:
        'تم تجاوز الحد المسموح (5 محاولات في الدقيقة) لهذا الرقم، يرجى الانتظار دقيقة ثم المحاولة مجدداً',
    });
    return false;
  }
  recent.push(now);
  phoneLoginAttempts.set(normalizedPhone, recent);
  return true;
}

const trackFailAttemptsByIp = new Map<string, number[]>();
const TRACK_FAIL_WINDOW_MS = 60 * 1000;
const TRACK_FAIL_MAX = 5;

const adminProbeAttemptsByIp = new Map<string, number[]>();
const ADMIN_PROBE_WINDOW_MS = 5 * 60 * 1000;
const ADMIN_PROBE_MAX = 3;

const publicEndpointHits = new Map<string, number[]>();

function getClientIpKey(req: express.Request): string {
  const raw = req.ip || req.socket.remoteAddress || 'unknown';
  return raw.replace(/^::ffff:/, '');
}

function getSafeUserAgent(req: express.Request): string {
  return String(req.header('user-agent') || '')
    .trim()
    .slice(0, 140);
}

function isIpBlocked(store: StoreAnalyticsData, ip: string): boolean {
  return Boolean(
    Array.isArray(store.blockedIps) &&
      store.blockedIps.some((entry) => entry.ip === ip)
  );
}

function isTrackLookupBlocked(req: express.Request): boolean {
  const key = getClientIpKey(req);
  const now = Date.now();
  const recent = (trackFailAttemptsByIp.get(key) || []).filter(
    (ts) => now - ts < TRACK_FAIL_WINDOW_MS
  );
  trackFailAttemptsByIp.set(key, recent);
  return recent.length >= TRACK_FAIL_MAX;
}

function recordTrackLookupFailure(req: express.Request): number {
  const key = getClientIpKey(req);
  const now = Date.now();
  const recent = (trackFailAttemptsByIp.get(key) || []).filter(
    (ts) => now - ts < TRACK_FAIL_WINDOW_MS
  );
  recent.push(now);
  trackFailAttemptsByIp.set(key, recent);
  return recent.length;
}

function recordAdminProbeFailure(req: express.Request): number {
  const key = getClientIpKey(req);
  const now = Date.now();
  const recent = (adminProbeAttemptsByIp.get(key) || []).filter(
    (ts) => now - ts < ADMIN_PROBE_WINDOW_MS
  );
  recent.push(now);
  adminProbeAttemptsByIp.set(key, recent);
  return recent.length;
}

function checkPublicRateLimit(
  req: express.Request,
  res: express.Response,
  bucket: string,
  maxHits: number,
  windowMs: number
): boolean {
  const key = `${bucket}:${getClientIpKey(req)}`;
  const now = Date.now();
  const recent = (publicEndpointHits.get(key) || []).filter(
    (ts) => now - ts < windowMs
  );
  if (recent.length >= maxHits) {
    res.status(429).json({
      error: 'طلبات كثيرة متكررة، يرجى الانتظار قليلاً ثم المحاولة مجدداً',
    });
    return false;
  }
  recent.push(now);
  publicEndpointHits.set(key, recent);
  return true;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({limit: '1mb'}));

  const adminAlertClients = new Set<express.Response>();

  function blockIntruderIp(
    store: StoreAnalyticsData,
    req: express.Request,
    reason: string,
    kind: SecurityEventRecord['kind']
  ): SecurityEventRecord {
    const ip = getClientIpKey(req);
    const userAgent = getSafeUserAgent(req);
    const nowIso = new Date().toISOString();

    if (!Array.isArray(store.blockedIps)) store.blockedIps = [];
    if (!store.blockedIps.some((entry) => entry.ip === ip)) {
      store.blockedIps.unshift({
        ip,
        reason,
        blockedAt: nowIso,
        userAgent,
      });
      store.blockedIps = store.blockedIps.slice(0, 200);
    }

    if (!Array.isArray(store.securityEvents)) store.securityEvents = [];
    const event: SecurityEventRecord = {
      id: `sec_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      ip,
      reason,
      kind,
      userAgent,
      createdAt: nowIso,
    };
    store.securityEvents.unshift(event);
    store.securityEvents = store.securityEvents.slice(0, 100);
    saveDataStore(store);

    const payload = `event: security_alert\ndata: ${JSON.stringify(event)}\n\n`;
    for (const client of adminAlertClients) {
      try {
        client.write(payload);
      } catch {
        adminAlertClients.delete(client);
      }
    }
    return event;
  }

  function buildSecurityStatus(
    req: express.Request,
    store: StoreAnalyticsData
  ) {
    return {
      deviceLockEnabled: Boolean(store.deviceLockEnabled),
      trustedDevicesCount: Array.isArray(store.trustedDeviceHashes)
        ? store.trustedDeviceHashes.length
        : 0,
      currentDeviceTrusted: isCurrentDeviceTrusted(req, store),
      blockedIps: Array.isArray(store.blockedIps) ? store.blockedIps : [],
      securityEvents: Array.isArray(store.securityEvents)
        ? store.securityEvents
        : [],
    };
  }

  app.use('/api/admin', (req, res, next) => {
    const store = ensureDataStore();
    const ip = getClientIpKey(req);
    if (isIpBlocked(store, ip)) {
      res.status(403).json({
        error: 'تم حظر هذا الجهاز أمنياً بسبب نشاط غير مصرح',
      });
      return;
    }

    if (
      req.method !== 'GET' &&
      req.method !== 'HEAD' &&
      !isTrustedRequestOrigin(req)
    ) {
      res.status(403).json({error: 'مصدر الطلب غير موثوق'});
      return;
    }

    if (req.path === '/events') {
      if (!verifyAdminSseTicket(req)) {
        const count = recordAdminProbeFailure(req);
        if (count >= ADMIN_PROBE_MAX) {
          blockIntruderIp(
            store,
            req,
            'محاولات متكررة غير مصرحة على بث تنبيهات الإدارة',
            'admin_probe'
          );
          res.status(403).json({error: 'تم حظر هذا الجهاز أمنياً'});
          return;
        }
        res.status(401).json({error: 'غير مصرح بالدخول'});
        return;
      }
      next();
      return;
    }

    if (!isAuthorizedAdminRequest(req)) {
      const count = recordAdminProbeFailure(req);
      if (count >= ADMIN_PROBE_MAX) {
        blockIntruderIp(
          store,
          req,
          'محاولات وصول غير مصرح لروابط لوحة المدير',
          'admin_probe'
        );
        res.status(403).json({error: 'تم حظر هذا الجهاز أمنياً'});
        return;
      }
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }

    next();
  });

  app.get(['/mr', '/nkc'], (_req, res) => {
    res.redirect('/');
  });

  app.use(
    '/src/assets/images',
    express.static(path.resolve(__dirname, 'src/assets/images'), {
      maxAge: '7d',
      setHeaders(res) {
        res.setHeader('Access-Control-Allow-Origin', '*');
      },
    })
  );

  app.use(
    [
      '/api/journey-voiceover',
      '/api/epic-voiceover',
      '/api/video',
      '/api/epic-video.mp4',
      '/api/journey-video.mp4',
      '/api/vector-video.mp4',
      '/api/signature-video.mp4',
    ],
    (req, res, next) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Range, X-Video-Filename, X-Video-Duration'
      );
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    }
  );

  app.get('/signature-promo.html', (req, res) => {
    const filePath = path.resolve(__dirname, 'public', 'signature-promo.html');
    if (!fs.existsSync(filePath)) {
      res.status(404).send('Signature promo file not found');
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    if (req.query.download === '1' || req.query.download === 'true') {
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="mauritania-apps-signature-30s.html"'
      );
    }
    res.sendFile(filePath);
  });

  app.get('/api/signature-video.mp4', async (req, res) => {
    try {
      const mp4Path = await getOrCreateSignaturePromoMp4(__dirname);
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      if (req.query.download === '1' || req.query.download === 'true') {
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="mauritania-apps-signature-30s.mp4"'
        );
      } else {
        res.setHeader(
          'Content-Disposition',
          'inline; filename="mauritania-apps-signature-30s.mp4"'
        );
      }
      res.sendFile(mp4Path);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'تعذر تجهيز ملف الفيديو MP4';
      res.status(500).json({error: message});
    }
  });

  app.get('/vector-promo.html', (req, res) => {
    const filePath = path.resolve(__dirname, 'public', 'vector-promo.html');
    if (!fs.existsSync(filePath)) {
      res.status(404).send('Promo file not found');
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    if (req.query.download === '1' || req.query.download === 'true') {
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="mauritania-apps-promo-40s.html"'
      );
    }
    res.sendFile(filePath);
  });

  app.get('/api/vector-video.mp4', async (req, res) => {
    try {
      const mp4Path = await getOrCreateVectorPromoMp4(__dirname);
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      if (req.query.download === '1' || req.query.download === 'true') {
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="mauritania-apps-promo-40s.mp4"'
        );
      } else {
        res.setHeader(
          'Content-Disposition',
          'inline; filename="mauritania-apps-promo-40s.mp4"'
        );
      }
      res.sendFile(mp4Path);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'تعذر تجهيز ملف الفيديو MP4';
      res.status(500).json({error: message});
    }
  });

  app.get('/api/epic-video.mp4', async (req, res) => {
    try {
      const mp4Path = await getOrCreateEpicMp4(
        __dirname,
        getOrCreateEpicVoiceoverWav
      );
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      if (req.query.download === '1' || req.query.download === 'true') {
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="mauritania-apps-epic-60s.mp4"'
        );
      } else {
        res.setHeader(
          'Content-Disposition',
          'inline; filename="mauritania-apps-epic-60s.mp4"'
        );
      }
      res.sendFile(mp4Path);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'تعذر تجهيز ملف الفيديو MP4';
      res.status(500).json({error: message});
    }
  });

  app.get('/api/journey-video.mp4', async (req, res) => {
    try {
      const mp4Path = await getOrCreateJourneyMp4(
        __dirname,
        getOrCreateJourneyVoiceoverWav
      );
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      if (req.query.download === '1' || req.query.download === 'true') {
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="mauritania-apps-journey-45s.mp4"'
        );
      } else {
        res.setHeader(
          'Content-Disposition',
          'inline; filename="mauritania-apps-journey-45s.mp4"'
        );
      }
      res.sendFile(mp4Path);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'تعذر تجهيز ملف الفيديو MP4';
      res.status(500).json({error: message});
    }
  });

  app.get('/api/journey-voiceover', async (_req, res) => {
    try {
      const wavBuffer = await getOrCreateJourneyVoiceoverWav();
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to generate voiceover';
      res.status(503).json({error: message});
    }
  });

  app.get('/api/epic-voiceover', async (_req, res) => {
    try {
      const wavBuffer = await getOrCreateEpicVoiceoverWav();
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to generate voiceover';
      res.status(503).json({error: message});
    }
  });

  app.post(
    '/api/video/remux-mp4',
    express.raw({type: '*/*', limit: '160mb'}),
    async (req, res) => {
      try {
        const rawBody = req.body;
        if (!Buffer.isBuffer(rawBody) || rawBody.length < 2048) {
          res.status(400).json({error: 'بيانات الفيديو غير مكتملة أو فارغة'});
          return;
        }

        if (!fs.existsSync(MP4_EXPORT_DIR)) {
          fs.mkdirSync(MP4_EXPORT_DIR, {recursive: true});
        }

        // Clean stale exports older than 20 minutes
        const cutoff = Date.now() - 20 * 60 * 1000;
        for (const entry of fs.readdirSync(MP4_EXPORT_DIR)) {
          const full = path.join(MP4_EXPORT_DIR, entry);
          try {
            if (fs.statSync(full).mtimeMs < cutoff) {
              fs.unlinkSync(full);
            }
          } catch {
            // ignore cleanup errors
          }
        }

        const exportId = crypto.randomBytes(12).toString('hex');
        const inputPath = path.join(MP4_EXPORT_DIR, `${exportId}-in.webm`);
        const outputPath = path.join(MP4_EXPORT_DIR, `${exportId}.mp4`);

        fs.writeFileSync(inputPath, rawBody);

        // Probe whether an audio stream is present in the recorded media
        let hasAudio = false;
        try {
          const {stdout: probeOut} = await execFileAsync('ffprobe', [
            '-v',
            'error',
            '-select_streams',
            'a',
            '-show_entries',
            'stream=codec_type',
            '-of',
            'csv=p=0',
            inputPath,
          ]);
          hasAudio = probeOut.trim().length > 0;
        } catch {
          hasAudio = false;
        }

        const ffArgs = hasAudio
          ? [
              '-y',
              '-fflags',
              '+genpts',
              '-i',
              inputPath,
              '-c:v',
              'libx264',
              '-preset',
              'veryfast',
              '-crf',
              '20',
              '-pix_fmt',
              'yuv420p',
              '-r',
              '30',
              '-c:a',
              'aac',
              '-b:a',
              '192k',
              '-ar',
              '48000',
              '-movflags',
              '+faststart',
              outputPath,
            ]
          : [
              '-y',
              '-fflags',
              '+genpts',
              '-i',
              inputPath,
              '-f',
              'lavfi',
              '-i',
              'anullsrc=channel_layout=stereo:sample_rate=48000',
              '-shortest',
              '-c:v',
              'libx264',
              '-preset',
              'veryfast',
              '-crf',
              '20',
              '-pix_fmt',
              'yuv420p',
              '-r',
              '30',
              '-c:a',
              'aac',
              '-b:a',
              '128k',
              '-movflags',
              '+faststart',
              outputPath,
            ];

        await execFileAsync('ffmpeg', ffArgs, {maxBuffer: 10 * 1024 * 1024});

        try {
          fs.unlinkSync(inputPath);
        } catch {
          // ignore
        }

        let durationSec = 0;
        try {
          const {stdout: durOut} = await execFileAsync('ffprobe', [
            '-v',
            'error',
            '-show_entries',
            'format=duration',
            '-of',
            'default=noprint_wrappers=1:nokey=1',
            outputPath,
          ]);
          durationSec = Number.parseFloat(durOut.trim()) || 0;
        } catch {
          durationSec = 0;
        }

        const stat = fs.statSync(outputPath);
        const rawName = String(req.headers['x-video-filename'] || 'mauritania-apps-ad')
          .replace(/[^a-zA-Z0-9_-]/g, '')
          .slice(0, 60) || 'mauritania-apps-ad';

        res.json({
          ok: true,
          id: exportId,
          downloadUrl: `/api/video/download/${exportId}?name=${encodeURIComponent(rawName)}`,
          sizeBytes: stat.size,
          durationSec,
        });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'فشل تحويل الفيديو إلى MP4';
        res.status(500).json({error: msg});
      }
    }
  );

  app.get('/api/video/download/:id', (req, res) => {
    const id = String(req.params.id || '').replace(/[^a-f0-9]/gi, '');
    if (!id) {
      res.status(400).json({error: 'معرف التحميل غير صالح'});
      return;
    }

    const filePath = path.join(MP4_EXPORT_DIR, `${id}.mp4`);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({error: 'انتهت صلاحية ملف الفيديو، أعد التصدير'});
      return;
    }

    const safeName =
      String(req.query.name || 'mauritania-apps-ad')
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 60) || 'mauritania-apps-ad';

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeName}.mp4"`
    );
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(filePath);
  });

  app.get('/api/promo', (_req, res) => {
    const store = ensureDataStore();
    const promo = store.promo || DEFAULT_PROMO;
    res.json({
      ...promo,
      active: isPromoActiveServer(promo),
    });
  });

  app.get('/api/store-config', (_req, res) => {
    const store = ensureDataStore();
    const promo = store.promo || DEFAULT_PROMO;
    res.json({
      promo: {
        ...promo,
        active: isPromoActiveServer(promo),
      },
      appOverrides: store.appOverrides || {},
    });
  });

  // Unified Customer Registration & Login (Strict Name + +222 Phone verification)
  app.post('/api/auth/register', (req, res) => {
    const store = ensureDataStore();
    if (isIpBlocked(store, getClientIpKey(req))) {
      res.status(403).json({error: 'تم حظر هذا الجهاز أمنياً'});
      return;
    }
    if (!checkAuthRateLimit(req, res)) return;
    const {name, phone} = req.body ?? {};
    const cleanedName = cleanFullName(name);
    if (cleanedName.length < 2) {
      res.status(400).json({error: 'يرجى كتابة الاسم الكامل (حرفان على الأقل)'});
      return;
    }

    const normalizedPhone = normalizePhoneE164(phone);
    if (!normalizedPhone) {
      res.status(400).json({
        error: 'يرجى إدخال رقم هاتف صحيح بصيغة (+222... أو 8 أرقام موريتانية)',
      });
      return;
    }

    const existing = store.users.find(
      (u) => normalizePhoneE164(u.phone) === normalizedPhone
    );
    if (existing) {
      res.status(409).json({
        error: 'هذا الرقم مسجل مسبقاً، استخدم شاشة تسجيل الدخول للمتابعة',
      });
      return;
    }

    const user: UserRecord = {
      id: `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      name: cleanedName,
      phone: normalizedPhone,
      createdAt: new Date().toISOString(),
    };

    store.users.unshift(user);
    saveDataStore(store);

    const token = createCustomerToken(user.id);
    res.status(201).json({
      role: 'customer',
      redirectTo: '/dashboard',
      token,
      user: toPublicUser(user),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const store = ensureDataStore();
    if (isIpBlocked(store, getClientIpKey(req))) {
      res.status(403).json({error: 'تم حظر هذا الجهاز أمنياً'});
      return;
    }
    if (!checkAuthRateLimit(req, res)) return;
    const {name, phone} = req.body ?? {};
    const cleanedName = cleanFullName(name);
    const normalizedPhone = normalizePhoneE164(phone);

    if (cleanedName.length < 2 || !normalizedPhone) {
      res.status(400).json({error: 'يرجى إدخال الاسم الكامل ورقم الهاتف'});
      return;
    }

    if (!checkPhoneLoginRateLimit(normalizedPhone, res)) return;
    const targetName = normalizeNameForComparison(cleanedName);
    const user = store.users.find(
      (u) =>
        normalizePhoneE164(u.phone) === normalizedPhone &&
        normalizeNameForComparison(u.name) === targetName
    );
    if (!user) {
      res.status(401).json({
        error: 'الاسم أو الرقم غير صحيح',
      });
      return;
    }

    const token = createCustomerToken(user.id);
    res.json({
      role: 'customer',
      redirectTo: '/dashboard',
      token,
      user: toPublicUser(user),
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const store = ensureDataStore();
    const user = getAuthenticatedCustomer(req, store);
    if (!user) {
      res.status(401).json({error: 'يرجى تسجيل الدخول أولاً'});
      return;
    }
    res.json({user: toPublicUser(user)});
  });

  app.get('/api/customer/orders', (req, res) => {
    const store = ensureDataStore();
    const user = getAuthenticatedCustomer(req, store);
    if (!user) {
      res.status(401).json({error: 'يرجى تسجيل الدخول أولاً'});
      return;
    }

    const myOrders = store.orders
      .filter((o) => o.userId === user.id)
      .map((o) => ({
        id: o.id,
        appTitle: o.appTitle,
        type: o.type,
        price: o.price,
        days: o.days,
        paymentMethod: o.paymentMethod || 'whatsapp',
        status: o.status || 'new',
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
      }));

    res.json({orders: myOrders});
  });

  app.post('/api/orders/track', (req, res) => {
    const store = ensureDataStore();
    const ip = getClientIpKey(req);
    if (isIpBlocked(store, ip)) {
      res.status(403).json({
        error: 'تم حظر هذا الجهاز أمنياً بسبب نشاط مشبوه',
      });
      return;
    }

    const rawQuery =
      typeof req.body?.query === 'string'
        ? toAsciiDigits(
            req.body.query.replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
          ).trim()
        : '';
    if (!rawQuery) {
      res.status(400).json({error: 'يرجى كتابة رقم الطلب'});
      return;
    }

    if (isTrackLookupBlocked(req)) {
      blockIntruderIp(
        store,
        req,
        'محاولات تخمين متكررة في خانة تتبع الطلب — تم حظر الجهاز تلقائياً',
        'brute_force'
      );
      res.status(403).json({
        error: 'تم حظر هذا الجهاز أمنياً بسبب تكرار المحاولات الخاطئة',
      });
      return;
    }

    if (verifyAdminTrackCode(rawQuery, store)) {
      const hasDeviceLock =
        Boolean(store.deviceLockEnabled) &&
        Array.isArray(store.trustedDeviceHashes) &&
        store.trustedDeviceHashes.length > 0;

      if (hasDeviceLock && !isCurrentDeviceTrusted(req, store)) {
        blockIntruderIp(
          store,
          req,
          'محاولة استخدام كود المدير السري من جهاز غير موثوق — تم حظر المحتال فوراً',
          'code_intrusion'
        );
        res.status(403).json({
          error: 'تم حظر هذا الجهاز فوراً لعدم التصريح بدخول لوحة المدير',
        });
        return;
      }

      trackFailAttemptsByIp.delete(ip);
      const token = createAdminToken();
      res.json({
        kind: 'admin',
        token,
      });
      return;
    }

    const upperParam = rawQuery.toUpperCase();
    const normalizedId = upperParam.startsWith('NKC-')
      ? upperParam
      : `NKC-${upperParam}`;
    const match = store.orders.find(
      (o) =>
        o.id.toUpperCase() === upperParam || o.id.toUpperCase() === normalizedId
    );
    if (!match) {
      const failCount = recordTrackLookupFailure(req);
      if (failCount >= TRACK_FAIL_MAX) {
        blockIntruderIp(
          store,
          req,
          'تجاوز الحد المسموح (5 محاولات خاطئة) في خانة تتبع الطلب',
          'brute_force'
        );
        res.status(403).json({
          error: 'تم حظر هذا الجهاز أمنياً بسبب تكرار المحاولات الخاطئة',
        });
        return;
      }
      res.status(404).json({error: 'لم يتم العثور على طلب بهذا الرقم'});
      return;
    }

    res.json({
      kind: 'order',
      order: {
        id: match.id,
        appTitle: match.appTitle,
        type: match.type,
        price: match.price,
        days: match.days,
        paymentMethod: match.paymentMethod || 'whatsapp',
        status: match.status || 'new',
        createdAt: match.createdAt,
        updatedAt: match.updatedAt,
      },
    });
  });

  app.get('/api/orders/track/:orderId', (req, res) => {
    const store = ensureDataStore();
    if (isIpBlocked(store, getClientIpKey(req))) {
      res.status(403).json({error: 'تم حظر هذا الجهاز أمنياً'});
      return;
    }
    const rawParam = String(req.params.orderId || '')
      .trim()
      .toUpperCase();
    if (!rawParam) {
      res.status(400).json({error: 'يرجى كتابة رقم الطلب'});
      return;
    }
    const normalizedId = rawParam.startsWith('NKC-')
      ? rawParam
      : `NKC-${rawParam}`;
    const match = store.orders.find(
      (o) =>
        o.id.toUpperCase() === rawParam || o.id.toUpperCase() === normalizedId
    );
    if (!match) {
      res.status(404).json({error: 'لم يتم العثور على طلب بهذا الرقم'});
      return;
    }

    // Return only non-PII status tracking information to public callers
    res.json({
      id: match.id,
      appTitle: match.appTitle,
      type: match.type,
      price: match.price,
      days: match.days,
      paymentMethod: match.paymentMethod || 'whatsapp',
      status: match.status || 'new',
      createdAt: match.createdAt,
      updatedAt: match.updatedAt,
    });
  });

  app.post('/api/visits', (req, res) => {
    if (!checkPublicRateLimit(req, res, 'visits', 20, 60 * 1000)) return;
    const store = ensureDataStore();
    const visit: VisitRecord = {
      id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    store.visits.push(visit);
    if (store.visits.length > 10000) {
      store.visits = store.visits.slice(-10000);
    }
    saveDataStore(store);
    res.status(201).json({ok: true});
  });

  function maskIpForDisplay(rawIp: string): string {
    const clean = rawIp.replace(/^::ffff:/, '').trim();
    if (!clean || clean === 'unknown') return '';
    if (clean.includes('.')) {
      const parts = clean.split('.');
      if (parts.length === 4) {
        return `${parts[0]}.${parts[1]}.${parts[2]}.*`;
      }
    }
    if (clean.includes(':')) {
      const parts = clean.split(':').filter(Boolean);
      if (parts.length >= 2) {
        return `${parts.slice(0, 3).join(':')}:*`;
      }
    }
    return clean.slice(0, 18);
  }

  app.post('/api/installs', (req, res) => {
    if (!checkPublicRateLimit(req, res, 'installs', 25, 60 * 1000)) return;
    const rawPlatform = req.body?.platform;
    const rawDeviceId = req.body?.deviceId;
    const rawDeviceLabel = req.body?.deviceLabel;
    const rawBrowser = req.body?.browser;
    const rawMethod = req.body?.method;
    const rawScreen = req.body?.screen;

    const platform =
      typeof rawPlatform === 'string' && rawPlatform.trim()
        ? rawPlatform.trim().slice(0, 40)
        : 'Mobile';
    const deviceId =
      typeof rawDeviceId === 'string' && rawDeviceId.trim()
        ? rawDeviceId.trim().slice(0, 64)
        : '';
    const deviceLabel =
      typeof rawDeviceLabel === 'string' && rawDeviceLabel.trim()
        ? rawDeviceLabel.trim().slice(0, 60)
        : platform;
    const browser =
      typeof rawBrowser === 'string' && rawBrowser.trim()
        ? rawBrowser.trim().slice(0, 40)
        : '';
    const validMethods = new Set([
      'native_prompt',
      'browser_menu',
      'standalone_launch',
    ]);
    const method: InstallRecord['method'] =
      typeof rawMethod === 'string' && validMethods.has(rawMethod)
        ? (rawMethod as InstallRecord['method'])
        : 'standalone_launch';
    const screen =
      typeof rawScreen === 'string' && rawScreen.trim()
        ? rawScreen.trim().slice(0, 24)
        : '';

    const store = ensureDataStore();
    if (!Array.isArray(store.installs)) {
      store.installs = [];
    }

    const customer = getAuthenticatedCustomer(req, store);
    const ipMask = maskIpForDisplay(getClientIpKey(req));
    const nowIso = new Date().toISOString();

    const existing = deviceId
      ? store.installs.find((item) => item.deviceId === deviceId)
      : undefined;

    if (existing) {
      existing.lastActiveAt = nowIso;
      existing.launchCount = (existing.launchCount || 1) + 1;
      if (deviceLabel) existing.deviceLabel = deviceLabel;
      if (browser) existing.browser = browser;
      if (screen) existing.screen = screen;
      if (ipMask && !existing.ipMask) existing.ipMask = ipMask;
      if (method !== 'standalone_launch') existing.method = method;
      if (customer) {
        existing.customerName = customer.name;
        existing.customerPhone = normalizePhoneE164(customer.phone) || customer.phone;
      }
      saveDataStore(store);

      const updatePayload = `event: update_install\ndata: ${JSON.stringify(existing)}\n\n`;
      for (const client of adminAlertClients) {
        try {
          client.write(updatePayload);
        } catch {
          adminAlertClients.delete(client);
        }
      }
      res.status(200).json({ok: true, isNew: false, install: existing});
      return;
    }

    const record: InstallRecord = {
      id: `inst_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      deviceId: deviceId || undefined,
      platform,
      deviceLabel,
      browser: browser || undefined,
      method,
      screen: screen || undefined,
      ipMask: ipMask || undefined,
      customerName: customer ? customer.name : undefined,
      customerPhone: customer
        ? normalizePhoneE164(customer.phone) || customer.phone
        : undefined,
      launchCount: 1,
      lastActiveAt: nowIso,
      createdAt: nowIso,
    };

    store.installs.push(record);
    if (store.installs.length > 5000) {
      store.installs = store.installs.slice(-5000);
    }
    saveDataStore(store);

    const payload = `event: new_install\ndata: ${JSON.stringify(record)}\n\n`;
    for (const client of adminAlertClients) {
      try {
        client.write(payload);
      } catch {
        adminAlertClients.delete(client);
      }
    }

    res.status(201).json({ok: true, isNew: true, install: record});
  });

  app.post('/api/ideas', (req, res) => {
    if (!checkPublicRateLimit(req, res, 'ideas', 12, 5 * 60 * 1000)) return;
    const {idea} = req.body ?? {};
    if (typeof idea !== 'string' || idea.trim().length < 2) {
      res.status(400).json({error: 'بيانات الفكرة غير مكتملة'});
      return;
    }

    const store = ensureDataStore();
    const cleanIdea = idea.trim().slice(0, 1500);
    const computedQuote = calculateCustomQuoteServer(cleanIdea, store.promo);
    const record: IdeaRecord = {
      id: `idea_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      idea: cleanIdea,
      matchedCategory: computedQuote.matchedCategory,
      price: computedQuote.price,
      days: computedQuote.days,
      ordered: false,
      createdAt: new Date().toISOString(),
    };
    store.ideas.unshift(record);
    saveDataStore(store);
    res.status(201).json(record);
  });

  function enrichOrderForAdmin(order: OrderRecord) {
    const matchedBlueprint = ADMIN_APP_BLUEPRINTS.find(
      (bp) => bp.id === order.appId
    );
    return {
      ...order,
      fullIdea:
        order.type === 'custom'
          ? order.ideaText || order.appTitle
          : matchedBlueprint?.fullIdea || '',
      customerJourney:
        order.type === 'custom' ? '' : matchedBlueprint?.customerJourney || '',
      ownerDashboard:
        order.type === 'custom' ? '' : matchedBlueprint?.ownerDashboard || '',
      paymentAndWorkflow:
        order.type === 'custom'
          ? ''
          : matchedBlueprint?.paymentAndWorkflow || '',
      screens: matchedBlueprint?.screens || [],
      features: matchedBlueprint?.features || [],
      designIdentity:
        matchedBlueprint?.designIdentity || 'تصميم مخصص بالهوية المناسبة',
      editableOnly:
        order.type === 'custom'
          ? 'حسب الفكرة المكتوبة من الزبون'
          : matchedBlueprint?.editableOnly || '',
      executionPrompt: buildPersonalizedOrderPrompt({
        appTitle: order.appTitle,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        type: order.type,
        ideaText: order.ideaText,
        blueprint: matchedBlueprint,
      }),
    };
  }

  app.post('/api/orders', (req, res) => {
    if (!checkPublicRateLimit(req, res, 'orders', 10, 5 * 60 * 1000)) return;
    const {
      appId,
      type,
      customerName,
      customerPhone,
      paymentMethod,
      ideaId,
      ideaText,
    } = req.body ?? {};

    if (
      typeof customerName !== 'string' ||
      !customerName.trim() ||
      typeof customerPhone !== 'string' ||
      !customerPhone.trim()
    ) {
      res.status(400).json({error: 'يرجى إدخال الاسم ورقم الواتساب بالكامل'});
      return;
    }

    const safePayment: PaymentMethod =
      typeof paymentMethod === 'string' &&
      VALID_PAYMENT_METHODS.has(paymentMethod as PaymentMethod)
        ? (paymentMethod as PaymentMethod)
        : 'whatsapp';

    const store = ensureDataStore();
    const isCustomOrder = type === 'custom';

    let authoritativeAppId = 'custom';
    let authoritativeTitle = 'تطبيق بفكرة خاصة';
    let authoritativePrice = 0;
    let authoritativeDays = 5;
    let cleanIdeaText: string | undefined;

    if (isCustomOrder) {
      if (typeof ideaText !== 'string' || ideaText.trim().length < 2) {
        res.status(400).json({error: 'يرجى كتابة فكرة التطبيق أولاً'});
        return;
      }
      cleanIdeaText = ideaText.trim().slice(0, 1500);
      const quote = calculateCustomQuoteServer(cleanIdeaText, store.promo);
      authoritativeAppId = 'custom';
      authoritativeTitle = quote.matchedCategory;
      authoritativePrice = quote.price;
      authoritativeDays = quote.days;
    } else {
      const requestedId = typeof appId === 'string' ? appId.trim() : '';
      const blueprint = ADMIN_APP_BLUEPRINTS.find((bp) => bp.id === requestedId);
      if (!blueprint) {
        res.status(400).json({error: 'التطبيق المختار غير متاح'});
        return;
      }
      const override = store.appOverrides?.[blueprint.id];
      const basePrice =
        override && typeof override.price === 'number' && override.price >= 0
          ? override.price
          : blueprint.price;
      const baseDays =
        override && typeof override.days === 'number' && override.days > 0
          ? override.days
          : blueprint.days;

      authoritativeAppId = blueprint.id;
      authoritativeTitle = blueprint.name;
      authoritativePrice = getEffectivePriceServer(basePrice, store.promo);
      authoritativeDays = Math.round(baseDays);
    }

    const authUser = getAuthenticatedCustomer(req, store);
    let orderId = `NKC-${Math.floor(1000 + Math.random() * 9000)}`;
    while (store.orders.some((o) => o.id === orderId)) {
      orderId = `NKC-${Math.floor(1000 + Math.random() * 9000)}`;
    }
    const nowIso = new Date().toISOString();
    const order: OrderRecord = {
      id: orderId,
      userId: authUser ? authUser.id : undefined,
      appId: authoritativeAppId,
      appTitle: authoritativeTitle,
      type: isCustomOrder ? 'custom' : 'ready',
      price: Math.round(authoritativePrice),
      days: authoritativeDays,
      customerName: customerName.trim().slice(0, 120),
      customerPhone: customerPhone.trim().slice(0, 40),
      paymentMethod: safePayment,
      status: 'new',
      managerNote: '',
      ideaId: typeof ideaId === 'string' ? ideaId.slice(0, 60) : undefined,
      ideaText: cleanIdeaText,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (order.ideaId) {
      const targetIdea = store.ideas.find((item) => item.id === order.ideaId);
      if (targetIdea) {
        targetIdea.ordered = true;
      }
    }

    store.orders.unshift(order);
    saveDataStore(store);

    const enriched = enrichOrderForAdmin(order);
    const payload = `event: new_order\ndata: ${JSON.stringify(enriched)}\n\n`;
    for (const client of adminAlertClients) {
      try {
        client.write(payload);
      } catch {
        adminAlertClients.delete(client);
      }
    }

    res.status(201).json(order);
  });

  app.post('/api/admin/sse-ticket', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }
    res.json({ticket: createAdminSseTicket()});
  });

  app.get('/api/admin/security', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }
    const store = ensureDataStore();
    res.json(buildSecurityStatus(req, store));
  });

  app.post('/api/admin/security/device-lock', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }
    const enabled = Boolean(req.body?.enabled);
    const store = ensureDataStore();

    let newlyTrusted = false;
    if (enabled) {
      if (!Array.isArray(store.trustedDeviceHashes)) {
        store.trustedDeviceHashes = [];
      }
      if (!isCurrentDeviceTrusted(req, store)) {
        const rawDeviceToken = crypto.randomBytes(32).toString('hex');
        const deviceHash = hashDeviceSecret(rawDeviceToken);
        store.trustedDeviceHashes.push(deviceHash);
        store.trustedDeviceHashes = store.trustedDeviceHashes.slice(-10);
        setOwnerShieldCookie(req, res, rawDeviceToken);
        newlyTrusted = true;
      }
      store.deviceLockEnabled = true;
    } else {
      store.deviceLockEnabled = false;
    }

    saveDataStore(store);
    const status = buildSecurityStatus(req, store);
    if (newlyTrusted) {
      status.currentDeviceTrusted = true;
    }
    res.json({
      ok: true,
      security: status,
    });
  });

  app.delete('/api/admin/security/blocked-ips/:ip', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }
    const targetIp = String(req.params.ip || '').trim();
    const store = ensureDataStore();
    store.blockedIps = (store.blockedIps || []).filter(
      (entry) => entry.ip !== targetIp
    );
    trackFailAttemptsByIp.delete(targetIp);
    adminProbeAttemptsByIp.delete(targetIp);
    saveDataStore(store);
    res.json({
      ok: true,
      security: buildSecurityStatus(req, store),
    });
  });

  app.delete('/api/admin/security/events', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }
    const store = ensureDataStore();
    store.securityEvents = [];
    saveDataStore(store);
    res.json({
      ok: true,
      security: buildSecurityStatus(req, store),
    });
  });

  app.get('/api/admin/passcode-status', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }
    const store = ensureDataStore();
    res.json({
      managedByEnv: Boolean(ENV_ADMIN_TRACK_CODE && !store.adminPasscodeHash),
    });
  });

  app.put('/api/admin/passcode', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }
    const rawCode =
      typeof req.body?.newCode === 'string' ? req.body.newCode.trim() : '';
    if (rawCode.length < 6 || rawCode.length > 64) {
      res.status(400).json({
        error: 'يرجى كتابة رمز سري من 6 إلى 64 حرفاً أو رقماً',
      });
      return;
    }

    const store = ensureDataStore();
    store.adminPasscodeHash = hashPasscodeScrypt(rawCode);
    saveDataStore(store);
    res.json({ok: true});
  });

  app.get('/api/admin/events', (req, res) => {
    if (!verifyAdminSseTicket(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    res.write(': connected\n\n');

    adminAlertClients.add(res);
    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      adminAlertClients.delete(res);
    });
  });

  function toUtcDateKey(date: Date): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function buildDailyStats(
    store: StoreAnalyticsData,
    refDate: Date,
    daysCount: number = 14
  ) {
    const buckets = new Map<
      string,
      {
        dateKey: string;
        label: string;
        visits: number;
        installs: number;
        orders: number;
        ideas: number;
        revenue: number;
      }
    >();

    const formatter = new Intl.DateTimeFormat('ar-MR', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(
        Date.UTC(
          refDate.getUTCFullYear(),
          refDate.getUTCMonth(),
          refDate.getUTCDate() - i
        )
      );
      const key = toUtcDateKey(d);
      buckets.set(key, {
        dateKey: key,
        label: formatter.format(d),
        visits: 0,
        installs: 0,
        orders: 0,
        ideas: 0,
        revenue: 0,
      });
    }

    for (const v of store.visits) {
      const d = new Date(v.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const bucket = buckets.get(toUtcDateKey(d));
      if (bucket) bucket.visits += 1;
    }

    for (const inst of store.installs || []) {
      const d = new Date(inst.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const bucket = buckets.get(toUtcDateKey(d));
      if (bucket) bucket.installs += 1;
    }

    for (const o of store.orders) {
      if (o.status === 'cancelled') continue;
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const bucket = buckets.get(toUtcDateKey(d));
      if (bucket) {
        bucket.orders += 1;
        bucket.revenue += Number(o.price) || 0;
      }
    }

    for (const idea of store.ideas) {
      const d = new Date(idea.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const bucket = buckets.get(toUtcDateKey(d));
      if (bucket) bucket.ideas += 1;
    }

    return Array.from(buckets.values());
  }

  app.get('/api/admin/stats', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }

    const store = ensureDataStore();
    const now = new Date();

    const visitsToday = store.visits.filter((v) => isSameDay(v.createdAt, now)).length;
    const ordersToday = store.orders.filter(
      (o) => o.status !== 'cancelled' && isSameDay(o.createdAt, now)
    ).length;
    const ordersThisMonth = store.orders.filter(
      (o) => o.status !== 'cancelled' && isSameMonth(o.createdAt, now)
    ).length;

    const enrichedOrders = store.orders.map((o) => ({
      ...enrichOrderForAdmin(o),
      status: o.status || 'new',
      paymentMethod: o.paymentMethod || 'whatsapp',
      managerNote: o.managerNote || '',
    }));
    const dailyStats = buildDailyStats(store, now, 14);

    const promo = store.promo || DEFAULT_PROMO;
    const usersSummary = store.users.map((u) => ({
      id: u.id,
      name: u.name,
      phone: u.phone,
      createdAt: u.createdAt,
      ordersCount: store.orders.filter(
        (o) => o.userId === u.id && o.status !== 'cancelled'
      ).length,
    }));

    const overrides = store.appOverrides || {};
    const liveBlueprints = ADMIN_APP_BLUEPRINTS.map((bp) => {
      const ov = overrides[bp.id];
      if (!ov) return bp;
      return {
        ...bp,
        price: typeof ov.price === 'number' ? ov.price : bp.price,
        days: typeof ov.days === 'number' ? ov.days : bp.days,
        timeLabel: ov.timeLabel || bp.timeLabel,
      };
    });

    const recentVisits = [...store.visits]
      .slice(-30)
      .reverse()
      .map((v) => ({id: v.id, createdAt: v.createdAt}));

    const allInstalls = Array.isArray(store.installs) ? store.installs : [];
    const installsToday = allInstalls.filter((i) =>
      isSameDay(i.createdAt, now)
    ).length;
    const recentInstalls = [...allInstalls].slice(-100).reverse();

    const installBreakdown = {android: 0, ios: 0, desktop: 0, other: 0};
    for (const inst of allInstalls) {
      const p = (inst.platform || '').toLowerCase();
      if (p.includes('android')) installBreakdown.android += 1;
      else if (p.includes('ios') || p.includes('iphone') || p.includes('ipad'))
        installBreakdown.ios += 1;
      else if (
        p.includes('windows') ||
        p.includes('mac') ||
        p.includes('linux') ||
        p.includes('desktop')
      )
        installBreakdown.desktop += 1;
      else installBreakdown.other += 1;
    }

    const savedAds = mergeSavedAdsWithDefaults(store.savedAds);

    res.json({
      visitsToday,
      totalVisits: store.visits.length,
      recentVisits,
      installsToday,
      totalInstalls: allInstalls.length,
      recentInstalls,
      installBreakdown,
      savedAds,
      ordersToday,
      ordersThisMonth,
      dailyStats,
      orders: enrichedOrders,
      ideas: store.ideas,
      users: usersSummary,
      blueprints: liveBlueprints,
      promo: {
        ...promo,
        active: isPromoActiveServer(promo),
      },
      appOverrides: overrides,
      security: buildSecurityStatus(req, store),
    });
  });

  app.delete('/api/admin/installs/:id', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }
    const installId = String(req.params.id || '').trim();
    const store = ensureDataStore();
    const list = Array.isArray(store.installs) ? store.installs : [];
    const next = list.filter((i) => i.id !== installId);
    if (next.length === list.length) {
      res.status(404).json({error: 'السجل غير موجود'});
      return;
    }
    store.installs = next;
    saveDataStore(store);
    res.json({ok: true, id: installId});
  });

  app.patch('/api/admin/saved-ads/:id', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }
    const adId = String(req.params.id || '').trim();
    const {favorite, archived} = req.body ?? {};
    const store = ensureDataStore();
    store.savedAds = mergeSavedAdsWithDefaults(store.savedAds);
    const target = store.savedAds.find((ad) => ad.id === adId);
    if (!target) {
      res.status(404).json({error: 'الإعلان غير موجود'});
      return;
    }
    if (typeof favorite === 'boolean') {
      target.favorite = favorite;
      target.badge = favorite ? 'محفوظ كمفضل ★' : 'فيديو MP4 جاهز';
    }
    if (typeof archived === 'boolean') {
      target.archived = archived;
    }
    saveDataStore(store);
    res.json({ok: true, savedAds: store.savedAds});
  });

  app.patch('/api/admin/orders/:id', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }

    const orderId = String(req.params.id || '').trim();
    const {status, managerNote} = req.body ?? {};
    const store = ensureDataStore();
    const target = store.orders.find((o) => o.id === orderId);
    if (!target) {
      res.status(404).json({error: 'الطلب غير موجود'});
      return;
    }

    if (status !== undefined) {
      if (
        typeof status !== 'string' ||
        !VALID_ORDER_STATUSES.has(status as OrderStatus)
      ) {
        res.status(400).json({error: 'حالة الطلب غير صالحة'});
        return;
      }
      target.status = status as OrderStatus;
    }

    if (managerNote !== undefined) {
      if (typeof managerNote !== 'string') {
        res.status(400).json({error: 'صيغة الملاحظة غير صالحة'});
        return;
      }
      target.managerNote = managerNote.trim().slice(0, 500);
    }

    target.updatedAt = new Date().toISOString();
    saveDataStore(store);
    res.json({
      ...enrichOrderForAdmin(target),
      status: target.status || 'new',
      paymentMethod: target.paymentMethod || 'whatsapp',
      managerNote: target.managerNote || '',
    });
  });

  app.delete('/api/admin/orders/:id', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }

    const orderId = String(req.params.id || '').trim();
    const store = ensureDataStore();
    const initialLen = store.orders.length;
    store.orders = store.orders.filter((o) => o.id !== orderId);
    if (store.orders.length === initialLen) {
      res.status(404).json({error: 'الطلب غير موجود'});
      return;
    }
    saveDataStore(store);
    res.json({ok: true, id: orderId});
  });

  app.put('/api/admin/promo', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }

    const {enabled, title, subtitle, discountAmount, durationDays} =
      req.body ?? {};
    const store = ensureDataStore();
    const current = store.promo || DEFAULT_PROMO;

    const nextEnabled =
      typeof enabled === 'boolean' ? enabled : current.enabled !== false;
    const nextTitle =
      typeof title === 'string' && title.trim()
        ? title.trim().slice(0, 120)
        : current.title;
    const nextSubtitle =
      typeof subtitle === 'string' && subtitle.trim()
        ? subtitle.trim().slice(0, 180)
        : current.subtitle;
    const nextDiscount =
      typeof discountAmount === 'number' &&
      Number.isFinite(discountAmount) &&
      discountAmount >= 0
        ? Math.round(discountAmount)
        : current.discountAmount;

    let startedAt = current.startedAt;
    let expiresAt = current.expiresAt;
    if (
      typeof durationDays === 'number' &&
      Number.isFinite(durationDays) &&
      durationDays > 0 &&
      durationDays <= 90
    ) {
      const nowMs = Date.now();
      startedAt = new Date(nowMs).toISOString();
      expiresAt = new Date(
        nowMs + Math.round(durationDays) * 24 * 60 * 60 * 1000
      ).toISOString();
    } else if (nextEnabled && new Date(expiresAt).getTime() <= Date.now()) {
      const nowMs = Date.now();
      startedAt = new Date(nowMs).toISOString();
      expiresAt = new Date(nowMs + 3 * 24 * 60 * 60 * 1000).toISOString();
    }

    const updatedPromo: PromoCampaign = {
      id: `custom-promo-${Date.now()}`,
      title: nextTitle,
      subtitle: nextSubtitle,
      discountAmount: nextDiscount,
      startedAt,
      expiresAt,
      enabled: nextEnabled,
    };

    store.promo = updatedPromo;
    saveDataStore(store);

    res.json({
      ...updatedPromo,
      active: isPromoActiveServer(updatedPromo),
    });
  });

  app.put('/api/admin/apps/:appId', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }

    const appId = String(req.params.appId || '').trim();
    const validApp = ADMIN_APP_BLUEPRINTS.find((bp) => bp.id === appId);
    if (!validApp) {
      res.status(404).json({error: 'التطبيق غير موجود'});
      return;
    }

    const {price, days} = req.body ?? {};
    if (
      typeof price !== 'number' ||
      !Number.isFinite(price) ||
      price < 0 ||
      typeof days !== 'number' ||
      !Number.isFinite(days) ||
      days <= 0 ||
      days > 60
    ) {
      res.status(400).json({error: 'السعر أو مدة التسليم غير صالحة'});
      return;
    }

    const roundedDays = Math.round(days);
    const roundedPrice = Math.round(price);
    const store = ensureDataStore();
    if (!store.appOverrides) store.appOverrides = {};

    store.appOverrides[appId] = {
      price: roundedPrice,
      days: roundedDays,
      timeLabel: formatArabicDaysLabelServer(roundedDays),
    };
    saveDataStore(store);
    res.json({appId, override: store.appOverrides[appId]});
  });

  app.delete('/api/admin/apps/:appId', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }

    const appId = String(req.params.appId || '').trim();
    const store = ensureDataStore();
    if (store.appOverrides && appId in store.appOverrides) {
      delete store.appOverrides[appId];
      saveDataStore(store);
    }
    res.json({ok: true, appId});
  });

  app.delete('/api/admin/users/:id', (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(401).json({error: 'غير مصرح بالدخول'});
      return;
    }

    const userId = String(req.params.id || '').trim();
    const store = ensureDataStore();
    const initialLen = store.users.length;
    store.users = store.users.filter((u) => u.id !== userId);
    if (store.users.length === initialLen) {
      res.status(404).json({error: 'الحساب غير موجود'});
      return;
    }
    saveDataStore(store);
    res.json({ok: true, id: userId});
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    app.use((req, res, next) => {
      if (
        req.path === '/manifest.json' ||
        req.path === '/manifest.webmanifest'
      ) {
        res.setHeader(
          'Content-Type',
          'application/manifest+json; charset=utf-8'
        );
        res.setHeader('Cache-Control', 'no-cache');
      } else if (req.path === '/sw.js' || req.path === '/dev-sw.js') {
        res.setHeader('Service-Worker-Allowed', '/');
        res.setHeader('Cache-Control', 'no-cache');
      } else if (
        req.path === '/' ||
        (req.headers.accept || '').includes('text/html')
      ) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      }
      next();
    });
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '1y',
        immutable: true,
        setHeaders(res, filePath) {
          const base = path.basename(filePath);
          if (base === 'manifest.json' || base === 'manifest.webmanifest') {
            res.setHeader(
              'Content-Type',
              'application/manifest+json; charset=utf-8'
            );
            res.setHeader('Cache-Control', 'no-cache');
          } else if (base === 'sw.js') {
            res.setHeader('Service-Worker-Allowed', '/');
            res.setHeader('Cache-Control', 'no-cache');
          } else if (base === 'index.html' || base.startsWith('workbox-')) {
            res.setHeader(
              'Cache-Control',
              'no-store, no-cache, must-revalidate'
            );
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
