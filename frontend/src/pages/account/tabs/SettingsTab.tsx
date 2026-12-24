import { useState } from 'react'
import type { FormEvent } from 'react'
import { updateMe } from '../../../api/auth.ts'
import { getError } from '../../../api/errors.ts'
import { FormField } from '../../../components/common/FormField.tsx'
import type { User } from '../../../types/user.ts'
import { isEmpty } from '../../../utils/validate.ts'

export function SettingsTab({ user, saveUser }: { user: User; saveUser: (user: User) => void }) {
  const [fullName, setFullName] = useState(user.fullName)
  const [phone, setPhone] = useState(user.phone ?? '')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaved(false)

    if (isEmpty(fullName)) {
      setError('Please enter your name.')
      return
    }
    try {
      saveUser(await updateMe({ fullName: fullName.trim(), phone: phone.trim() }))
      setError('')
      setSaved(true)
    } catch (failure) {
      setError(getError(failure).message)
    }
  }

  return (
    <>
      <h1>
        ACCOUNT
        <br />
        SETTINGS
      </h1>
      <p className="tab-note">Email: {user.email}</p>
      <form className="form-area" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <FormField placeholder="Full name" value={fullName} onChange={setFullName} />
        <FormField type="tel" placeholder="Phone number" value={phone} onChange={setPhone} />
        {error && <small className="field-error">{error}</small>}
        {saved && <p className="tab-note">Your changes are saved.</p>}
        <button className="btn dark">SAVE CHANGES</button>
      </form>
    </>
  )
}
