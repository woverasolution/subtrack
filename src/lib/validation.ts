import { z } from "zod";

export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(120, "Name is too long."),
  description: z
    .string()
    .trim()
    .max(500, "Description is too long.")
    .optional()
    .or(z.literal("")),
});

export type ProductInput = z.infer<typeof productSchema>;

const priceField = z
  .string()
  .trim()
  .min(1, "Required")
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), {
    message: "Use a number with up to 2 decimals.",
  })
  .refine((v) => Number(v) >= 0, { message: "Must be 0 or greater." });

export const tierSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(60, "Name is too long."),
  priceMonthly: priceField,
  priceQuarterly: priceField,
  priceBiannual: priceField,
  priceAnnual: priceField,
});

export type TierInput = z.infer<typeof tierSchema>;

export const clientSchema = z.object({
  name: z.string().trim().min(2, "Company name is required.").max(160),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

const phoneRegex = /^\+?\d{9,15}$/;

const contactBaseSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  role: z.string().trim().max(60).optional().or(z.literal("")),
  email: z.string().trim().max(160).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  isPrimary: z.boolean().optional().default(false),
});

export const contactSchema = contactBaseSchema.superRefine((data, ctx) => {
  const hasEmail = data.email && data.email.length > 0;
  const hasPhone = data.phone && data.phone.length > 0;

  if (!hasEmail && !hasPhone) {
    ctx.addIssue({
      code: "custom",
      path: ["email"],
      message: "Provide an email or a phone number.",
    });
  }

  if (hasEmail && !z.string().email().safeParse(data.email).success) {
    ctx.addIssue({
      code: "custom",
      path: ["email"],
      message: "Enter a valid email.",
    });
  }

  if (hasPhone) {
    const normalized = data.phone!.replace(/[\s-]/g, "");
    if (!phoneRegex.test(normalized)) {
      ctx.addIssue({
        code: "custom",
        path: ["phone"],
        message: "Enter a valid phone number (digits, optional +).",
      });
    }
  }
});

export type ContactInput = z.infer<typeof contactSchema>;

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.");

export const subscriptionSchema = z.object({
  tierId: z.string().uuid("Pick a tier."),
  billingCycle: z.enum(["monthly", "quarterly", "biannual", "annual"]),
  startDate: isoDate,
});

export type SubscriptionInput = z.infer<typeof subscriptionSchema>;

const amountField = z
  .string()
  .trim()
  .min(1, "Required")
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), {
    message: "Use a number with up to 2 decimals.",
  })
  .refine((v) => Number(v) >= 0, { message: "Must be 0 or greater." });

export const paymentSchema = z
  .object({
    amountEtb: amountField,
    paidAt: isoDate,
    periodStart: isoDate,
    periodEnd: isoDate,
    method: z.string().trim().max(60).optional().or(z.literal("")),
    notes: z.string().trim().max(500).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.periodEnd <= data.periodStart) {
      ctx.addIssue({
        code: "custom",
        path: ["periodEnd"],
        message: "Period end must be after period start.",
      });
    }
  });

export type PaymentInput = z.infer<typeof paymentSchema>;

export const paymentEditSchema = z.object({
  amountEtb: amountField,
  paidAt: isoDate,
  method: z.string().trim().max(60).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export type PaymentEditInput = z.infer<typeof paymentEditSchema>;

const ownerNotificationBase = z.object({
  type: z.enum(["email", "phone"]),
  value: z.string().trim().min(1, "Required"),
  label: z.string().trim().max(60).optional().or(z.literal("")),
});

export const ownerNotificationSchema = ownerNotificationBase.superRefine(
  (data, ctx) => {
    if (data.type === "email") {
      if (!z.string().email().safeParse(data.value).success) {
        ctx.addIssue({
          code: "custom",
          path: ["value"],
          message: "Enter a valid email.",
        });
      }
    } else {
      const normalized = data.value.replace(/[\s-]/g, "");
      if (!/^\+?\d{9,15}$/.test(normalized)) {
        ctx.addIssue({
          code: "custom",
          path: ["value"],
          message: "Enter a valid phone number (digits, optional +).",
        });
      }
    }
  },
);

export type OwnerNotificationInput = z.infer<typeof ownerNotificationSchema>;

export const appSettingsSchema = z.object({
  gracePeriodDays: z
    .string()
    .trim()
    .min(1, "Required")
    .refine((v) => /^\d+$/.test(v), { message: "Enter a whole number." })
    .transform((v) => Number.parseInt(v, 10))
    .pipe(
      z
        .number()
        .int()
        .min(0, "Must be 0 or greater.")
        .max(365, "Must be 365 or fewer."),
    ),
});

export type AppSettingsInput = z.infer<typeof appSettingsSchema>;
