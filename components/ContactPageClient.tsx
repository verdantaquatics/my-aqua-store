'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import CartDrawer from '@/components/CartDrawer'
import { useStore } from '@/context/StoreContext'
import { useLanguage } from '@/context/LanguageContext'
import { formatGoogleMapsEmbedUrl } from '@/utils/map'
import { formatExternalUrl } from '@/utils/url'
import { 
  Phone, Mail, MapPin, Send, CheckCircle2, AlertCircle, 
  Clock, MessageSquare, ChevronRight, Loader2, MessageCircle, Share2, ArrowRight
} from 'lucide-react'
import http from '@/utils/http'

// Helper for formatting WhatsApp URL
function getWhatsAppUrl(num: string, storeName: string) {
  const digits = num.replace(/\D/g, '')
  const cleanNumber = digits.startsWith('01') ? '88' + digits : digits
  const text = encodeURIComponent(`Hello ${storeName}, I am contacting you from your website.`)
  return `https://wa.me/${cleanNumber}?text=${text}`
}

export default function ContactPageClient() {
  const { settings } = useStore()
  const { t, isBangla } = useLanguage()
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')

  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const socialLinks = [
    {
      key: 'facebook',
      name: 'Facebook',
      url: formatExternalUrl(settings.social_facebook),
      color: 'hover:border-[#1877F2] hover:text-[#1877F2]',
      icon: (
        <svg className="h-3.5 w-3.5 fill-[#1877F2]" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
      )
    },
    {
      key: 'instagram',
      name: 'Instagram',
      url: formatExternalUrl(settings.social_instagram),
      color: 'hover:border-[#E4405F] hover:text-[#E4405F]',
      icon: (
        <svg className="h-3.5 w-3.5 fill-[#E4405F]" viewBox="0 0 24 24">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
        </svg>
      )
    },
    {
      key: 'youtube',
      name: 'YouTube',
      url: formatExternalUrl(settings.social_youtube),
      color: 'hover:border-[#FF0000] hover:text-[#FF0000]',
      icon: (
        <svg className="h-3.5 w-3.5 fill-[#FF0000]" viewBox="0 0 24 24">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
        </svg>
      )
    },
    {
      key: 'tiktok',
      name: 'TikTok',
      url: formatExternalUrl(settings.social_tiktok),
      color: 'hover:border-black hover:text-black',
      icon: (
        <svg className="h-3.5 w-3.5 fill-slate-900" viewBox="0 0 24 24">
          <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 2.89 3.5 2.72 1.55-.06 2.87-1.13 3.16-2.65.1-.47.13-.96.13-1.44V.02z"/>
        </svg>
      )
    },
    {
      key: 'twitter',
      name: 'X (Twitter)',
      url: formatExternalUrl(settings.social_twitter),
      color: 'hover:border-slate-800 hover:text-slate-900',
      icon: (
        <svg className="h-3.5 w-3.5 fill-slate-900" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
      )
    },
    {
      key: 'linkedin',
      name: 'LinkedIn',
      url: formatExternalUrl(settings.social_linkedin),
      color: 'hover:border-[#0A66C2] hover:text-[#0A66C2]',
      icon: (
        <svg className="h-3.5 w-3.5 fill-[#0A66C2]" viewBox="0 0 24 24">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.64a1.66 1.66 0 0 0-1.66 1.66c0 .92.74 1.66 1.66 1.66.92 0 1.66-.74 1.66-1.66 0-.92-.74-1.66-1.66-1.66z"/>
        </svg>
      )
    }
  ].filter((item) => Boolean(item.url && item.url.trim()))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')

    if (!name.trim() || !phone.trim() || !message.trim()) {
      setErrorMsg(isBangla ? 'অনুগ্রহ করে নাম, ফোন নম্বর এবং বার্তা প্রদান করুন।' : 'Please fill in your name, phone number, and message.')
      return
    }

    if (phone.trim().length < 11) {
      setErrorMsg(isBangla ? 'সঠিক ১১ ডিজিটের ফোন নম্বর লিখুন।' : 'Please enter a valid 11-digit phone number.')
      return
    }

    setLoading(true)

    try {
      const response = await http.post('/api/contact', {
        name,
        phone,
        email: email.trim() || null,
        subject: subject.trim() || 'General Inquiry',
        message
      })

      if (response.data?.success) {
        setSubmitted(true)
        setName('')
        setPhone('')
        setEmail('')
        setSubject('')
        setMessage('')
      } else {
        setErrorMsg(response.data?.error || (isBangla ? 'বার্তা পাঠাতে সমস্যা হয়েছে।' : 'Failed to send message.'))
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || (isBangla ? 'বার্তা পাঠাতে সমস্যা হয়েছে। আবার চেষ্টা করুন।' : 'Error sending message. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800">
      <Navbar onCartToggle={() => setCartDrawerOpen(true)} />

      {/* Hero */}
      <section className="bg-slate-950 text-white py-14 sm:py-20 relative overflow-hidden">
        {/* Faded decorative background: a small resized copy is plenty at 25% opacity */}
        <Image src={settings.hero_image_url || '/logo.jpeg'} alt="" fill sizes="100vw" quality={40} className="z-0 opacity-25 object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/90 to-transparent z-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            <Link href="/" className="hover:text-brand-400">{t('nav.home')}</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-brand-400">{t('contact.title')}</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-5xl text-white">
            {t('contact.title')}
          </h1>
          <p className="mt-3 text-sm text-slate-300 max-w-xl">
            {t('contact.subtitle')}
          </p>
        </div>
      </section>

      {/* Main Container */}
      <main className="flex-1 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left: Contact Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600">
                <MessageSquare className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-950">{t('contact.send_message')}</h2>
                <p className="text-xs text-slate-500">{isBangla ? 'আমাদের সহায়তা টিম খুব দ্রুত আপনার সাথে যোগাযোগ করবে' : 'Our support team will get back to you as soon as possible'}</p>
              </div>
            </div>

            {submitted ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3 animate-fade-in">
                <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                <h3 className="text-sm font-bold text-emerald-950">{t('contact.message_sent')}</h3>
                <p className="text-xs text-emerald-700 leading-relaxed max-w-md mx-auto">
                  {isBangla ? 'আপনার বার্তাটি গ্রহণ করা হয়েছে। আমরা দ্রুত আপনার সাথে যোগাযোগ করব।' : 'Thank you for reaching out! We have received your message and will get back to you via phone or email shortly.'}
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 inline-block rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition shadow"
                >
                  {isBangla ? 'আরেকটি বার্তা পাঠান' : 'Send Another Message'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMsg && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs font-semibold">
                    <AlertCircle className="h-4 w-4 flex-shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 uppercase">{t('contact.name')} *</label>
                    <input
                      type="text"
                      required
                      placeholder={isBangla ? 'আপনার নাম' : 'John Doe'}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 uppercase">{t('contact.phone')} *</label>
                    <input
                      type="tel"
                      required
                      placeholder="017XXXXXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 uppercase">{t('contact.email')}</label>
                    <input
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 uppercase">{t('contact.subject')}</label>
                    <input
                      type="text"
                      placeholder={isBangla ? 'বিষয় বা প্রশ্ন' : 'e.g. Order Inquiry'}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase">{t('contact.message')} *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder={isBangla ? 'আপনার বার্তা বিস্তারিত লিখুন...' : 'Write your message, question, or request in detail...'}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 transition-all leading-relaxed"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center justify-center gap-2 w-full sm:w-auto rounded-xl bg-brand-600 px-8 py-3.5 text-xs font-bold text-white shadow-md hover:bg-brand-500 disabled:bg-slate-400 transition-all"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{t('contact.sending')}</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>{t('contact.send_btn')}</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Right: Direct Store Info, WhatsApp & Social Channels */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
              <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
                {t('contact.contact_info')}
              </h2>

              <div className="space-y-4 text-xs">
                {settings.contact_phone && (
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600">
                      <Phone className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{isBangla ? 'ফোন সহায়তা' : 'Phone Support'}</p>
                      <a href={`tel:${settings.contact_phone.replace(/\s+/g, '')}`} className="text-slate-600 hover:text-brand-600 transition mt-0.5 block">
                        {settings.contact_phone}
                      </a>
                    </div>
                  </div>
                )}

                {settings.contact_whatsapp && (
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                      <MessageCircle className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{isBangla ? 'হোয়াটসঅ্যাপ সরাসরি চ্যাট' : 'WhatsApp Direct Chat'}</p>
                      <a
                        href={getWhatsAppUrl(settings.contact_whatsapp, settings.store_name)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-700 font-bold hover:underline mt-0.5 inline-flex items-center gap-1.5"
                      >
                        <span>{settings.contact_whatsapp}</span>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 py-0.2 rounded font-semibold">{isBangla ? 'অনলাইন চ্যাট' : 'Chat Online'}</span>
                      </a>
                    </div>
                  </div>
                )}

                {settings.contact_email && (
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{isBangla ? 'ইমেইল সহায়তা' : 'Email Support'}</p>
                      <a href={`mailto:${settings.contact_email}`} className="text-slate-600 hover:text-brand-600 transition mt-0.5 block">
                        {settings.contact_email}
                      </a>
                    </div>
                  </div>
                )}

                {settings.contact_address && (
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{isBangla ? 'দোকানের ঠিকানা' : 'Store Address'}</p>
                      <p className="text-slate-600 mt-0.5 leading-relaxed">{settings.contact_address}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Social Channels */}
              {socialLinks.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <p className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                    <Share2 className="h-3.5 w-3.5 text-brand-600" /> {isBangla ? 'সোশ্যাল মিডিয়ায় যুক্ত হোন' : 'Connect on Social Media'}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {socialLinks.map((s) => (
                      <a
                        key={s.key}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition shadow-xs ${s.color}`}
                      >
                        <span className="flex-shrink-0">{s.icon}</span>
                        <span>{s.name}</span>
                        <ArrowRight className="h-3 w-3 opacity-50 ml-0.5" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Google Map */}
            {settings.google_map_embed_url && (
              <div className="rounded-2xl overflow-hidden border border-slate-200 aspect-video shadow-sm bg-slate-100">
                <iframe
                  src={formatGoogleMapsEmbedUrl(settings.google_map_embed_url)}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  title="Store Location Map"
                />
              </div>
            )}
          </div>

        </div>
      </main>

      <Footer />
      <CartDrawer isOpen={cartDrawerOpen} onClose={() => setCartDrawerOpen(false)} />
    </div>
  )
}
