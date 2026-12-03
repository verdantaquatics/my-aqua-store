import { ClassicThemeScope } from '@/context/StoreContext'

// The dashboard always uses the Classic look, whatever storefront theme is chosen
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <ClassicThemeScope>{children}</ClassicThemeScope>
}
