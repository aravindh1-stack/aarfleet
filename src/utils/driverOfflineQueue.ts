import type { DriverTripStep } from '../types/fleet';

const QUEUE_STORAGE_KEY = 'aarfleet-driver-offline-queue-v1';

export type QueuedDriverAction =
  | {
      id: string;
      kind: 'trip-step';
      createdAt: string;
      payload: { tripId: string; nextStep: DriverTripStep };
    }
  | {
      id: string;
      kind: 'odometer';
      createdAt: string;
      payload: {
        driverId: string;
        vehicleReg: string;
        startKm: number;
        endKm: number;
        photoDataUrl?: string;
      };
    }
  | {
      id: string;
      kind: 'fuel';
      createdAt: string;
      payload: {
        driverId: string;
        vehicleReg: string;
        liters: number;
        fuelCost: number;
        odometerKm: number;
        stationName: string;
        receiptPhotoUrl?: string;
      };
    }
  | {
      id: string;
      kind: 'attendance';
      createdAt: string;
      payload: { driverId: string; action: 'in' | 'out' };
    };

type NewActionPayload =
  | Omit<Extract<QueuedDriverAction, { kind: 'trip-step' }>, 'id' | 'createdAt'>
  | Omit<Extract<QueuedDriverAction, { kind: 'odometer' }>, 'id' | 'createdAt'>
  | Omit<Extract<QueuedDriverAction, { kind: 'fuel' }>, 'id' | 'createdAt'>
  | Omit<Extract<QueuedDriverAction, { kind: 'attendance' }>, 'id' | 'createdAt'>;

export function getDriverQueue(): QueuedDriverAction[] {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedDriverAction[]) : [];
  } catch {
    return [];
  }
}

function saveDriverQueue(items: QueuedDriverAction[]): void {
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully on constrained devices
  }
}

export function enqueueDriverAction(action: NewActionPayload): QueuedDriverAction {
  const item = {
    ...action,
    id: `drvq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  } as QueuedDriverAction;
  const next = [...getDriverQueue(), item];
  saveDriverQueue(next);
  return item;
}

export interface FlushQueueHandlers {
  onAdvanceTripStep: (tripId: string, nextStep: DriverTripStep) => Promise<void> | void;
  onSubmitDriverOdometer: (payload: {
    driverId: string;
    vehicleReg: string;
    startKm: number;
    endKm: number;
    photoDataUrl?: string;
  }) => Promise<void> | void;
  onSubmitDriverFuel: (payload: {
    driverId: string;
    vehicleReg: string;
    liters: number;
    fuelCost: number;
    odometerKm: number;
    stationName: string;
    receiptPhotoUrl?: string;
  }) => Promise<void> | void;
  onPunchAttendance: (driverId: string, action: 'in' | 'out') => Promise<void> | void;
}

/**
 * Replays queued driver updates sequentially when connectivity returns.
 * Removes succeeded items and retains any that still fail for the next retry.
 */
export async function flushDriverQueue(
  handlers: FlushQueueHandlers
): Promise<{ syncedCount: number; remainingCount: number }> {
  const queue = getDriverQueue();
  if (queue.length === 0) {
    return { syncedCount: 0, remainingCount: 0 };
  }

  const remaining: QueuedDriverAction[] = [];
  let syncedCount = 0;

  for (const item of queue) {
    try {
      if (item.kind === 'trip-step') {
        await handlers.onAdvanceTripStep(item.payload.tripId, item.payload.nextStep);
      } else if (item.kind === 'odometer') {
        await handlers.onSubmitDriverOdometer(item.payload);
      } else if (item.kind === 'fuel') {
        await handlers.onSubmitDriverFuel(item.payload);
      } else if (item.kind === 'attendance') {
        await handlers.onPunchAttendance(item.payload.driverId, item.payload.action);
      }
      syncedCount += 1;
    } catch {
      remaining.push(item);
    }
  }

  saveDriverQueue(remaining);
  return { syncedCount, remainingCount: remaining.length };
}
