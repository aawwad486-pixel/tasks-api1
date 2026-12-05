// Numeric error codes with an Arabic and an English message for each one.
export enum ErrorCodeEnum {
  VALIDATION_FAILED = 1000,
  TASK_NOT_FOUND = 1001,
  ROUTE_NOT_FOUND = 1002,
  INVALID_JSON = 1003,
  TOO_MANY_REQUESTS = 1004,
  PAYLOAD_TOO_LARGE = 1005,
  UNSUPPORTED_MEDIA_TYPE = 1006,
  BAD_REQUEST = 1007,
  INTERNAL_ERROR = 1999,
}

type TCodeName = keyof typeof ErrorCodeEnum;

export const errorMessages: Record<TCodeName, { ar: string; en: string }> = {
  VALIDATION_FAILED: { ar: "البيانات المرسلة غير صحيحة", en: "The request data is not valid" },
  TASK_NOT_FOUND: { ar: "المهمة غير موجودة", en: "The task was not found" },
  ROUTE_NOT_FOUND: { ar: "المسار غير موجود", en: "The route was not found" },
  INVALID_JSON: { ar: "صيغة JSON غير صحيحة", en: "The request body is not valid JSON" },
  TOO_MANY_REQUESTS: {
    ar: "عدد الطلبات كبير، حاول مرة أخرى بعد دقيقة",
    en: "Too many requests, try again in a minute",
  },
  PAYLOAD_TOO_LARGE: {
    ar: "حجم البيانات المرسلة أكبر من الحد المسموح (100 KB)",
    en: "The request body is too large (limit: 100 KB)",
  },
  UNSUPPORTED_MEDIA_TYPE: {
    ar: "نوع أو ترميز البيانات المرسلة غير مدعوم",
    en: "The content type or character set of the request is not supported",
  },
  BAD_REQUEST: { ar: "الطلب غير صحيح", en: "The request is not valid" },
  INTERNAL_ERROR: { ar: "حدث خطأ داخلي في الخادم", en: "An internal server error occurred" },
};

export class GlobalError extends Error {
  constructor(
    public readonly code: ErrorCodeEnum,
    public readonly status: number,
    public readonly details: unknown = null,
  ) {
    super(ErrorCodeEnum[code]);
    this.name = "GlobalError";
  }
}

export function messagesFor(code: ErrorCodeEnum): { ar: string; en: string } {
  return errorMessages[ErrorCodeEnum[code] as TCodeName];
}
