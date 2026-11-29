import { policyRoute } from '@/utils/policy-page'

// Cached on the CDN; refreshed hourly and whenever settings are saved
export const revalidate = 3600

const route = policyRoute('shipping')
export const generateMetadata = route.generateMetadata
export default route.Page
