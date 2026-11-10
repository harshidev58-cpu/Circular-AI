import { decisionEngine, DecisionOutput, BatteryDecisionInput } from '@/src/lib/decisionEngine'

export interface SimulatedBattery extends BatteryDecisionInput {
  id: string
  manufacturer: string
  vehicle: string
  owner: string
  age: string
  warranty: string
  temperature: {
    current: number
    average: number
    max: number
  }
  location: string
  applicationNote?: string
}

export const simulatedBatteries: SimulatedBattery[] = [
  {
    id: 'IND-EVB-2045',
    manufacturer: 'Sample OEM',
    chemistry: 'NMC 811',
    owner: 'Sample Fleet Operator',
    vehicle: 'Sample EV - XX 00 XX 0000',
    age: '2.4 years',
    ageMonths: 29,
    warranty: 'Active Warranty',
    soh: 76,
    cycles: 1247,
    maxTempC: 41,
    voltageAnomaly: false,
    temperature: {
      current: 32,
      average: 28,
      max: 41,
    },
    location: 'Sample Depot A',
    applicationNote: 'Simulated pack evaluated for secondary stationary storage.',
  },
  {
    id: 'IND-EVB-1012',
    manufacturer: 'Sample OEM',
    chemistry: 'LFP',
    owner: 'Sample Fleet Operator',
    vehicle: 'Sample EV - XX 00 XX 0000',
    age: '0.9 years',
    ageMonths: 11,
    warranty: 'Active Warranty',
    soh: 91,
    cycles: 380,
    maxTempC: 34,
    voltageAnomaly: false,
    temperature: {
      current: 29,
      average: 27,
      max: 34,
    },
    location: 'Sample Depot B',
    applicationNote: 'Simulated high-health automotive pack in ongoing fleet service.',
  },
  {
    id: 'IND-EVB-3088',
    manufacturer: 'Sample OEM',
    chemistry: 'NMC 622',
    owner: 'Sample Fleet Operator',
    vehicle: 'Sample EV - XX 00 XX 0000',
    age: '2.2 years',
    ageMonths: 26,
    warranty: 'Service Scheduled',
    soh: 74,
    cycles: 1180,
    maxTempC: 39,
    voltageAnomaly: true,
    repairableFault: 'Cell voltage anomaly flagged in pack telemetry',
    temperature: {
      current: 33,
      average: 29,
      max: 39,
    },
    location: 'Sample Depot C',
    applicationNote: 'Simulated pack with serviceable cell module deviation.',
  },
  {
    id: 'IND-EVB-4178',
    manufacturer: 'Sample OEM',
    chemistry: 'NMC 811',
    owner: 'Sample Fleet Operator',
    vehicle: 'Sample EV - XX 00 XX 0000',
    age: '2.8 years',
    ageMonths: 34,
    warranty: 'Void - Safety Incident',
    soh: 68,
    cycles: 1650,
    maxTempC: 52, // Critical safety flag (>= 48°C)
    voltageAnomaly: true,
    safetyFlag: true,
    temperature: {
      current: 52,
      average: 44,
      max: 52,
    },
    location: 'Sample Depot D',
    applicationNote: 'Mission Control alert case: Thermal safety breach requiring immediate recycling.',
  },
  {
    id: 'IND-EVB-5520',
    manufacturer: 'Sample OEM',
    chemistry: 'LFP',
    owner: 'Sample Fleet Operator',
    vehicle: 'Sample EV - XX 00 XX 0000',
    age: '5.3 years',
    ageMonths: 64,
    warranty: 'Expired Warranty',
    soh: 53, // < 60%
    cycles: 2890,
    maxTempC: 40,
    voltageAnomaly: false,
    temperature: {
      current: 31,
      average: 29,
      max: 40,
    },
    location: 'Sample Depot E',
    applicationNote: 'Simulated pack with SoH below 60% minimum threshold.',
  },
  {
    id: 'IND-EVB-6204',
    manufacturer: 'Sample OEM',
    chemistry: 'LFP',
    owner: 'Sample Fleet Operator',
    vehicle: 'Sample EV - XX 00 XX 0000',
    age: '1.6 years',
    ageMonths: 19,
    warranty: 'Active Warranty',
    soh: 84,
    cycles: 850,
    maxTempC: 36,
    voltageAnomaly: false,
    temperature: {
      current: 30,
      average: 28,
      max: 36,
    },
    location: 'Sample Depot F',
    applicationNote: 'Simulated commercial fleet delivery pack within healthy operating parameters.',
  },
]

/**
 * Helper to find battery by ID with fallback to primary demo battery
 */
export function getBatteryById(id: string): SimulatedBattery {
  const found = simulatedBatteries.find(
    (b) => b.id.toLowerCase() === id.trim().toLowerCase()
  )
  return found || simulatedBatteries[0]
}

/**
 * Helper to get pre-evaluated battery decision
 */
export function getEvaluatedBattery(battery: SimulatedBattery): {
  battery: SimulatedBattery
  evaluation: DecisionOutput
} {
  return {
    battery,
    evaluation: decisionEngine(battery),
  }
}
