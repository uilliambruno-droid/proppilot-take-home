import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Contact } from '../lib/supabase'

export default function Inbox() {
  const navigate = useNavigate()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [user, setUser] = useState<any>(null)
  const [editingStatusFor, setEditingStatusFor] = useState<number | null>(null)
  const [draftStatus, setDraftStatus] = useState<Record<number, Contact['status']>>({})
  const [statusSavingFor, setStatusSavingFor] = useState<number | null>(null)
  const [statusSavedFor, setStatusSavedFor] = useState<number | null>(null)

  // Initialize auth, fetch data and subscribe to realtime updates.
  useEffect(() => {
    let isMounted = true
    const channel = supabase
      .channel('contacts-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'contacts',
        },
        (payload) => {
          if (!isMounted) return

          if (payload.eventType === 'INSERT') {
            setContacts((prev) => {
              const inserted = payload.new as Contact
              if (prev.some((contact) => contact.id === inserted.id)) {
                return prev
              }

              return [inserted, ...prev]
            })
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as Contact
            setContacts((prev) =>
              prev.map((contact) => (contact.id === updated.id ? updated : contact))
            )
          } else if (payload.eventType === 'DELETE') {
            const removed = payload.old as Partial<Contact>
            setContacts((prev) => prev.filter((contact) => contact.id !== removed.id))
          }
        }
      )

    const initInbox = async () => {
      try {
        setError('')

        // Read current session first (faster and avoids unnecessary auth calls).
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession()

        if (sessionError || !session?.user) {
          navigate('/login')
          return
        }

        if (!isMounted) return
        setUser(session.user)

        // Initial fetch (RLS already scopes to the authenticated agency).
        const { data: contactsData, error: contactsError } = await supabase
          .from('contacts')
          .select('*')
          .order('created_at', { ascending: false })

        if (contactsError) {
          if (isMounted) {
            setError(`Failed to load contacts: ${contactsError.message}`)
          }
          return
        }

        if (isMounted) {
          setContacts((contactsData as Contact[]) || [])
        }

        channel.subscribe()
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Unknown error'
          setError(`Failed to initialize inbox: ${message}`)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    initInbox()

    return () => {
      isMounted = false
      channel.unsubscribe()
    }
  }, [navigate])

  const handleOpenStatusEditor = (contact: Contact) => {
    setEditingStatusFor(contact.id)
    setDraftStatus((prev) => ({
      ...prev,
      [contact.id]: contact.status,
    }))
  }

  const handleCancelStatusEditor = () => {
    setEditingStatusFor(null)
  }

  const handleStatusChange = async (contactId: number) => {
    const nextStatus = draftStatus[contactId]
    if (!nextStatus) {
      return
    }

    setStatusSavingFor(contactId)
    setStatusSavedFor(null)

    try {
      const { error: updateError } = await supabase
        .from('contacts')
        .update({ status: nextStatus })
        .eq('id', contactId)

      if (updateError) {
        setError(`Failed to update status: ${updateError.message}`)
        return
      }

      setEditingStatusFor(null)
      setStatusSavedFor(contactId)
      setTimeout(() => {
        setStatusSavedFor((current) => (current === contactId ? null : current))
      }, 1500)
    } catch (err) {
      setError('Failed to update status')
    } finally {
      setStatusSavingFor((current) => (current === contactId ? null : current))
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-slate-500">Loading inbox...</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-4xl px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-slate-900">Inbox</h1>
            <p className="mt-1 text-sm text-slate-500">
              {user?.email}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg bg-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-300"
          >
            Sign out
          </button>
        </div>

        {error && (
          <div className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* Contacts List */}
        <div className="mt-8 space-y-4">
          {contacts.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
              <p className="text-slate-500">No contacts yet.</p>
            </div>
          ) : (
            contacts.map((contact) => (
              <div
                key={contact.id}
                className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-900">
                      {contact.name}
                    </h3>
                    <p className="text-sm text-slate-500">{contact.email}</p>
                    <p className="mt-3 text-slate-700">{contact.message}</p>
                    <p className="mt-2 text-xs text-slate-400">
                      {new Date(contact.created_at).toLocaleString('en-US')}
                    </p>
                  </div>

                  <div className="ml-4">
                    {editingStatusFor === contact.id ? (
                      <div className="space-y-2">
                        <select
                          value={draftStatus[contact.id] || contact.status}
                          onChange={(e) =>
                            setDraftStatus((prev) => ({
                              ...prev,
                              [contact.id]: e.target.value as Contact['status'],
                            }))
                          }
                          className={`rounded-lg border px-3 py-2 text-sm font-medium focus:outline-none ${
                            (draftStatus[contact.id] || contact.status) === 'new'
                              ? 'border-blue-300 bg-blue-50 text-blue-700'
                              : (draftStatus[contact.id] || contact.status) === 'contacted'
                                ? 'border-green-300 bg-green-50 text-green-700'
                                : 'border-slate-300 bg-slate-50 text-slate-700'
                          }`}
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="discarded">Discarded</option>
                        </select>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleStatusChange(contact.id)}
                            disabled={statusSavingFor === contact.id}
                            className="rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                          >
                            {statusSavingFor === contact.id ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            onClick={handleCancelStatusEditor}
                            disabled={statusSavingFor === contact.id}
                            className="rounded-md bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-300 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </div>

                        {statusSavedFor === contact.id && (
                          <p className="text-xs font-medium text-green-700">Saved</p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div
                          className={`inline-flex rounded-lg border px-3 py-2 text-sm font-medium ${
                            contact.status === 'new'
                              ? 'border-blue-300 bg-blue-50 text-blue-700'
                              : contact.status === 'contacted'
                                ? 'border-green-300 bg-green-50 text-green-700'
                                : 'border-slate-300 bg-slate-50 text-slate-700'
                          }`}
                        >
                          {contact.status}
                        </div>
                        <button
                          onClick={() => handleOpenStatusEditor(contact)}
                          className="block rounded-md bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-300"
                        >
                          Change status
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  )
}
