// Trang chủ: ghép các khối lại
import type { Page } from '../../types/navigation.ts'
import type { Product } from '../../types/product.ts'
import { CollectionsSection } from './CollectionsSection.tsx'
import { DiscoverySection } from './DiscoverySection.tsx'
import { HeroSection } from './HeroSection.tsx'
import { ServiceStrip } from './ServiceStrip.tsx'
import { StorySection } from './StorySection.tsx'
import { TrendingSection } from './TrendingSection.tsx'

export function HomePage({
  go,
  openProduct,
  wishlist,
  toggleWish,
  quickView,
  addToBag,
}: {
  go: (p: Page) => void
  openProduct: (p: Product) => void
  wishlist: number[]
  toggleWish: (id: number) => void
  quickView: (p: Product) => void
  addToBag: (p: Product) => void
}) {
  return (
    <main>
      <HeroSection go={go} />
      <CollectionsSection go={go} />
      <DiscoverySection
        go={go}
        openProduct={openProduct}
        wishlist={wishlist}
        toggleWish={toggleWish}
        quickView={quickView}
        addToBag={addToBag}
      />
      <TrendingSection go={go} openProduct={openProduct} wishlist={wishlist} toggleWish={toggleWish} />
      <StorySection />
      <ServiceStrip />
    </main>
  )
}
