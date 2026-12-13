/** Maps Firebase Auth error codes to user-facing Turkish messages. Returns null for silent cases. */
export function authErrorMessage(err: any): string | null {
  const code: string = err?.code || "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return null;
    case "auth/popup-blocked":
      return "Tarayıcınız giriş penceresini engelledi. Lütfen açılır pencerelere izin verin.";
    case "auth/operation-not-allowed":
      return "Bu giriş yöntemi şu anda kullanılamıyor. Lütfen Google ile giriş yapın.";
    case "auth/email-already-in-use":
      return "Bu e-posta adresiyle zaten bir hesap var. Giriş yapmayı deneyin.";
    case "auth/invalid-email":
      return "Geçerli bir e-posta adresi girin.";
    case "auth/weak-password":
      return "Şifre en az 6 karakter olmalı.";
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-credential":
      return "E-posta veya şifre hatalı.";
    case "auth/too-many-requests":
      return "Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.";
    case "auth/network-request-failed":
      return "Ağ bağlantısı kurulamadı. İnternet bağlantınızı kontrol edin.";
    case "auth/unauthorized-domain":
      return "Bu alan adı giriş için yetkilendirilmemiş.";
    default:
      return "Giriş işlemi tamamlanamadı. Lütfen tekrar deneyin.";
  }
}
