export type ResponderRole = 'EMT-B' | 'AEMT' | 'Paramedic' | 'First Responder' | 'Other'
export type VehicleType = 'ambulance' | 'qrv'
export type OwnerType = 'station' | 'responder' | 'vehicle'
export type EquipmentCategory =
  | 'Airway'
  | 'Medications'
  | 'Wound Care'
  | 'Cardiac'
  | 'Immobilization'
  | 'PPE'
  | 'Monitoring'
  | 'Misc'

export interface Responder {
  id: string
  name: string
  role: ResponderRole | null
  notes: string | null
  created_at: string
}

export interface Vehicle {
  id: string
  name: string
  type: VehicleType
  year: number | null
  mileage: number | null
  last_service_date: string | null
  next_service_date: string | null
  notes: string | null
  created_at: string
}

export interface Equipment {
  id: string
  name: string
  category: EquipmentCategory | null
  quantity: number
  unit: string
  expiration_date: string | null
  owner_type: OwnerType
  owner_id: string | null
  notes: string | null
  created_at: string
}
