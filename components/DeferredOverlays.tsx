'use client'

import dynamic from 'next/dynamic'
import { useCustomer } from '@/context/CustomerContext'

// Popups that most visitors never open: their code is only downloaded when needed,
// keeping it out of the JavaScript every page loads up front.
const AuthModal = dynamic(() => import('@/components/AuthModal'), { ssr: false })
const PromoBanner = dynamic(() => import('@/components/PromoBanner'), { ssr: false })

export function LazyAuthModal() {
  const { authModalOpen } = useCustomer()
  return authModalOpen ? <AuthModal /> : null
}

export function LazyPromoBanner({ banner }: { banner: any }) {
  return banner ? <PromoBanner banner={banner} /> : null
}
