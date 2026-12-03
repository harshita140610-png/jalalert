export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateIndianMobile(mobile: string): boolean {
  const cleaned = mobile.replace(/[\s\-+]/g, '');
  if (/^(91)?[6-9]\d{9}$/.test(cleaned)) {
    return true;
  }
  return false;
}

export function normalizeIndianMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  return mobile.trim();
}

export function validatePinCode(pin: string): boolean {
  return /^48[23]\d{3}$/.test(pin.trim()) || /^\d{6}$/.test(pin.trim());
}

export function validateEmail(email: string): boolean {
  if (!email.trim()) return true; // optional where noted
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateImageFile(file: File): { valid: boolean; reason?: 'type' | 'size' } {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
    return { valid: false, reason: 'type' };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { valid: false, reason: 'size' };
  }
  return { valid: true };
}
