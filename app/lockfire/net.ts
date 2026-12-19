import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export type FightRoom = {
  id: string;
  host: string;
  mapId: string;
  status: string;
  beat: number;
};

export type FightPlayer = {
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  health: number;
  alive: boolean;
  weapon: string;
  slot: number;
  updatedAt: number;
};

export type FightEvent = {
  id: string;
  type: 'hit' | 'kill';
  from: string;
  to: string;
  dmg: number;
  weapon: string;
  at: number;
};

const ROOMS = 'lockfireRooms';

function playerId(username: string) {
  return encodeURIComponent(username);
}

export function watchOpenFights(onRooms: (rooms: FightRoom[]) => void, onError: (message: string) => void) {
  const q = query(collection(db, ROOMS), where('status', '==', 'open'));
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const rooms = snap.docs
        .map((item) => {
          const data = item.data();
          return {
            id: item.id,
            host: String(data.host || 'Player'),
            mapId: String(data.mapId || 'arena'),
            status: String(data.status || 'closed'),
            beat: Number(data.beat || data.createdAt || 0),
          };
        })
        .filter((room) => now - room.beat < 25000)
        .sort((a, b) => b.beat - a.beat);
      onRooms(rooms);
    },
    () => onError('Could not load open fights.'),
  );
}

export async function hostFight(username: string, mapId: string) {
  const ref = doc(collection(db, ROOMS));
  const now = Date.now();
  await setDoc(ref, {
    host: username,
    mapId,
    status: 'open',
    createdAt: now,
    beat: now,
  });
  await setDoc(doc(db, ROOMS, ref.id, 'players', playerId(username)), {
    name: username,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    health: 100,
    alive: true,
    weapon: 'assault',
    slot: 0,
    updatedAt: now,
  });
  return ref.id;
}

export async function joinFight(roomId: string, username: string) {
  const roomRef = doc(db, ROOMS, roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists() || snap.data().status !== 'open') {
    throw new Error('That fight is closed.');
  }
  const existing = await getDocs(collection(db, ROOMS, roomId, 'players'));
  const mine = existing.docs.find((item) => item.id === playerId(username));
  const slot = mine ? Number(mine.data().slot || 1) : existing.size;
  await setDoc(doc(db, ROOMS, roomId, 'players', playerId(username)), {
    name: username,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    health: 100,
    alive: true,
    weapon: 'assault',
    slot,
    updatedAt: Date.now(),
  });
  return { mapId: String(snap.data().mapId || 'arena'), slot, host: String(snap.data().host || '') };
}

export async function publishFighter(roomId: string, player: FightPlayer) {
  await setDoc(doc(db, ROOMS, roomId, 'players', playerId(player.name)), {
    ...player,
    updatedAt: Date.now(),
  });
}

export async function beatRoom(roomId: string) {
  await updateDoc(doc(db, ROOMS, roomId), { beat: Date.now(), status: 'open' });
}

export async function sendFightEvent(roomId: string, event: Omit<FightEvent, 'id'>) {
  await addDoc(collection(db, ROOMS, roomId, 'events'), event);
}

export function watchFight(
  roomId: string,
  onPlayers: (players: FightPlayer[]) => void,
  onEvent: (event: FightEvent) => void,
) {
  const stopPlayers = onSnapshot(collection(db, ROOMS, roomId, 'players'), (snap) => {
    onPlayers(
      snap.docs.map((item) => {
        const data = item.data();
        return {
          name: String(data.name || 'Player'),
          x: Number(data.x || 0),
          y: Number(data.y || 0),
          z: Number(data.z || 0),
          yaw: Number(data.yaw || 0),
          pitch: Number(data.pitch || 0),
          health: Number(data.health || 0),
          alive: data.alive !== false,
          weapon: String(data.weapon || 'assault'),
          slot: Number(data.slot || 0),
          updatedAt: Number(data.updatedAt || 0),
        };
      }),
    );
  });
  const joinedAt = Date.now() - 1500;
  const stopEvents = onSnapshot(collection(db, ROOMS, roomId, 'events'), (snap) => {
    snap.docChanges().forEach((change) => {
      if (change.type !== 'added') return;
      const data = change.doc.data();
      const at = Number(data.at || 0);
      if (at < joinedAt) return;
      onEvent({
        id: change.doc.id,
        type: data.type === 'kill' ? 'kill' : 'hit',
        from: String(data.from || ''),
        to: String(data.to || ''),
        dmg: Number(data.dmg || 0),
        weapon: String(data.weapon || ''),
        at,
      });
    });
  });
  const stopRoom = onSnapshot(doc(db, ROOMS, roomId), (snap) => {
    if (!snap.exists() || snap.data().status !== 'open') onEvent({
      id: 'closed',
      type: 'kill',
      from: '',
      to: '',
      dmg: 0,
      weapon: 'closed',
      at: Date.now(),
    });
  });
  return () => {
    stopPlayers();
    stopEvents();
    stopRoom();
  };
}

export async function leaveFight(roomId: string, username: string, isHost: boolean) {
  await deleteDoc(doc(db, ROOMS, roomId, 'players', playerId(username))).catch(() => {});
  if (isHost) {
    await updateDoc(doc(db, ROOMS, roomId), { status: 'closed', beat: Date.now() }).catch(() => {});
  }
}
