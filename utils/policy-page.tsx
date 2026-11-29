import type { Metadata } from 'next'
import { getStoreSettings } from '@/utils/settings'
import { defaultPolicyHtml, getPolicyMeta, type PolicyKey } from '@/utils/policies'
import { sanitizeRichText } from '@/utils/sanitize'
import { buildPageMetadata } from '@/utils/seo'
import PolicyPageClient from '@/components/PolicyPageClient'

/** Shared metadata + page for /refund-policy, /shipping-policy, /terms and /privacy-policy */
export function policyRoute(key: PolicyKey) {
  const meta = getPolicyMeta(key)

  async function generateMetadata(): Promise<Metadata> {
    const settings = await getStoreSettings()
    return buildPageMetadata({
      title: meta.title,
      description: `${meta.description} ${settings.store_name}, Bangladesh.`,
      path: meta.path,
      storeName: settings.store_name,
      image: settings.logo_url
    })
  }

  async function Page() {
    const settings = await getStoreSettings()
    const custom = String((settings as any)[meta.column] || '').trim()
    const html = sanitizeRichText(custom || defaultPolicyHtml(key, settings))
    return (
      <PolicyPageClient
        policyKey={key}
        title={meta.title}
        titleBn={meta.titleBn}
        html={html}
      />
    )
  }

  return { generateMetadata, Page }
}
