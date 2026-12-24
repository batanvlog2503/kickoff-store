import { useState } from 'react'
import {
  createAddress,
  deleteAddress,
  getAddresses,
  setDefaultAddress,
} from '../../../api/account.ts'
import type { AddressInput } from '../../../api/account.ts'
import { getError } from '../../../api/errors.ts'
import { AddressForm } from '../../../components/common/AddressForm.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'

export function AddressesTab() {
  const { data: addresses, error, reload } = useLoad(getAddresses)
  const [showForm, setShowForm] = useState(false)
  const [message, setMessage] = useState('')

  async function addAddress(address: AddressInput) {
    await createAddress(address)
    await reload()
    setShowForm(false)
  }

  // Đổi mặc định hoặc xóa, xong thì tải lại danh sách
  async function run(action: Promise<unknown>) {
    try {
      await action
      await reload()
      setMessage('')
    } catch (failure) {
      setMessage(getError(failure).message)
    }
  }

  return (
    <>
      <h1>ADDRESSES</h1>
      {(error || message) && <p className="field-error">{error || message}</p>}
      {addresses?.length === 0 && <p className="tab-note">You have no saved address.</p>}
      {addresses?.map((address) => (
        <article className="address" key={address.id}>
          <div>
            <h3>{address.recipientName}</h3>
            <p>{address.phone}</p>
            <p>
              {address.addressLine}, {address.ward}, {address.district}, {address.province}
            </p>
          </div>
          <div className="address-actions">
            {address.isDefault ? (
              <span>DEFAULT</span>
            ) : (
              <button onClick={() => void run(setDefaultAddress(address.id))}>SET AS DEFAULT</button>
            )}
            <button onClick={() => void run(deleteAddress(address.id))}>REMOVE</button>
          </div>
        </article>
      ))}
      {showForm ? (
        <AddressForm onSave={addAddress} />
      ) : (
        <button className="btn dark" onClick={() => setShowForm(true)}>
          ADD ADDRESS
        </button>
      )}
    </>
  )
}
