/**
 * In-app release history shown in Settings › "تغییرات نسخه".
 *
 * RULE: every release adds a new entry at the TOP of this list, with the same
 * version as android/app/build.gradle (versionName / versionCode).
 * scripts/check-version.mjs fails the release build when they don't match,
 * so the app can never ship without its own changelog entry.
 */

export interface ChangelogEntry {
  version: string;
  versionCode: number;
  /** ISO date, YYYY-MM-DD */
  date: string;
  fa: string[];
  en: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.0.10',
    versionCode: 7,
    date: '2026-12-03',
    fa: [
      'بهینه‌سازی سرعت: جابه‌جایی بین بخش‌ها و اسکرول لیست‌ها خیلی روان‌تر شد (انیمیشن‌ها سر جایشان هستند)',
      'لیست‌های بلند آهنگ تکه‌تکه و هنگام اسکرول بارگذاری می‌شوند تا برنامه با کتابخانه‌های بزرگ هنگ نکند',
      'دیگر هر ثانیه کل صفحه از نو ساخته نمی‌شود؛ فقط پلیر و نوار پیشرفت به‌روز می‌شوند',
      'بخش «تغییرات نسخه» حالا تاریخچه‌ی کامل نسخه‌ها را نشان می‌دهد و شماره‌ی نسخه در تنظیمات دیده می‌شود',
    ],
    en: [
      'Performance: much smoother tab switching and scrolling (animations kept)',
      'Long track lists now load in chunks while you scroll, so big libraries no longer freeze the app',
      'The whole screen no longer re-renders on every playback tick; only the player and progress update',
      '"What\'s New" now shows the full version history, and the app version is shown in Settings',
    ],
  },
  {
    version: '1.0.9',
    versionCode: 6,
    date: '2026-12-03',
    fa: [
      'پلیر پایین صفحه حالا یک کادر رنگی و خوانا دارد و دیگر با لیست آهنگ‌ها قاطی نمی‌شود',
      'کاور آهنگ‌های گوشی (عکس داخل فایل) خوانده و نمایش داده می‌شود',
      'نوتیفیکیشن پخش جدید: کارت بزرگ مدیا با کاور یا طرح رنگی هم‌رنگ برنامه، نوار پیشرفت زنده و جابه‌جایی با کشیدن',
      'رفع اجرای دوباره‌ی دکمه‌ی «بعدی» از نوتیفیکیشن',
    ],
    en: [
      'The bottom mini player is now a solid, tinted card that stays readable over the track list',
      'Embedded cover art of songs on your phone is now read and shown',
      'New playback notification: large media card with cover or palette artwork, live progress and seeking',
      'Fixed the notification "Next" button skipping two songs',
    ],
  },
  {
    version: '1.0.8',
    versionCode: 5,
    date: '2026-12-03',
    fa: [
      'رفع خطای «یک خطای غیرمنتظره رخ داد» هنگام باز شدن برنامه',
    ],
    en: [
      'Fixed the "An unexpected error occurred" screen on launch',
    ],
  },
  {
    version: '1.0.7',
    versionCode: 4,
    date: '2026-12-03',
    fa: [
      'اسکن خودکار آهنگ‌های گوشی بهتر شد و فایل‌های بیشتری پیدا می‌شوند',
      'اسکن دوباره هنگام برگشتن به برنامه',
      'صفحه‌ی خطا با جزئیات و دکمه‌ی بازنشانی',
      'سازگاری بیشتر با WebView گوشی‌های قدیمی‌تر',
    ],
    en: [
      'Improved automatic scan of music on your phone; more files are found',
      'Rescan when you come back to the app',
      'Error screen with details and a reset button',
      'Better compatibility with older Android WebViews',
    ],
  },
  {
    version: '1.0.6',
    versionCode: 3,
    date: '2026-12-02',
    fa: [
      'ورود آنی بدون صفحه لودینگ همراه با اسکن خودکار کتابخانه در پس‌زمینه',
      'تم پویای تاریک و روشن بر اساس رنگ کاور با پیش‌نمایش زنده ۳ رنگ',
      'صفحه پخش دوحالته: کاروسل کاور لمسی و گرامافون فلزی واقعی با بازوی متحرک',
      '۵ ویژوالایزر استودیویی، صدای فضایی سه‌بعدی و حالت عملکرد هوشمند',
      'نوتیفیکیشن پخش با دکمه‌های پخش، توقف، بعدی و قبلی',
      'گوگل درایو: وارد کردن آهنگ‌ها و پشتیبان‌گیری از کتابخانه در فضای ابری',
      'اکولایزر تمام‌صفحه ۵ باند با تقویت بیس، ریورب و پریست‌های صوتی',
      'نوار پیشرفت موجی، پشتیبانی از متن هم‌زمان ترانه و انیمیشن‌های روان‌تر',
    ],
    en: [
      'Instant zero-splash startup with background library scanning',
      'Dynamic Dark & Light cover-art themes with 3-color live extraction',
      'Dual Now Playing view: swipeable Cover Carousel & brushed metallic Vinyl Turntable',
      '5 Canvas studio visualizers, 3D Spatial Sound presets, and Performance Mode',
      'Native playback notification with play, pause, next & previous controls',
      'Google Drive: import songs and back up your library to the cloud',
      'Full-screen 5-band Equalizer with bass boost, reverb & sound presets',
      'Wavy seekbar, synced lyrics support and smoother animations throughout',
    ],
  },
];

export const APP_VERSION = CHANGELOG[0].version;
export const APP_VERSION_CODE = CHANGELOG[0].versionCode;

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}
