import type { Design, DesignInput } from '../types/design.ts'
import { apiDelete, apiGet, apiPatch, apiPost } from './client.ts'

// Chỉ gửi các trường của form, không gửi kèm id
const toBody = (design: DesignInput) => ({
  designName: design.designName,
  pattern: design.pattern,
  bodyColor: design.bodyColor,
  accentColor: design.accentColor,
  sleeveColor: design.sleeveColor,
  customName: design.customName,
  customNumber: design.customNumber,
})

export const getMyDesigns = () => apiGet<Design[]>('/custom-designs')
export const createDesign = (design: DesignInput) =>
  apiPost<Design>('/custom-designs', toBody(design))
export const updateDesign = (id: string, design: DesignInput) =>
  apiPatch<Design>(`/custom-designs/${id}`, toBody(design))
export const deleteDesign = (id: string) => apiDelete<void>(`/custom-designs/${id}`)
