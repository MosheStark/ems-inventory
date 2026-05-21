'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight } from 'lucide-react'
import Sidebar from '@/components/Sidebar'
import Modal from '@/components/Modal'
import EquipmentPanel from '@/components/EquipmentPanel'
import { createClient } from '@/lib/supabase-browser'
import type { Responder, ResponderRole } from '@/lib/types'

const ROLES: ResponderRole[] = ['EMT-B', 'AEMT', 'Paramedic', 'First Responder', 'Other']

const blank = (): Partial<Responder> => ({ name: '', role: undefined, notes: '' })

export default function RespondersPage() {
  const supabase = createClient()
  const [responders, setResponders] = useState<Responder[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Responder | null>(null)
  const [form, setForm] = useState<Partial<Responder>>(blank())
  const [submitting, setSubmitting] = useState(false)

  async function load() {
    setLoading(true)
    const { data } = await supabase.from('responders').select('*').order('name')
    setResponders(data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  function openAdd() {
    setEditing(null)
    setForm(blank())
    setShowModal(true)
  }

  function openEdit(r: Responder) {
    setEditing(r)
    setForm({ ...r })
    setShowModal(true)
  }

  async function handleSubmit() {
    if (!form.name?.trim()) return
    setSubmitting(true)
    const payload = { name: form.name, role: form.role ?? null, notes: form.notes || null }
    if (editing) {
      await supabase.from('responders').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('responders').insert(payload)
    }
    setSubmitting(false)
    setShowModal(false)
    load()
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this responder and all their equipment?')) return
    await supabase.from('equipment').delete().eq('owner_type', 'responder').eq('owner_id', id)
    await supabase.from('responders').delete().eq('id', id)
    load()
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Responders</h1>
            <p className="text-slate-500 text-sm mt-1">{responders.length} responder{responders.length !== 1 ? 's' : ''}</p>
          </div>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Responder
          </button>
        </div>

        {loading ? (
          <div className="text-slate-400 text-sm">Loading…</div>
        ) : responders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <p className="text-slate-400 text-sm">No responders yet. Add your first one.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-xs text-slate-500 uppercase tracking-wide">
                  <th className="text-left px-6 py-3 font-medium w-6"></th>
                  <th className="text-left px-6 py-3 font-medium">Name</th>
                  <th className="text-left px-6 py-3 font-medium">Role</th>
                  <th className="text-left px-6 py-3 font-medium">Notes</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody>
                {responders.map(r => (
                  <>
                    <tr
                      key={r.id}
                      className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer"
                      onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                    >
                      <td className="px-6 py-4 text-slate-400">
                        {expanded === r.id
                          ? <ChevronDown className="w-4 h-4" />
                          : <ChevronRight className="w-4 h-4" />}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">{r.name}</td>
                      <td className="px-6 py-4 text-slate-500">{r.role ?? '—'}</td>
                      <td className="px-6 py-4 text-slate-500 max-w-xs truncate">{r.notes ?? '—'}</td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 justify-end" onClick={e => e.stopPropagation()}>
                          <button onClick={() => openEdit(r)} className="text-slate-400 hover:text-slate-700 p-1">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(r.id)} className="text-slate-400 hover:text-red-600 p-1">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expanded === r.id && (
                      <tr key={`${r.id}-eq`} className="bg-slate-50 border-b border-slate-100">
                        <td colSpan={5} className="px-12 py-4">
                          <EquipmentPanel ownerType="responder" ownerId={r.id} />
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {showModal && (
          <Modal
            title={editing ? 'Edit Responder' : 'Add Responder'}
            onClose={() => setShowModal(false)}
            onSubmit={handleSubmit}
            submitting={submitting}
          >
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  value={form.name ?? ''}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Jane Smith"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                <select
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  value={form.role ?? ''}
                  onChange={e => setForm(f => ({ ...f, role: e.target.value as ResponderRole || undefined }))}
                >
                  <option value="">— Select —</option>
                  {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={3}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  value={form.notes ?? ''}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
          </Modal>
        )}
      </main>
    </div>
  )
}
