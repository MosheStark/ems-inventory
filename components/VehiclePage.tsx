'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight } from 'lucide-react'
import Sidebar from '@/components/Sidebar'
import Modal from '@/components/Modal'
import EquipmentPanel from '@/components/EquipmentPanel'
import { createClient } from '@/lib/supabase-browser'
import type { Vehicle, VehicleType } from '@/lib/types'

function serviceBadge(date: string | null) {
  if (!date) return null
  const today = new Date().toISOString().split('T')[0]
  const soon = new Date()
  soon.setDate(soon.getDate() + 30)
  const soonStr = soon.toISOString().split('T')[0]
  if (date <= today) return <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">Overdue</span>
  if (date <= soonStr) return <span className="text-xs font-medium text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full">Due Soon</span>
  return <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full">OK</span>
}

const blank = (): Partial<Vehicle> => ({
  name: '', year: undefined, mileage: undefined,
  last_service_date: '', next_service_date: '', notes: '',
})

interface Props {
  type: VehicleType
  title: string
  singular: string
}

export default function VehiclePage({ type, title, singular }: Props) {
  const supabase = createClient()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [form, setForm] = useState<Partial<Vehicle>>(blank())
  const [submitting, setSubmitting] = useState(false)

  async function load() {
    setLoading(true)
    const { data } = await supabase.from('vehicles').select('*').eq('type', type).order('name')
    setVehicles(data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [type])

  function openAdd() {
    setEditing(null)
    setForm(blank())
    setShowModal(true)
  }

  function openEdit(v: Vehicle) {
    setEditing(v)
    setForm({ ...v })
    setShowModal(true)
  }

  async function handleSubmit() {
    if (!form.name?.trim()) return
    setSubmitting(true)
    const payload = {
      name: form.name,
      type,
      year: form.year ?? null,
      mileage: form.mileage ?? null,
      last_service_date: form.last_service_date || null,
      next_service_date: form.next_service_date || null,
      notes: form.notes || null,
    }
    if (editing) {
      await supabase.from('vehicles').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('vehicles').insert(payload)
    }
    setSubmitting(false)
    setShowModal(false)
    load()
  }

  async function handleDelete(id: string) {
    if (!confirm(`Delete this ${singular} and all its equipment?`)) return
    await supabase.from('equipment').delete().eq('owner_type', 'vehicle').eq('owner_id', id)
    await supabase.from('vehicles').delete().eq('id', id)
    load()
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            <p className="text-slate-500 text-sm mt-1">{vehicles.length} unit{vehicles.length !== 1 ? 's' : ''}</p>
          </div>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> Add {singular}
          </button>
        </div>

        {loading ? (
          <div className="text-slate-400 text-sm">Loading…</div>
        ) : vehicles.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <p className="text-slate-400 text-sm">No {title.toLowerCase()} yet. Add your first one.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-xs text-slate-500 uppercase tracking-wide">
                  <th className="text-left px-6 py-3 font-medium w-6"></th>
                  <th className="text-left px-6 py-3 font-medium">Unit</th>
                  <th className="text-left px-6 py-3 font-medium">Year</th>
                  <th className="text-left px-6 py-3 font-medium">Mileage</th>
                  <th className="text-left px-6 py-3 font-medium">Last Service</th>
                  <th className="text-left px-6 py-3 font-medium">Next Service</th>
                  <th className="text-left px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody>
                {vehicles.map(v => (
                  <>
                    <tr
                      key={v.id}
                      className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer"
                      onClick={() => setExpanded(expanded === v.id ? null : v.id)}
                    >
                      <td className="px-6 py-4 text-slate-400">
                        {expanded === v.id
                          ? <ChevronDown className="w-4 h-4" />
                          : <ChevronRight className="w-4 h-4" />}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">{v.name}</td>
                      <td className="px-6 py-4 text-slate-500">{v.year ?? '—'}</td>
                      <td className="px-6 py-4 text-slate-500">{v.mileage != null ? v.mileage.toLocaleString() : '—'}</td>
                      <td className="px-6 py-4 text-slate-500">{v.last_service_date ?? '—'}</td>
                      <td className="px-6 py-4 text-slate-500">{v.next_service_date ?? '—'}</td>
                      <td className="px-6 py-4">{serviceBadge(v.next_service_date)}</td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 justify-end" onClick={e => e.stopPropagation()}>
                          <button onClick={() => openEdit(v)} className="text-slate-400 hover:text-slate-700 p-1">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(v.id)} className="text-slate-400 hover:text-red-600 p-1">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expanded === v.id && (
                      <tr key={`${v.id}-eq`} className="bg-slate-50 border-b border-slate-100">
                        <td colSpan={8} className="px-12 py-4">
                          {v.notes && (
                            <p className="text-sm text-slate-500 mb-3">
                              <span className="font-medium text-slate-700">Notes:</span> {v.notes}
                            </p>
                          )}
                          <EquipmentPanel ownerType="vehicle" ownerId={v.id} />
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
            title={editing ? `Edit ${singular}` : `Add ${singular}`}
            onClose={() => setShowModal(false)}
            onSubmit={handleSubmit}
            submitting={submitting}
          >
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Unit Name / Number *</label>
                <input
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  value={form.name ?? ''}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Unit 1, Medic 3"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Year</label>
                  <input
                    type="number"
                    min="1900"
                    max="2100"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={form.year ?? ''}
                    onChange={e => setForm(f => ({ ...f, year: e.target.value ? parseInt(e.target.value) : undefined }))}
                    placeholder="e.g. 2022"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Mileage</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={form.mileage ?? ''}
                    onChange={e => setForm(f => ({ ...f, mileage: e.target.value ? parseInt(e.target.value) : undefined }))}
                    placeholder="e.g. 45000"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last Service Date</label>
                  <input
                    type="date"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={form.last_service_date ?? ''}
                    onChange={e => setForm(f => ({ ...f, last_service_date: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Next Service Date</label>
                  <input
                    type="date"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={form.next_service_date ?? ''}
                    onChange={e => setForm(f => ({ ...f, next_service_date: e.target.value }))}
                  />
                </div>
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
