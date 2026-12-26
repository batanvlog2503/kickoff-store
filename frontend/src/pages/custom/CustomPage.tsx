// Trang tự thiết kế áo: xem trước bên trái, chọn màu và họa tiết bên phải
import { useState } from 'react'
import { createDesign, deleteDesign, getMyDesigns, updateDesign } from '../../api/designs.ts'
import { FormField } from '../../components/common/FormField.tsx'
import { Icon } from '../../components/common/Icon.tsx'
import { Spinner } from '../../components/common/Spinner.tsx'
import { JerseyPreview } from '../../components/product/JerseyPreview.tsx'
import { useLoad } from '../../hooks/useLoad.ts'
import { useProductChoice } from '../../hooks/useProductChoice.ts'
import type { Design, DesignInput } from '../../types/design.ts'
import type { Product, ProductOptions } from '../../types/product.ts'
import { formatPrice } from '../../utils/format.ts'
import { SizePicker } from '../product/SizePicker.tsx'
import { DesignControls } from './DesignControls.tsx'
import { SavedDesigns } from './SavedDesigns.tsx'

const newDesign: DesignInput = {
  designName: '',
  pattern: 'SASH',
  bodyColor: '#111111',
  accentColor: '#e21b2d',
  sleeveColor: '#111111',
  customName: '',
  customNumber: '',
}

// Bản nháp giữ trong trình duyệt tới khi đóng tab,
// để khách phải đi đăng nhập giữa chừng thì quay lại không mất công làm lại
const DRAFT_KEY = 'kickoff-design-draft'

function getDraft(): DesignInput {
  const draft = sessionStorage.getItem(DRAFT_KEY)
  return draft ? (JSON.parse(draft) as DesignInput) : newDesign
}

export function CustomPage({
  product,
  userId,
  addToBag,
  reloadBag,
  runForMember,
  openSizeGuide,
}: {
  product: Product // sản phẩm phiên bản CUSTOM, cho biết giá và size còn hàng
  userId: string // '' khi chưa đăng nhập
  addToBag: (options: ProductOptions, quantity: number) => Promise<boolean>
  reloadBag: () => Promise<void>
  runForMember: (action: () => Promise<void>) => Promise<boolean>
  openSizeGuide: () => void
}) {
  const [design, setDesign] = useState<DesignInput>(getDraft)
  const [editingId, setEditingId] = useState('') // '' là đang làm thiết kế mới
  const [side, setSide] = useState<'front' | 'back'>('front')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const { size, variant, availableSizes, setSize } = useProductChoice(product)
  const { data: designs, reload } = useLoad(
    // Chưa đăng nhập thì chưa có thiết kế nào để tải
    async () => (userId ? getMyDesigns() : []),
    userId,
  )

  function change(part: Partial<DesignInput>) {
    const changed = { ...design, ...part }
    setDesign(changed)
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(changed))
    setMessage('')
    // Gõ tên hoặc số thì lật ra sau lưng để thấy chữ
    if (part.customName !== undefined || part.customNumber !== undefined) setSide('back')
  }

  // Lưu thiết kế, trả về id của nó. Để trống tên thì đặt sẵn một tên
  async function save() {
    const input = { ...design, designName: design.designName.trim() || 'My jersey' }
    const saved = editingId ? await updateDesign(editingId, input) : await createDesign(input)
    setDesign(saved)
    setEditingId(saved.id)
    sessionStorage.removeItem(DRAFT_KEY) // đã lưu ở backend nên bỏ bản nháp
    await reload()
    return saved.id
  }

  // Khóa nút trong lúc gửi, để bấm hai lần không thành hai thiết kế
  async function run(action: () => Promise<void>) {
    setBusy(true)
    await runForMember(action) // chưa đăng nhập hoặc lỗi thì App hiện thông báo
    setBusy(false)
  }

  const handleSave = () =>
    run(async () => {
      await save()
      setMessage('Design saved.')
    })

  const handleAddToBag = () =>
    run(async () => {
      if (!variant) return
      // Bước 1: lưu trước, vì giỏ hàng cần id của thiết kế
      const customDesignId = await save()
      // Bước 2: thêm vào giỏ. Tên và số đã nằm trong thiết kế
      const added = await addToBag(
        { variantId: variant.id, customName: '', customNumber: '', customDesignId },
        1,
      )
      if (added) setMessage('Added to your bag.')
    })

  function startNew() {
    setDesign(newDesign)
    setEditingId('')
    setMessage('')
  }

  function edit(saved: Design) {
    setDesign(saved)
    setEditingId(saved.id)
    setMessage('')
    window.scrollTo({ top: 0 })
  }

  const handleDelete = (saved: Design) => {
    if (!window.confirm(`Delete "${saved.designName}"? It will also leave your bag.`)) return
    void run(async () => {
      await deleteDesign(saved.id)
      if (saved.id === editingId) startNew()
      await Promise.all([reload(), reloadBag()])
    })
  }

  const canBuy = variant?.inStock === true

  return (
    <main className="custom-page">
      <div className="detail-layout">
        <div className="custom-stage">
          <JerseyPreview
            look={design}
            side={side}
            name={design.customName}
            number={design.customNumber}
          />
          <div className="segmented">
            <button className={side === 'front' ? 'active' : ''} onClick={() => setSide('front')}>
              FRONT
            </button>
            <button className={side === 'back' ? 'active' : ''} onClick={() => setSide('back')}>
              BACK
            </button>
          </div>
        </div>

        <aside className="product-panel">
          <span className="kicker red">{editingId ? 'EDITING YOUR DESIGN' : 'MAKE IT YOURS'}</span>
          <h1>DESIGN YOUR JERSEY</h1>
          <h2>{formatPrice(variant?.price ?? product.price)}</h2>

          <DesignControls design={design} onChange={change} />
          <SizePicker
            availableSizes={availableSizes}
            value={size}
            onChange={setSize}
            openSizeGuide={openSizeGuide}
          />
          <div className="design-name">
            <FormField
              placeholder="Design name"
              maxLength={50}
              value={design.designName}
              onChange={(designName) => change({ designName })}
            />
          </div>

          <div className="add-row">
            <button
              className="btn red-btn"
              disabled={busy || !canBuy}
              onClick={() => void handleAddToBag()}
            >
              {canBuy ? 'ADD TO BAG' : 'OUT OF STOCK'}{' '}
              {busy ? <Spinner /> : <Icon name="bag" />}
            </button>
            <button className="btn dark" disabled={busy} onClick={() => void handleSave()}>
              SAVE
            </button>
          </div>
          {message && <p className="design-message">{message}</p>}
          {editingId && (
            <button className="text-button" onClick={startNew}>
              + NEW DESIGN
            </button>
          )}
        </aside>
      </div>

      {designs && designs.length > 0 && (
        <SavedDesigns designs={designs} onEdit={edit} onDelete={handleDelete} />
      )}
    </main>
  )
}
