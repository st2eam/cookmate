import Taro, { useDidHide, useDidShow } from '@tarojs/taro';
import { useCallback, useEffect, useRef, useState } from 'react';
import config from '../../../.cloudbase/project.json';
import { newLocalId, type ChoreLog, type ChoreTemplate, type StockBatch } from './local';
import type { Plan } from './plans';
import { openHomeSection } from './sections';
import { createMutationAttempts } from './mutationAttempts';

export type TaskSetup =
  | { mode: 'assigned'; assignee: string; confirmation: 'direct' | 'review' }
  | { mode: 'together' }
  | { mode: 'bounty'; points: number };

export interface SharedTask {
  mode: TaskSetup['mode'];
  assignee: string;
  participants: string[];
  confirmation: 'direct' | 'review' | 'both';
  points: number;
  done: string[];
  cancelBy?: string;
  responses?: Record<string, string>;
  proof?: Record<string, string>;
}

type Metadata = { id: string; actor: string; version: number; changedAt: string };
export type SharedPlan = Metadata & Pick<Plan, 'title' | 'place' | 'scheduledAt' | 'scheduledInstant' | 'recipeId' | 'completedAt'> & {
  kind: 'plan';
  status: 'pending' | 'accepted' | 'review' | 'declined' | 'cancelled' | 'completed';
  task?: SharedTask;
  taskSource?: Plan['taskSource'] | 'general';
  assignee?: string;
  assignments: Partial<Record<'shop' | 'prep', string>>;
  steps: Partial<Record<'shop' | 'prep', boolean>>;
};
export type SharedChore = Metadata & ChoreLog & { kind: 'chore'; thanked?: boolean };
type SharedTemplate = Metadata & ChoreTemplate & { kind: 'template' };
type SharedStock = Metadata & StockBatch & { kind: 'stock' };
export type Notice = Metadata & { kind: 'notice'; title: string; planId: string; read: boolean };
type SharedItem = SharedPlan | SharedChore | SharedTemplate | SharedStock | Notice;
export interface Snapshot {
  actor: string;
  homeId?: string;
  members?: string[];
  names?: Record<string, string>;
  items: SharedItem[];
}

type Request = { action: string } & Record<string, unknown>;
type Reply<T> = { ok: true; data: T } | { ok: false; error: string; code: string };
const webKey = 'cookmate.household.web.started';
const functionName = 'cookmate-household';
export const householdEnabled = config.householdEnabled;
export { homeRoute } from './sections';
export const webRoot = 'https://st2eam.github.io/cookmate/';

class HouseholdError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

let client: Promise<ReturnType<typeof import('@cloudbase/js-sdk').default.init>> | undefined;

function browserClient() {
  if (process.env.TARO_ENV === 'h5') {
    if (!client) {
      client = import(/* webpackChunkName: "household-cloud" */ '@cloudbase/js-sdk').then(async ({ default: sdk }) => {
        const app = sdk.init({ env: config.envId, region: config.region });
        const auth = app.auth({ persistence: 'local' });
        if (!await auth.getLoginState()) await auth.signInAnonymously();
        return app;
      }).catch((error) => {
        client = undefined;
        throw error;
      });
    }
    return client;
  }
  return Promise.reject(new Error('Browser authorization requires H5'));
}

export async function householdCall<T>(data: Request): Promise<T> {
  try {
    const response = process.env.TARO_ENV === 'weapp'
      ? await wx.cloud.callFunction({ name: functionName, data })
      : await (await browserClient()).callFunction({ name: functionName, data });
    const reply = response.result as Reply<T> | undefined;
    if (!reply || typeof reply.ok !== 'boolean') throw new Error('Unrecognized household response');
    if (!reply.ok) throw new HouseholdError(reply.code, reply.error);
    return reply.data;
  } catch (error) {
    if (error instanceof HouseholdError) throw error;
    throw new HouseholdError('UNAVAILABLE', '家庭服务暂时不可用，请联网后重试。');
  }
}

export function householdMutation<T>(data: Request, op = newLocalId()) {
  return householdCall<T>({ ...data, op });
}

export function useHouseholdMutation(snapshot?: Snapshot) {
  const attempts = useRef<ReturnType<typeof createMutationAttempts>>();
  attempts.current ??= createMutationAttempts(newLocalId);
  return async function mutate<T>(data: Request, op?: string): Promise<T> {
    const signature = JSON.stringify([snapshot?.actor, snapshot?.homeId, data]);
    const current = attempts.current!;
    try {
      const result = await householdMutation<T>(data, op ?? current.get(signature));
      current.clear(signature);
      return result;
    } catch (error) {
      if (!(error instanceof HouseholdError) || error.code !== 'UNAVAILABLE') current.clear(signature);
      throw error;
    }
  };
}

export function startBrowserAuthorization() {
  Taro.setStorageSync(webKey, true);
  return householdCall<{ code?: string; authorized?: boolean }>({ action: 'login.start' });
}

export function snapshotEligible() {
  if (!householdEnabled) return false;
  try {
    return process.env.TARO_ENV === 'weapp' || Taro.getStorageSync(webKey) === true;
  } catch {
    return false;
  }
}

export function useHousehold() {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [state, setState] = useState<'idle' | 'ready' | 'unauthorized' | 'offline'>('idle');
  const [visible, setVisible] = useState(true);
  const request = useRef(0);

  const refresh = useCallback(async () => {
    if (!snapshotEligible()) return;
    const sequence = ++request.current;
    try {
      const next = await householdCall<Snapshot>({ action: 'home.snapshot' });
      if (request.current !== sequence) return;
      setSnapshot(next);
      setState('ready');
    } catch (error) {
      if (request.current !== sequence) return;
      const code = error instanceof HouseholdError ? error.code : '';
      if (code === 'UNAUTHORIZED' || code === 'NO_HOME') {
        setSnapshot(undefined);
        setState('unauthorized');
      } else {
        setState('offline');
      }
    }
  }, []);
  useDidShow(() => setVisible(true));
  useDidHide(() => setVisible(false));

  useEffect(() => {
    if (!visible) return;
    void refresh();
    const timer = setInterval(() => { void refresh(); }, 25_000);
    const onFocus = () => { void refresh(); };
    if (process.env.TARO_ENV === 'h5') {
      window.addEventListener('focus', onFocus);
      window.addEventListener('online', onFocus);
    }
    return () => {
      request.current++;
      clearInterval(timer);
      if (process.env.TARO_ENV === 'h5') {
        window.removeEventListener('focus', onFocus);
        window.removeEventListener('online', onFocus);
      }
    };
  }, [visible, refresh]);

  return { snapshot, state, refresh };
}

export function sharePlan(plan: Plan, task: TaskSetup) {
  const { id, title, recipeId, place, scheduledAt, scheduledInstant } = plan;
  return householdMutation<SharedPlan>({
    action: 'item.add', kind: 'plan',
    item: { id, title, recipeId, place, scheduledAt, task, taskSource: plan.taskSource,
      scheduledInstant: scheduledInstant ?? (scheduledAt ? new Date(scheduledAt).toISOString() : undefined) },
  }, id);
}

let stockIntent: string | undefined;

export async function openStockForPurchase(name: string) {
  stockIntent = name;
  await openHomeSection('stock');
}

export function takeStockIntent() {
  const next = stockIntent;
  stockIntent = undefined;
  return next;
}
