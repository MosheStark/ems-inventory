'use client'

import { useEffect, useState } from 'react'
import { Users, Truck, Car, AlertTriangle, Wrench } from 'lucide-react'
import Sidebar from '@/components/Sidebar'
import { createClient } from '@/lib/supabase-browser'
import type { Equipment, Vehicle } from '@/lib/types'

function StatCard({ label, value, icon: Icon, color }: {
  label: string
  value: number
  icon: React.ElementType
  color: string
}) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm flex items-center gap-4">
      <div className={`${color} rounded-xl p-3`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const supabase = createClient()
  const [stats, setStats] = useState({ responders: 0, ambulances: 0, qrvs: 0 })
  const [expiringItems, setExpiringItems] = useState<Equipment[]>([])
  const [servicesDue, setServicesDue] = useState<Vehicle[]>([])

  useEffect(() => {
    async function load() {
      const soon = new Date()
      soon.setDate(soon.getDate() + 30)
      const soonStr = soon.toISOString().split('T')[0]

      const [
        { count: responders },
        { count: ambulances },
        { count: qrvs },
        { data: expiring },
        { data: services },
      ] = await Promise.all([
        supabase.from('responders').select('*', { count: 'exact', head: true }),
        supabase.from('vehicles').select('*', { count: 'exact', head: true }).eq('type', 'ambulance'),
        supabase.from('vehicles').select('*', { count: 'exact', head: true }).eq('type', 'qrv'),
        supabase.from('equipment').select('*').lte('expiration_date', soonStr).order('expiration_date'),
        supabase.from('vehicles').select('*').lte('next_service_date', soonStr).order('next_service_date'),
      ])

      setStats({ responders: responders ?? 0, ambulances: ambulances ?? 0, qrvs: qrvs ?? 0 })
      setExpiringItems(expiring ?? [])
      setServicesDue(services ?? [])
    }
    load()
  }, [])

  const today = new Date().toISOString().split('T')[0]

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Overview of your EMS program</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <StatCard label="Responders" value={stats.responders} icon={Users} color="bg-blue-500" />
          <StatCard label="Ambulances" value={stats.ambulances} icon={Truck} color="bg-red-600" />
          <StatCard label="Quick Response Vehicles" value={stats.qrvs} icon={Car} color="bg-slate-700" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              <h2 className="font-semibold text-slate-900">Equipment Expiring Within 30 Days</h2>
            </div>
            {expiringItems.length === 0 ? (
              <p className="text-sm text-slate-400">No items expiring soon.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-slate-500 border-b">
                    <th className="text-left pb-2 font-medium">Item</th>
                    <th className="text-left pb-2 font-medium">Expiration</th>
                    <th className="text-left pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {expiringItems.map(item => {
                    const expired = item.expiration_date! <= today
                    return (
                      <tr key={item.id} className="border-b border-slate-100 last:border-0">
                        <td className="py-2 text-slate-800">{item.name}</td>
                        <td className="py-2 text-slate-500">{item.expiration_date}</td>
                        <td className="py-2">
                          {expired
                            ? <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">Expired</span>
                            : <span className="text-xs font-medium text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full">Expiring Soon</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <Wrench className="w-5 h-5 text-blue-500" />
              <h2 className="font-semibold text-slate-900">Service Due Within 30 Days</h2>
            </div>
            {servicesDue.length === 0 ? (
              <p className="text-sm text-slate-400">No vehicles due for service soon.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-slate-500 border-b">
                    <th className="text-left pb-2 font-medium">Unit</th>
                    <th className="text-left pb-2 font-medium">Type</th>
                    <th className="text-left pb-2 font-medium">Service Date</th>
                    <th className="text-left pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {servicesDue.map(v => {
                    const overdue = v.next_service_date! <= today
                    return (
                      <tr key={v.id} className="border-b border-slate-100 last:border-0">
                        <td className="py-2 font-medium text-slate-800">{v.name}</td>
                        <td className="py-2 text-slate-500 capitalize">{v.type === 'qrv' ? 'QRV' : 'Ambulance'}</td>
                        <td className="py-2 text-slate-500">{v.next_service_date}</td>
                        <td className="py-2">
                          {overdue
                            ? <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">Overdue</span>
                            : <span className="text-xs font-medium text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full">Due Soon</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
