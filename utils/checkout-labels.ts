import type { CheckoutLabelKey, CheckoutLabels } from '@/utils/settings'

export type CheckoutLang = 'en' | 'bn'

/** Amounts that can be placed in a label with {delivery}, {balance} and {total} */
export interface CheckoutLabelValues {
  delivery: string
  balance: string
  total: string
}

interface LabelContext {
  // COD needs the delivery charge paid in advance (Settings > Payment)
  prepayDelivery: boolean
}

export const CHECKOUT_LABEL_FIELDS: Array<{ key: CheckoutLabelKey; label: string; multiline: boolean; hint?: string }> = [
  { key: 'cod_title', label: 'Cash on Delivery: title', multiline: false },
  { key: 'cod_desc', label: 'Cash on Delivery: description', multiline: true },
  { key: 'bkash_personal_title', label: 'bKash Send Money: title', multiline: false },
  { key: 'bkash_personal_desc', label: 'bKash Send Money: description', multiline: true },
  { key: 'bkash_title', label: 'bKash Online Payment (merchant): title', multiline: false },
  { key: 'bkash_desc', label: 'bKash Online Payment (merchant): description', multiline: true },
  { key: 'secure_badge', label: 'Trust note under the order summary', multiline: true, hint: 'A link to the Refund Policy is added after it.' }
]

const DEFAULTS: Record<CheckoutLang, (ctx: LabelContext) => Record<CheckoutLabelKey, string>> = {
  en: ({ prepayDelivery }) => ({
    cod_title: prepayDelivery ? 'Cash on Delivery (delivery fee in advance)' : 'Cash on Delivery',
    cod_desc: prepayDelivery
      ? 'Pay the {delivery} delivery charge in advance with bKash to confirm your order, then pay the remaining {balance} in cash when the parcel arrives.'
      : 'Pay the full {total} in cash when you receive the parcel. Nothing to pay now.',
    bkash_personal_title: 'bKash Send Money',
    bkash_personal_desc:
      'Send {total} to our bKash number (shown in the next step) and enter the transaction ID (TrxID). We verify every payment before confirming your order.',
    bkash_title: 'bKash Online Payment',
    bkash_desc: "Pay {total} now on bKash's own secure payment page and get an instant receipt.",
    secure_badge: 'Every order is covered by our Return & Refund Policy.'
  }),
  bn: ({ prepayDelivery }) => ({
    cod_title: prepayDelivery ? 'ক্যাশ অন ডেলিভারি (ডেলিভারি চার্জ অগ্রিম)' : 'ক্যাশ অন ডেলিভারি',
    cod_desc: prepayDelivery
      ? 'অর্ডার কনফার্ম করতে ডেলিভারি চার্জ {delivery} বিকাশে অগ্রিম পরিশোধ করুন। বাকি {balance} পার্সেল হাতে পেয়ে নগদে পরিশোধ করবেন।'
      : 'পার্সেল হাতে পেয়ে মোট {total} নগদে পরিশোধ করুন। এখন কিছু পরিশোধ করতে হবে না।',
    bkash_personal_title: 'বিকাশ সেন্ড মানি',
    bkash_personal_desc:
      'পরের ধাপে দেখানো আমাদের বিকাশ নম্বরে {total} সেন্ড মানি করুন এবং ট্রানজেকশন আইডি (TrxID) দিন। প্রতিটি পেমেন্ট যাচাই করে আমরা অর্ডার কনফার্ম করি।',
    bkash_title: 'বিকাশ অনলাইন পেমেন্ট',
    bkash_desc: 'বিকাশের নিজস্ব নিরাপদ পেমেন্ট পেজে এখনই {total} পরিশোধ করুন এবং সাথে সাথে রসিদ পান।',
    secure_badge: 'প্রতিটি অর্ডার আমাদের রিটার্ন ও রিফান্ড নীতির আওতাভুক্ত।'
  })
}

export function defaultCheckoutLabel(key: CheckoutLabelKey, lang: CheckoutLang, ctx: LabelContext): string {
  return DEFAULTS[lang](ctx)[key]
}

/** The admin's text for this label if set, otherwise the default, with amounts filled in */
export function resolveCheckoutLabel(
  labels: CheckoutLabels | null | undefined,
  key: CheckoutLabelKey,
  lang: CheckoutLang,
  ctx: LabelContext,
  values?: CheckoutLabelValues
): string {
  const custom = labels?.[`${key}_${lang}`]?.trim()
  const text = custom || defaultCheckoutLabel(key, lang, ctx)
  if (!values) return text
  return text
    .replace(/\{delivery\}/g, values.delivery)
    .replace(/\{balance\}/g, values.balance)
    .replace(/\{total\}/g, values.total)
}
