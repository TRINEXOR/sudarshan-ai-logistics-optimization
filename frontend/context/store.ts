/**
 * Sudarshan AI — Per-User Isolated Store v2
 * - Storage key scoped to logged-in client: sudarshan_data_{clientId}_store
 * - usePLOSStore() works with NO args (returns full state) or with selector
 * - Zero data collision between clients
 * - resetStore() clears all in-memory + localStorage data for current key
 */
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { AuthService } from '../services/authService'

// ── Types ─────────────────────────────────────────────────────────────────────
export interface Shipment {
  id: string; shipmentId: string; source: string; destination: string
  distance_km: number; vehicleType: string; weight_kg: number
  status: 'Pending' | 'In Transit' | 'Delivered' | 'Delayed' | 'At Risk'
  driverName: string; driverPhone: string; vehicleId: string
  ewayBill: string; notes: string; createdAt: string; eta: string
}

export interface Vehicle {
  id: string; vehicleId: string; type: string; registrationState: string
  driverName: string; route: string; healthScore: number
  engineTemp: number; tyrePsi: number; batteryVolt: number
  oilLevel: number; brakePad: number; mileage: number
  ageYears: number; daysSinceService: number
  status: 'Active' | 'Maintenance' | 'Idle' | 'Breakdown'; addedAt: string
}

export interface AlertItem {
  id: string; type: 'critical' | 'warning' | 'info'
  title: string; message: string; createdAt: string; read: boolean
}

export interface WarehouseEntry {
  id: string; warehouseId: string; name: string; city: string
  state: string; capacityMT: number; currentMT: number; addedAt: string
}

export interface PredictionRecord {
  id: string; type: string; input: Record<string, unknown>
  result: Record<string, unknown>; timestamp: string
}

export interface PLOSStore {
  shipments: Shipment[]
  addShipment:           (s: Omit<Shipment, 'id' | 'createdAt'>) => void
  updateShipmentStatus:  (id: string, status: Shipment['status']) => void
  deleteShipment:        (id: string) => void
  clearShipments:        () => void

  vehicles: Vehicle[]
  addVehicle:    (v: Omit<Vehicle, 'id' | 'addedAt'>) => void
  updateVehicle: (id: string, data: Partial<Vehicle>) => void
  deleteVehicle: (id: string) => void
  clearVehicles: () => void

  alerts: AlertItem[]
  addAlert:       (a: Omit<AlertItem, 'id' | 'createdAt' | 'read'>) => void
  markAlertRead:  (id: string) => void
  dismissAlert:   (id: string) => void
  clearAllAlerts: () => void

  warehouses: WarehouseEntry[]
  addWarehouse:    (w: Omit<WarehouseEntry, 'id' | 'addedAt'>) => void
  deleteWarehouse: (id: string) => void
  clearWarehouses: () => void

  predictionHistory: PredictionRecord[]
  addPrediction:    (type: string, input: any, result: any) => void
  clearPredictions: () => void

  resetStore: () => void
}


// ── Sample dataset — pre-loaded for demo / first-time users ──────────────────
const SAMPLE_SHIPMENTS: Omit<Shipment,'id'|'createdAt'>[] = [
  { shipmentId:'SHI-2001', source:'Mumbai',      destination:'Delhi',         distance_km:1415, vehicleType:'Heavy Truck',       weight_kg:12500, status:'In Transit',  driverName:'Rajesh Kumar',    driverPhone:'9876543201', vehicleId:'MH-04-AB-1234', ewayBill:'EWB240201001', notes:'Priority delivery — pharma',    eta:'2026-01-18T14:00:00Z' },
  { shipmentId:'SHI-2002', source:'Bengaluru',   destination:'Chennai',       distance_km:346,  vehicleType:'Medium Truck',      weight_kg:6800,  status:'Delivered',   driverName:'Suresh Pillai',   driverPhone:'9876543202', vehicleId:'KA-01-CD-5678', ewayBill:'EWB240201002', notes:'Auto parts — Honda',            eta:'2026-01-16T10:00:00Z' },
  { shipmentId:'SHI-2003', source:'Delhi',       destination:'Jaipur',        distance_km:282,  vehicleType:'Mini Truck',        weight_kg:2400,  status:'Delivered',   driverName:'Amit Singh',      driverPhone:'9876543203', vehicleId:'DL-01-EF-9012', ewayBill:'EWB240201003', notes:'FMCG goods — Hindustan Unilever', eta:'2026-01-15T09:00:00Z' },
  { shipmentId:'SHI-2004', source:'Hyderabad',   destination:'Pune',          distance_km:564,  vehicleType:'Container Truck',   weight_kg:18000, status:'Delayed',     driverName:'Krishna Reddy',   driverPhone:'9876543204', vehicleId:'TS-08-GH-3456', ewayBill:'EWB240201004', notes:'Delayed — NH-65 roadblock',     eta:'2026-01-19T16:00:00Z' },
  { shipmentId:'SHI-2005', source:'Kolkata',     destination:'Patna',         distance_km:574,  vehicleType:'Heavy Truck',       weight_kg:15000, status:'In Transit',  driverName:'Mohan Das',       driverPhone:'9876543205', vehicleId:'WB-02-IJ-7890', ewayBill:'EWB240201005', notes:'Steel coils — SAIL',            eta:'2026-01-18T18:00:00Z' },
  { shipmentId:'SHI-2006', source:'Ahmedabad',   destination:'Mumbai',        distance_km:524,  vehicleType:'Refrigerated',      weight_kg:8500,  status:'In Transit',  driverName:'Ramesh Patel',    driverPhone:'9876543206', vehicleId:'GJ-01-KL-2345', ewayBill:'EWB240201006', notes:'Dairy products — Amul',         eta:'2026-01-17T06:00:00Z' },
  { shipmentId:'SHI-2007', source:'Chennai',     destination:'Coimbatore',    distance_km:497,  vehicleType:'Light Commercial',  weight_kg:3200,  status:'Delivered',   driverName:'Vignesh Rajan',   driverPhone:'9876543207', vehicleId:'TN-10-MN-6789', ewayBill:'EWB240201007', notes:'Textiles — Tirupur',            eta:'2026-01-16T12:00:00Z' },
  { shipmentId:'SHI-2008', source:'Lucknow',     destination:'Kanpur',        distance_km:84,   vehicleType:'Mini Truck',        weight_kg:1800,  status:'Delivered',   driverName:'Anil Verma',      driverPhone:'9876543208', vehicleId:'UP-32-OP-0123', ewayBill:'EWB240201008', notes:'Agri produce — UP Mandi',       eta:'2026-01-15T08:00:00Z' },
  { shipmentId:'SHI-2009', source:'Pune',        destination:'Nagpur',        distance_km:593,  vehicleType:'Heavy Truck',       weight_kg:14000, status:'At Risk',     driverName:'Prashant Kulkarni',driverPhone:'9876543209',vehicleId:'MH-12-QR-4567', ewayBill:'EWB240201009', notes:'Heavy machinery — L&T',         eta:'2026-01-20T10:00:00Z' },
  { shipmentId:'SHI-2010', source:'Jaipur',      destination:'Indore',        distance_km:488,  vehicleType:'Medium Truck',      weight_kg:7200,  status:'In Transit',  driverName:'Deepak Sharma',   driverPhone:'9876543210', vehicleId:'RJ-14-ST-8901', ewayBill:'EWB240201010', notes:'Ceramics — Jaipur Blue Pottery', eta:'2026-01-19T14:00:00Z' },
  { shipmentId:'SHI-2011', source:'Kochi',       destination:'Thiruvananthapuram', distance_km:220, vehicleType:'Light Commercial', weight_kg:2100, status:'Delivered', driverName:'Thomas Mathew',  driverPhone:'9876543211', vehicleId:'KL-07-UV-2345', ewayBill:'EWB240201011', notes:'Electronics — Samsung India',   eta:'2026-01-15T16:00:00Z' },
  { shipmentId:'SHI-2012', source:'Chandigarh',  destination:'Ludhiana',      distance_km:100,  vehicleType:'Mini Truck',        weight_kg:1500,  status:'Delivered',   driverName:'Harpreet Singh',  driverPhone:'9876543212', vehicleId:'PB-11-WX-6789', ewayBill:'EWB240201012', notes:'Hosiery goods — Ludhiana',      eta:'2026-01-15T11:00:00Z' },
  { shipmentId:'SHI-2013', source:'Bhopal',      destination:'Gwalior',       distance_km:424,  vehicleType:'Medium Truck',      weight_kg:5500,  status:'In Transit',  driverName:'Sanjay Mishra',   driverPhone:'9876543213', vehicleId:'MP-04-YZ-0123', ewayBill:'EWB240201013', notes:'Wheat — Food Corporation',      eta:'2026-01-18T20:00:00Z' },
  { shipmentId:'SHI-2014', source:'Surat',       destination:'Vadodara',      distance_km:145,  vehicleType:'Light Commercial',  weight_kg:2800,  status:'Delivered',   driverName:'Nilesh Shah',     driverPhone:'9876543214', vehicleId:'GJ-06-AB-4567', ewayBill:'EWB240201014', notes:'Diamond tools — Surat',         eta:'2026-01-16T09:00:00Z' },
  { shipmentId:'SHI-2015', source:'Guwahati',    destination:'Dibrugarh',     distance_km:478,  vehicleType:'Heavy Truck',       weight_kg:11000, status:'In Transit',  driverName:'Bhupen Gogoi',    driverPhone:'9876543215', vehicleId:'AS-01-CD-8901', ewayBill:'EWB240201015', notes:'Tea consignment — Assam Tea',   eta:'2026-01-19T08:00:00Z' },
]

const SAMPLE_VEHICLES: Omit<Vehicle,'id'|'addedAt'>[] = [
  { vehicleId:'MH-04-AB-1234', type:'Heavy Truck',     registrationState:'Maharashtra', driverName:'Rajesh Kumar',     route:'Mumbai–Delhi NH-48',       healthScore:87, engineTemp:92, tyrePsi:105, batteryVolt:24.2, oilLevel:72, brakePad:68, mileage:124500, ageYears:4, daysSinceService:28, status:'Active' },
  { vehicleId:'KA-01-CD-5678', type:'Medium Truck',    registrationState:'Karnataka',   driverName:'Suresh Pillai',    route:'Bengaluru–Chennai NH-48',  healthScore:91, engineTemp:88, tyrePsi:98,  batteryVolt:24.5, oilLevel:85, brakePad:79, mileage:78200,  ageYears:2, daysSinceService:12, status:'Active' },
  { vehicleId:'DL-01-EF-9012', type:'Mini Truck',      registrationState:'Delhi',       driverName:'Amit Singh',       route:'Delhi–Jaipur NH-48',       healthScore:76, engineTemp:96, tyrePsi:88,  batteryVolt:23.8, oilLevel:58, brakePad:55, mileage:167000, ageYears:6, daysSinceService:45, status:'Maintenance' },
  { vehicleId:'TS-08-GH-3456', type:'Container Truck', registrationState:'Telangana',   driverName:'Krishna Reddy',    route:'Hyderabad–Pune NH-65',     healthScore:82, engineTemp:94, tyrePsi:112, batteryVolt:24.1, oilLevel:69, brakePad:63, mileage:203400, ageYears:5, daysSinceService:33, status:'Active' },
  { vehicleId:'WB-02-IJ-7890', type:'Heavy Truck',     registrationState:'West Bengal', driverName:'Mohan Das',        route:'Kolkata–Patna NH-19',      healthScore:88, engineTemp:90, tyrePsi:108, batteryVolt:24.3, oilLevel:77, brakePad:71, mileage:98700,  ageYears:3, daysSinceService:18, status:'Active' },
  { vehicleId:'GJ-01-KL-2345', type:'Refrigerated',   registrationState:'Gujarat',     driverName:'Ramesh Patel',     route:'Ahmedabad–Mumbai NH-48',   healthScore:94, engineTemp:85, tyrePsi:102, batteryVolt:24.6, oilLevel:91, brakePad:88, mileage:45600,  ageYears:1, daysSinceService:7,  status:'Active' },
  { vehicleId:'TN-10-MN-6789', type:'Light Commercial',registrationState:'Tamil Nadu',  driverName:'Vignesh Rajan',    route:'Chennai–Coimbatore NH-544',healthScore:79, engineTemp:91, tyrePsi:82,  batteryVolt:23.9, oilLevel:63, brakePad:60, mileage:134500, ageYears:5, daysSinceService:40, status:'Idle' },
  { vehicleId:'RJ-14-ST-8901', type:'Medium Truck',    registrationState:'Rajasthan',   driverName:'Deepak Sharma',    route:'Jaipur–Indore NH-52',      healthScore:85, engineTemp:93, tyrePsi:96,  batteryVolt:24.0, oilLevel:74, brakePad:67, mileage:112300, ageYears:4, daysSinceService:22, status:'Active' },
]

const SAMPLE_ALERTS: Omit<AlertItem,'id'|'createdAt'|'read'>[] = [
  { type:'critical', title:'Vehicle Breakdown — NH-65',      message:'Container truck TS-08-GH-3456 (Hyderabad–Pune) reported engine fault at Solapur. Rescue team dispatched.' },
  { type:'warning',  title:'Shipment Delay — SHI-2004',      message:'Shipment SHI-2004 delayed by 4 hours due to NH-65 check-post congestion near Osmanabad.' },
  { type:'warning',  title:'At-Risk Delivery — SHI-2009',    message:'Heavy machinery shipment SHI-2009 at risk — driver hours exceed 9h. Mandatory rest break required.' },
  { type:'warning',  title:'Fuel Level Low — MH-04-AB-1234', message:'Truck MH-04-AB-1234 reporting fuel at 18%. Next fuel station 62 km ahead on NH-48.' },
  { type:'info',     title:'Delivery Confirmed — SHI-2002',  message:'Auto parts shipment SHI-2002 delivered successfully to Chennai depot. E-way bill closed.' },
  { type:'info',     title:'Weather Alert — NH-19',           message:'Heavy rainfall forecast for NH-19 (Kolkata–Patna corridor) tomorrow. Consider rescheduling SHI-2005.' },
  { type:'info',     title:'Maintenance Due — DL-01-EF-9012', message:'Vehicle DL-01-EF-9012 is 45 days past last service. Schedule service before next deployment.' },
]

const SAMPLE_WAREHOUSES: Omit<WarehouseEntry,'id'|'addedAt'>[] = [
  { warehouseId:'W-1', name:'Mumbai Central Hub',    city:'Mumbai',      state:'Maharashtra', capacityMT:5000, currentMT:3850 },
  { warehouseId:'W-2', name:'Delhi NCR Logistics Park', city:'Delhi',    state:'Delhi',       capacityMT:8000, currentMT:6200 },
  { warehouseId:'W-3', name:'Bengaluru Tech Corridor', city:'Bengaluru', state:'Karnataka',   capacityMT:3500, currentMT:2100 },
  { warehouseId:'W-4', name:'Chennai South Hub',     city:'Chennai',     state:'Tamil Nadu',  capacityMT:4500, currentMT:4100 },
  { warehouseId:'W-5', name:'Hyderabad Gateway',     city:'Hyderabad',   state:'Telangana',   capacityMT:6000, currentMT:3200 },
  { warehouseId:'W-6', name:'Kolkata Port Facility', city:'Kolkata',     state:'West Bengal', capacityMT:7000, currentMT:5600 },
]

// Seed the store if it is empty (first-time user / fresh session)
function seedIfEmpty(state: Pick<PLOSStore, 'shipments'|'vehicles'|'alerts'|'warehouses'>):
  Pick<PLOSStore, 'shipments'|'vehicles'|'alerts'|'warehouses'> {
  if (state.shipments.length > 0 || state.vehicles.length > 0) return state
  const ts = (i: number) => new Date(Date.now() - i * 3600000 * 6).toISOString()
  return {
    shipments:  SAMPLE_SHIPMENTS.map((s, i) => ({ ...s, id:`SEED-S-${i+1}`, createdAt:ts(i) })),
    vehicles:   SAMPLE_VEHICLES.map((v, i) => ({ ...v, id:`SEED-V-${i+1}`, addedAt:ts(i) })),
    alerts:     SAMPLE_ALERTS.map((a, i) => ({ ...a, id:`SEED-A-${i+1}`, createdAt:ts(i), read:i>3 })),
    warehouses: SAMPLE_WAREHOUSES.map((w, i) => ({ ...w, id:`SEED-W-${i+1}`, addedAt:ts(i) })),
  }
}

const EMPTY: Pick<PLOSStore, 'shipments'|'vehicles'|'alerts'|'warehouses'|'predictionHistory'> = {
  shipments:         [],
  vehicles:          [],
  alerts:            [],
  warehouses:        [],
  predictionHistory: [],
}

function getUserStorageKey(): string {
  const id = AuthService.getCurrentClientId()
  return id ? `sudarshan_data_${id}_store` : 'sudarshan_data_guest_store'
}

function buildStore() {
  return create<PLOSStore>()(
    persist(
      (set) => ({
        ...EMPTY,
        ...seedIfEmpty(EMPTY),

        // Shipments
        addShipment: (s) => set(st => ({
          shipments: [
            { ...s, id: `${Date.now()}`, createdAt: new Date().toISOString() },
            ...st.shipments,
          ],
        })),
        updateShipmentStatus: (id, status) => set(st => ({
          shipments: st.shipments.map(s => s.id === id ? { ...s, status } : s),
        })),
        deleteShipment: (id) => set(st => ({
          shipments: st.shipments.filter(s => s.id !== id),
        })),
        clearShipments: () => set({ shipments: [] }),

        // Vehicles
        addVehicle: (v) => set(st => ({
          vehicles: [
            { ...v, id: `${Date.now()}`, addedAt: new Date().toISOString() },
            ...st.vehicles,
          ],
        })),
        updateVehicle: (id, data) => set(st => ({
          vehicles: st.vehicles.map(v => v.id === id ? { ...v, ...data } : v),
        })),
        deleteVehicle: (id) => set(st => ({
          vehicles: st.vehicles.filter(v => v.id !== id),
        })),
        clearVehicles: () => set({ vehicles: [] }),

        // Alerts
        addAlert: (a) => set(st => ({
          alerts: [
            { ...a, id: `${Date.now()}`, createdAt: new Date().toISOString(), read: false },
            ...st.alerts,
          ],
        })),
        markAlertRead:  (id) => set(st => ({ alerts: st.alerts.map(a => a.id === id ? { ...a, read: true } : a) })),
        dismissAlert:   (id) => set(st => ({ alerts: st.alerts.filter(a => a.id !== id) })),
        clearAllAlerts: () => set({ alerts: [] }),

        // Warehouses
        addWarehouse: (w) => set(st => ({
          warehouses: [
            { ...w, id: `${Date.now()}`, addedAt: new Date().toISOString() },
            ...st.warehouses,
          ],
        })),
        deleteWarehouse: (id) => set(st => ({
          warehouses: st.warehouses.filter(w => w.id !== id),
        })),
        clearWarehouses: () => set({ warehouses: [] }),

        // Predictions
        addPrediction: (type: string, input: any, result: any) => set(st => ({
          predictionHistory: [
            { id: `${Date.now()}`, type, input, result, timestamp: new Date().toISOString() },
            ...st.predictionHistory,
          ].slice(0, 200),
        })),
        clearPredictions: () => set({ predictionHistory: [] }),

        // Full reset
        resetStore: () => set({ ...EMPTY }),
        seedSampleData: () => set(st => seedIfEmpty(st as any) as any),
      }),
      {
        name: getUserStorageKey(),
        storage: createJSONStorage(() => {
          if (typeof window === 'undefined') {
            return { getItem: () => null, setItem: () => {}, removeItem: () => {} }
          }
          return localStorage
        }),
        onRehydrateStorage: () => (state) => {
          if (state && state.shipments.length === 0 && state.vehicles.length === 0) {
            const seeded = seedIfEmpty(state)
            state.shipments  = seeded.shipments
            state.vehicles   = seeded.vehicles
            state.alerts     = seeded.alerts
            state.warehouses = seeded.warehouses
          }
        },
      }
    )
  )
}

// ── Singleton ─────────────────────────────────────────────────────────────────
let _store = buildStore()

/** Rebuild store after login (loads the new user's localStorage key) */
export function reinitStoreForUser() {
  _store = buildStore()
}

/**
 * usePLOSStore — works two ways:
 *   const state = usePLOSStore()              // returns full state (no-selector)
 *   const x     = usePLOSStore(s => s.alerts) // returns selected slice
 */
export function usePLOSStore(): PLOSStore
export function usePLOSStore<T>(selector: (state: PLOSStore) => T): T
export function usePLOSStore<T>(selector?: (state: PLOSStore) => T): PLOSStore | T {
  if (selector) return _store(selector)
  // no selector → return full state
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return _store(s => s)
}
