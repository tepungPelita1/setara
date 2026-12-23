// Stable error codes raised by the data layer (same names as the database RPCs)
// and the Malay message shown for each.

export const ERROR_MESSAGES = {
  SETARA_NOT_SIGNED_IN: "Sesi anda dah tamat. Sila log masuk semula.",
  SETARA_BAD_CREDENTIALS: "Username atau password salah.",
  SETARA_WEAK_PASSWORD: "Password mesti sekurang-kurangnya 8 aksara.",
  SETARA_SAME_PASSWORD: "Password baharu mesti berbeza daripada password sekarang.",
  SETARA_USERNAME_TAKEN: "Username ini dah digunakan.",
  SETARA_NOT_OCCUPANT: "Akaun anda tidak aktif. Hubungi admin rumah.",
  SETARA_NOT_ADMIN: "Hanya admin boleh buat tindakan ini.",
  SETARA_NOT_OWNER: "Anda hanya boleh bayar bil anda sendiri.",
  SETARA_NOT_FOUND: "Rekod tidak dijumpai. Muat semula halaman dan cuba lagi.",
  SETARA_ALREADY_PAID: "Bil ini dah ditanda Dibayar.",
  SETARA_ALREADY_VOIDED: "Bayaran ini dah pun diset semula.",
  SETARA_BILL_PENDING: "Jumlah bil ini belum diisi oleh admin.",
  SETARA_BILL_LOCKED: "Jumlah bil dah dikunci kerana ada bayaran yang dihantar.",
  SETARA_INVALID_AMOUNT: "Jumlah tidak sah.",
  SETARA_INVALID_DATE: "Tarikh tidak sah.",
  SETARA_INVALID_MONTH: "Bil hanya boleh dicipta untuk bulan ini atau bulan depan.",
  SETARA_NO_OCCUPANTS: "Tiada penghuni aktif untuk dibahagikan bil.",
  SETARA_REASON_REQUIRED: "Sebab wajib diisi.",
  SETARA_FILE_MISSING: "Fail tidak dijumpai. Sila muat naik semula.",
  SETARA_FILE_TYPE: "Jenis fail tidak disokong. Guna JPG, PNG, WebP atau PDF.",
  SETARA_FILE_TOO_LARGE: "Fail terlalu besar.",
  SETARA_LAST_ADMIN: "Mesti ada sekurang-kurangnya seorang admin aktif.",
  SETARA_IS_RECIPIENT: "Penghuni ini penerima bayaran. Tukar penerima dulu.",
  SETARA_SELF_DEACTIVATE: "Anda tak boleh nyahaktif akaun sendiri.",
  SETARA_RECIPIENT_NOT_ADMIN: "Penerima bayaran mesti admin yang aktif.",
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export class DataError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
    this.name = "DataError";
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof DataError) return ERROR_MESSAGES[error.code];
  return "Ada masalah. Sila cuba lagi.";
}
