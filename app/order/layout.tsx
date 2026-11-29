import type { Metadata } from 'next'

// Order confirmation / failure pages are private to the buyer: keep them out of search results
export const metadata: Metadata = {
  title: 'Order Status',
  robots: { index: false, follow: false }
}

export default function OrderLayout({ children }: { children: React.ReactNode }) {
  return children
}
