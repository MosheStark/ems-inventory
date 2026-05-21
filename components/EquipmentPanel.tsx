'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase-browser'
import Modal from './Modal'
import type { Equipment, EquipmentCategory, OwnerType } from '@/lib/types'

const CATEGORIES: EquipmentCategory[] = [
  'Airway', 'Medications', 'Wound Care', 'Cardiac',
  'Immobilization', 'PPE', 'Monitoring', 'Misc',
]

const UNITS = ['each', 'box', 'pack', 'roll', 'pair', 'vial', 'tube', 'bag', 'set']

function expirationBadge(date: string | null) {
  if (!date) return null
  const days = Math.ceil((new Date(date).getTime() - Date.now()) / 86400000)
  if (days < 0) return <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">Expired</span>
  if (days <= 30) return <span className="text-xs font-medium text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full">Exp. soon</span>
  return null
}

const blank = (): Partial<Equipment> => ({
  name: '', category: undefined, quantity: 1, unit: 'each',
  expiration_date: '', notes: '',
})

interface Props {
  ownerType: OwnerType
  ownerId: string | null
}

export default function EquipmentPanel({ ownerType, ownerId }: Props) {
  const supabase = createClient()
  const [items, setItems] = useState<Equipment[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Equipment | null>(null)
  const [form, setForm] = useState<Partial<Equipment>>(blank())
  const [submitting, setSubmitting] = useState(false)

  async function load() {
    setLoading(true)
    const query = supabase
      .from('equipment')
      .select('*')
      .eq('owner_type', ownerType)
      .order('name')

    if (ownerId) query.eq('owner_id', ownerId)
    else query.is('owner_id', null)

    const { data } = await query
    setItems(data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [ownerType, ownerId])

  function openAdd() {
    setEditing(null)
    setForm(blank())
    setShowModal(true)
  }

  function openEdit(item: Equipment) {
    setEditing(item)
    setForm({ ...item })
    setShowModal(true)
  }

  async function handleSubmit() {
    if (!form.name?.trim()) return
    setSubmitting(true)
    const payload = {
      name: form.name,
      category: form.category ?? null,
      quantity: form.quantity ?? 0,
      unit: form.unit ?? 'each',
      expiration_date: form.expiration_date || null,
      notes: form.notes || null,
      owner_type: ownerType,
      owner_id: ownerId,
    }
    if (editing) {
      await supabase.from('equipment').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('equipment').insert(payload)
    }
    setSubmitting(false)
    setShowModal(false)
    load()
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this item?')) return
    await supabase.from('equipment').delete().eq('id', id)
    load()
  }

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Equipment</span>
        <button
          onClick={openAdd}
          className="flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
        >
          <Plus className="w-3.5 h-3.5" /> Add Item
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-slate-400 py-2">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-xs text-slate-400 py-2">No equipment added yet.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 border-b">
              <th className="text-left py-1.5 font-medium">Item</th>
              <th className="text-left py-1.5 font-medium">Category</th>
              <th className="text-left py-1.5 font-medium">Qty</th>
              <th className="text-left py-1.5 font-medium">Expires</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id} className="border-b border-slate-100 last:border-0">
                <td className="py-2 font-medium text-slate-800">{item.name}</td>
                <td className="py-2 text-slate-500">{item.category ?? '—'}</td>
                <td className="py-2 text-slate-600">{item.quantity} {item.unit}</td>
                <td className="py-2">
                  {item.expiration_date
                    ? <span className="flex items-center gap-1.5">
                        <span className="text-slate-600">{item.expiration_date}</span>
                        {expirationBadge(item.expiration_date)}
                      </span>
                    : <span className="text-slate-400">—</span>}
                </td>
                <td className="py-2">
                  <div className="flex gap-2 justify-end">
                    <button onClick={() => openEdit(item)} className="text-slate-400 hover:text-slate-700">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(item.id)} className="text-slate-400 hover:text-red-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showModal && (
        <Modal
          title={editing ? 'Edit Equipment' : 'Add Equipment'}
          onClose={() => setShowModal(false)}
          onSubmit={handleSubmit}
          submitting={submitting}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Item Name *</label>
              <input
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                value={form.name ?? ''}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Bag Valve Mask"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <select
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  value={form.category ?? ''}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value as EquipmentCategory || undefined }))}
                >
                  <option value="">— Select —</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Quantity</label>
                <input
                  type="number"
                  min="0"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  value={form.quantity ?? 0}
                  onChange={e => setForm(f => ({ ...f, quantity: parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Unit</label>
                <select
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  value={form.unit ?? 'each'}
                  onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                >
                  {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Expiration Date</label>
                <input
                  type="date"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  value={form.expiration_date ?? ''}
                  onChange={e => setForm(f => ({ ...f, expiration_date: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
              <textarea
                rows={2}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                value={form.notes ?? ''}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
