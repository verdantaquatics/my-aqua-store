import { describeDeliveryCharges } from '@/utils/delivery'

export type PolicyKey = 'refund' | 'terms' | 'privacy' | 'shipping'

export interface PolicyMeta {
  key: PolicyKey
  column: 'policy_refund' | 'policy_terms' | 'policy_privacy' | 'policy_shipping'
  path: string
  title: string
  titleBn: string
  description: string
}

export const POLICIES: PolicyMeta[] = [
  {
    key: 'refund',
    column: 'policy_refund',
    path: '/refund-policy',
    title: 'Return & Refund Policy',
    titleBn: 'রিটার্ন ও রিফান্ড নীতি',
    description: 'Dead-on-arrival guarantee for live plants and livestock, damaged item claims, refunds and replacements.'
  },
  {
    key: 'shipping',
    column: 'policy_shipping',
    path: '/shipping-policy',
    title: 'Shipping & Delivery Policy',
    titleBn: 'শিপিং ও ডেলিভারি নীতি',
    description: 'Delivery charges, delivery areas, courier partners and how orders are packed and shipped across Bangladesh.'
  },
  {
    key: 'terms',
    column: 'policy_terms',
    path: '/terms',
    title: 'Terms & Conditions',
    titleBn: 'শর্তাবলী',
    description: 'The terms that apply when you browse and order from our online store.'
  },
  {
    key: 'privacy',
    column: 'policy_privacy',
    path: '/privacy-policy',
    title: 'Privacy Policy',
    titleBn: 'গোপনীয়তা নীতি',
    description: 'What personal information we collect when you order, how we use it and how we keep it safe.'
  }
]

export function getPolicyMeta(key: PolicyKey): PolicyMeta {
  return POLICIES.find((p) => p.key === key)!
}

interface PolicySettings {
  store_name: string
  contact_phone?: string
  contact_whatsapp?: string
  contact_email?: string
  delivery_mode?: string
  delivery_charge_flat?: number | string
  delivery_charge_inside_dhaka?: number | string
  delivery_charge_outside_dhaka?: number | string
  shipping_zone_1_label?: string
  shipping_zone_2_label?: string
  store_city_name?: string
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function contactLine(s: PolicySettings): string {
  const parts: string[] = []
  const phone = s.contact_phone || s.contact_whatsapp
  if (phone) parts.push(`phone/WhatsApp <strong>${escapeHtml(phone)}</strong>`)
  if (s.contact_email) parts.push(`email <strong>${escapeHtml(s.contact_email)}</strong>`)
  parts.push('the <a href="/contact">contact page</a>')
  return parts.join(', ')
}

/**
 * Starting drafts shown until the shop owner writes their own text in
 * Settings > Policies. They describe common practice for Bangladeshi aquarium
 * stores and must be reviewed by the owner.
 */
export function defaultPolicyHtml(key: PolicyKey, s: PolicySettings): string {
  const store = escapeHtml(s.store_name || 'our store')
  const contact = contactLine(s)
  const delivery = escapeHtml(describeDeliveryCharges(s))

  switch (key) {
    case 'refund':
      return `<p>We want every plant, animal and product to reach you healthy and in working order. This policy explains what happens if it does not.</p>
<h3>Live plants, moss and livestock (dead on arrival)</h3>
<ul>
<li>Please record an <strong>unboxing video</strong> from the moment you open the parcel.</li>
<li>Report any dead-on-arrival (DOA) or badly damaged item within <strong>24 hours of delivery</strong> via ${contact}, with the video and your order number.</li>
<li>After we verify the claim we will send a <strong>free replacement</strong> with your next order or a <strong>refund</strong> for the affected item, as you prefer.</li>
<li>Live plants naturally melt or change colour while adapting to a new tank. This is normal and is not covered once the item has arrived alive.</li>
</ul>
<h3>Equipment and dry goods</h3>
<ul>
<li>Items that arrive damaged, faulty or different from what you ordered can be reported within <strong>3 days of delivery</strong> with photos or a video.</li>
<li>Unused items in their original packaging can be returned within 3 days if you changed your mind; the return delivery charge is paid by the customer.</li>
<li>Consumables (fertilizers, food, water conditioners, substrate) cannot be returned once opened.</li>
</ul>
<h3>How refunds are paid</h3>
<p>Approved refunds are sent to your bKash number within <strong>3 working days</strong>. Advance payments (for example the delivery charge) are refunded in full if we cancel or cannot fulfil your order.</p>
<h3>Cancelling an order</h3>
<p>You can cancel free of charge before the order is handed to the courier. Contact us as soon as possible via ${contact}.</p>`

    case 'shipping':
      return `<p>${store} delivers all over Bangladesh through trusted courier partners.</p>
<h3>Delivery charges</h3>
<p>${delivery}. The exact charge is shown at checkout before you place the order.</p>
<h3>Delivery time</h3>
<ul>
<li>Orders are usually packed and handed to the courier within 1 working day.</li>
<li>Delivery normally takes 1–3 days inside the city and 2–5 days elsewhere, depending on the courier and your location.</li>
<li>You can follow your parcel any time on the <a href="/track">Track Order</a> page.</li>
</ul>
<h3>Packing of live plants and livestock</h3>
<p>Live items are packed to survive the journey (wet packing, insulated where needed). Please be available to receive the parcel and unpack it as soon as it arrives.</p>
<h3>Questions</h3>
<p>Contact us via ${contact}.</p>`

    case 'terms':
      return `<p>By browsing or placing an order on ${store} you agree to these terms.</p>
<h3>Orders and prices</h3>
<ul>
<li>All prices are in Bangladeshi Taka (৳) and include the item price only; the delivery charge is shown separately at checkout.</li>
<li>An order is confirmed once we accept it (and, where required, receive the advance payment). We may cancel an order if an item is out of stock or the price was shown in error, and any payment will be refunded in full.</li>
<li>Photos are representative. Live plants and animals vary naturally in size, shape and colour.</li>
</ul>
<h3>Payment</h3>
<p>Payment options are shown at checkout (for example cash on delivery and bKash). For bKash Send Money, please enter the correct transaction ID so we can confirm your payment.</p>
<h3>Returns and refunds</h3>
<p>See our <a href="/refund-policy">Return &amp; Refund Policy</a>.</p>
<h3>Responsible keeping</h3>
<p>Live plants and animals must not be released into natural waterways.</p>
<h3>Contact</h3>
<p>Questions about these terms: ${contact}.</p>`

    case 'privacy':
      return `<p>This policy explains what personal information ${store} collects and how it is used.</p>
<h3>What we collect</h3>
<ul>
<li><strong>Order details:</strong> your name, phone number, delivery address, email (optional) and the items you order.</li>
<li><strong>Payment details:</strong> bKash transaction IDs or payment confirmations. We never see or store your bKash PIN.</li>
<li><strong>Account details:</strong> if you create an account, your login email and order history.</li>
<li><strong>Website usage:</strong> we use analytics and advertising tools (such as the Meta Pixel) that use cookies to measure visits and the performance of our ads.</li>
</ul>
<h3>How we use it</h3>
<ul>
<li>To process, deliver and support your orders, including sharing your name, phone and address with our courier partner.</li>
<li>To send order confirmations, invoices and delivery updates by email or phone.</li>
<li>To improve our store and our advertising.</li>
</ul>
<p>We do not sell your personal information.</p>
<h3>Your choices</h3>
<p>You can ask us to view, correct or delete your information at any time via ${contact}. You can block cookies in your browser settings.</p>`
  }
}
