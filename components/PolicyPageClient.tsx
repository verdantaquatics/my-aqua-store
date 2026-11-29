'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ChevronRight, ShieldCheck } from 'lucide-react'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import CartDrawer from '@/components/CartDrawer'
import { useLanguage } from '@/context/LanguageContext'
import { POLICIES, type PolicyKey } from '@/utils/policies'

interface PolicyPageClientProps {
  policyKey: PolicyKey
  title: string
  titleBn: string
  html: string
}

export default function PolicyPageClient({ policyKey, title, titleBn, html }: PolicyPageClientProps) {
  const { t, isBangla } = useLanguage()
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false)
  const heading = isBangla ? titleBn : title

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <Navbar onCartToggle={() => setCartDrawerOpen(true)} />

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-4">
          <Link href="/" className="hover:text-brand-700">{t('nav.home')}</Link>
          <ChevronRight className="h-3 w-3" aria-hidden="true" />
          <span className="text-slate-700">{heading}</span>
        </nav>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10">
          <div className="flex items-center gap-3 pb-5 mb-6 border-b border-slate-100">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950">{heading}</h1>
          </div>

          <div className="rich-text text-sm text-slate-700 leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />
        </div>

        {/* Other policies */}
        <div className="mt-6 flex flex-wrap gap-2">
          {POLICIES.filter((p) => p.key !== policyKey).map((p) => (
            <Link
              key={p.key}
              href={p.path}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:text-brand-700 transition"
            >
              {isBangla ? p.titleBn : p.title}
            </Link>
          ))}
        </div>
      </main>

      <Footer />
      <CartDrawer isOpen={cartDrawerOpen} onClose={() => setCartDrawerOpen(false)} />
    </div>
  )
}
