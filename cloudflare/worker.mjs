import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const hashPassword = promisify(scrypt);
const week = 604800;
const headers = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
};
const json = (value, status = 200, extra = {}) => Response.json(value, {
    status,
    headers: { ...headers, 'Cache-Control': 'no-store', ...extra },
});
const error = (message, status) => json({ error: message }, status);
const tokenHash = token => createHash('sha256').update(token).digest('hex');
const now = () => Math.floor(Date.now() / 1000);
const passwordDigest = (password, salt) =>
    hashPassword(password, Buffer.from(salt, 'hex'), 64, { N: 16384, r: 8, p: 1 });

async function readBody(request, limit = 262144) {
    if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
        throw error('JSON required', 415);
    }
    const reader = request.body?.getReader();
    if (!reader) throw error('Invalid JSON', 400);
    const decoder = new TextDecoder();
    let size = 0;
    let body = '';
    try {
        for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
            size += chunk.value.length;
            if (size > limit) {
                await reader.cancel();
                throw error('Request too large', 413);
            }
            body += decoder.decode(chunk.value, { stream: true });
        }
        const value = JSON.parse(body + decoder.decode());
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
        return value;
    } catch (failure) {
        if (failure instanceof Response) throw failure;
        throw error('Invalid JSON', 400);
    }
}

function sessionCookie(token, age) {
    return `mv_session=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;
}

async function account(request, db) {
    const data = await readBody(request);
    const name = typeof data.name === 'string' ? data.name.toLowerCase().trim() : '';
    const password = typeof data.password === 'string' ? data.password : '';
    const length = [...password].length;
    if (!/^[a-z0-9_]{3,32}$/.test(name) || length < 12 || length > 128) {
        return error('Use a 3–32 character username and a password of 12–128 characters.', 400);
    }
    const token = randomBytes(32).toString('base64url');
    const session = db.prepare('INSERT INTO sessions (token, name, expires) VALUES (?, ?, ?)')
        .bind(tokenHash(token), name, now() + week);
    if (data.create === true) {
        const salt = randomBytes(16).toString('hex');
        const digest = (await passwordDigest(password, salt)).toString('hex');
        const insert = db.prepare('INSERT INTO profiles (name, salt, digest) VALUES (?, ?, ?)')
            .bind(name, salt, digest);
        try {
            await db.batch([insert, session]);
        } catch (failure) {
            if (await db.prepare('SELECT name FROM profiles WHERE name = ?').bind(name).first()) {
                return error('Username unavailable', 409);
            }
            throw failure;
        }
    } else {
        const profile = await db.prepare('SELECT salt, digest FROM profiles WHERE name = ?')
            .bind(name).first();
        if (!profile) return error('Invalid login', 401);
        const actual = await passwordDigest(password, profile.salt);
        if (!timingSafeEqual(actual, Buffer.from(profile.digest, 'hex'))) {
            return error('Invalid login', 401);
        }
        await session.run();
    }
    return json({ name }, 200, { 'Set-Cookie': sessionCookie(token, week) });
}

async function progress(request, db, hashedToken) {
    const profile = await db.prepare(
        'SELECT name FROM sessions WHERE token = ? AND expires > ?'
    ).bind(hashedToken, now()).first();
    if (!profile) return error('Sign in first', 401);

    if (request.method === 'GET') {
        const { progress, revision } = await db.prepare(
            'SELECT progress, revision FROM profiles WHERE name = ?'
        ).bind(profile.name).first();
        return json({ name: profile.name, progress: JSON.parse(progress), revision });
    }

    const data = await readBody(request);
    if (!data.progress || typeof data.progress !== 'object' || Array.isArray(data.progress) ||
        !Number.isSafeInteger(data.revision)) {
        return error('Invalid data', 400);
    }
    const updated = await db.prepare(
        'UPDATE profiles SET progress = ?, revision = revision + 1 WHERE name = ? AND revision = ? RETURNING revision'
    ).bind(JSON.stringify(data.progress), profile.name, data.revision).first();
    return updated ? json(updated) : error('Cloud changed on another device. Reload before saving.', 409);
}

// Room access tokens are separate from profile sessions.
const roomLifetime = 7200;
const roomCapacity = 6;
const presenceWindow = 40;
const roomCode = /^[0-9A-F]{12}$/;
const roomMemberId = /^[0-9a-f]{24}$/;
const roomFileLimit = 1400000;
const roomFileTypes = new Map(Object.entries({
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
    pdf: 'application/pdf', txt: 'text/plain', csv: 'text/csv',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}));
const roomSchema = [
    'CREATE TABLE IF NOT EXISTS math_rooms (code TEXT PRIMARY KEY, host TEXT NOT NULL, expires INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS math_room_members (id TEXT PRIMARY KEY, room TEXT NOT NULL REFERENCES math_rooms(code) ON DELETE CASCADE, token TEXT NOT NULL, name TEXT NOT NULL, seen INTEGER NOT NULL, voice INTEGER NOT NULL DEFAULT 0)',
    'CREATE INDEX IF NOT EXISTS math_room_presence ON math_room_members(room, seen)',
    'CREATE TABLE IF NOT EXISTS math_room_events (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL REFERENCES math_rooms(code) ON DELETE CASCADE, author TEXT NOT NULL, name TEXT NOT NULL, kind TEXT NOT NULL, target TEXT, payload TEXT NOT NULL, created INTEGER NOT NULL)',
    'CREATE INDEX IF NOT EXISTS math_room_history ON math_room_events(room, id)',
];
let roomSetup;
const roomRate = new Map();
async function setupRooms(db) {
    roomSetup ??= db.batch(roomSchema.map(sql => db.prepare(sql))).catch(failure => {
        roomSetup = undefined;
        throw failure;
    });
    await roomSetup;
}
function validateRoomEvent(data) {
    const { kind, payload } = data;
    if (kind === 'chat' && typeof payload === 'string' && payload.trim() && payload.length <= 400) return payload.trim();
    const view = value => typeof value === 'string' && /^(?:board|learn(?:~\d+-\d+(?::\d{1,2}:\d{1,2})?)?|practice(?:~[a-z0-9:-]{1,48})?|worksheet|quiz|games|arcade|gamelab|platformer|triangle-lab|play-[0-7](?:~[0-5])?)$/.test(value);
    if (kind === 'game' && payload) {
        const {mission, position, action, field, value, values, edit} = payload;
        const text = value => typeof value === 'string' && value.length <= 40;
        if (Number.isInteger(mission) && mission >= 0 && mission <= 7 &&
            Number.isInteger(position) && position >= 0 && position < (mission === 0 ? 6 : 3)) {
            if (action === 'input' && (field === 0 || field === 1) && text(value) && Number.isSafeInteger(edit))
                return {mission, position, action, field, value, edit};
            if (action === 'submit' && Array.isArray(values) &&
                values.length === ([3,4,5].includes(mission) ? 1 : 2) && values.every(text))
                return {mission, position, action, values};
            if (action === 'next' || action === 'hint') return {mission, position, action};
        }
    }
    if (kind === 'clear' && (payload === null || view(payload))) return payload;
    if (kind === 'clear-own' && view(payload)) return payload;
    if (kind === 'view' && view(payload)) return payload;
    if (kind === 'scroll' && payload && view(payload.view) &&
        Number.isSafeInteger(payload.offset) && payload.offset >= 0 && payload.offset <= 12000) return {view:payload.view,offset:payload.offset};
    if (kind === 'stroke' && payload && ['#6037a6','#18668d','#b12f54','#241c36'].includes(payload.color)
        && Array.isArray(payload.points) && payload.points.length >= 1 && payload.points.length <= 400 &&
        payload.points.every(point => Array.isArray(point) && point.length === 2 &&
            point.every(value => typeof value === 'number' && value >= 0 && value <= 1))) {
        const surface = payload.surface ?? 'board';
        const offset = payload.offset ?? 0;
        const {height} = payload;
        if (view(surface) && Number.isSafeInteger(offset) && offset >= 0 && offset <= 12000 &&
            (height === undefined || (Number.isFinite(height) && height > 0 && height <= 10000))) {
            return { color: payload.color, points: payload.points, surface, offset, height };
        }
    }
    if (kind === 'signal' && payload && ['offer','answer'].includes(payload.type) &&
        typeof payload.sdp === 'string' && payload.sdp.length <= 18000 && roomMemberId.test(data.target)) {
        return { type: payload.type, sdp: payload.sdp };
    }
    throw error('Invalid room update', 400);
}

function validateAttachment(payload) {
    const {name, bytes} = payload ?? {};
    if (typeof name !== 'string' || !name.trim() || name.length > 120 || /[\x00-\x1f\x7f/\\]/.test(name))
        throw error('Choose a file with a valid filename.', 400);
    const type = roomFileTypes.get(name.split('.').pop().toLowerCase());
    if (!type) throw error('Choose an image, PDF, text, CSV, or Office document.', 415);
    if (typeof bytes !== 'string' || !bytes || bytes.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(bytes))
        throw error('Invalid file data.', 400);
    const size = bytes.length * 3 / 4 - (bytes.match(/=+$/)?.[0].length ?? 0);
    if (size > roomFileLimit) throw error('Files must be 1.4 MB or smaller.', 413);
    return {name, type, size, bytes};
}

async function rooms(request, db, attachmentRequest) {
    if (request.method !== 'POST') return error('Use POST', 405);
    const origin = request.headers.get('Origin');
    if (origin !== new URL(request.url).origin) return error('Invalid request origin', 403);
    const data = await readBody(request, attachmentRequest ? 1900000 : undefined);
    if (attachmentRequest !== (data.action === 'upload' || data.action === 'download'))
        return error('Unknown room action', 400);
    const timestamp = now();
    await setupRooms(db);
    const sql = (query, ...args) => db.prepare(query).bind(...args);
    if (data.action === 'create' || data.action === 'join') {
        const ip = request.headers.get('CF-Connecting-IP') || 'local';
        if (roomRate.size > 2000) {
            for (const [key, entry] of roomRate) if (entry.until < timestamp) roomRate.delete(key);
            if (roomRate.size > 2000 && !roomRate.has(ip)) return error('Try again shortly.', 429);
        }
        const previous = roomRate.get(ip);
        const entry = previous?.until >= timestamp ? previous : { count: 0, until: timestamp + 60 };
        roomRate.set(ip, entry);
        if (++entry.count > 36) return error('Too many room requests. Try again in a minute.', 429);
        const name = typeof data.name === 'string' ? data.name.trim() : '';
        if (!name || name.length > 24 || /[\u0000-\u001f\u007f]/.test(name)) return error('Enter a nickname of 1–24 characters.', 400);
        await sql('DELETE FROM math_rooms WHERE expires <= ?', timestamp).run();
        const id = randomBytes(12).toString('hex');
        const token = randomBytes(32).toString('hex');
        const creating = data.action === 'create';
        const code = creating ? randomBytes(6).toString('hex').toUpperCase() : String(data.code || '');
        if (!roomCode.test(code)) return error('Check the 12-character invite code.', 400);
        if (creating) {
            await db.batch([
                sql('INSERT INTO math_rooms(code, host, expires) VALUES (?, ?, ?)', code, id, timestamp + roomLifetime),
                sql('INSERT INTO math_room_members(id, room, token, name, seen) VALUES (?, ?, ?, ?, ?)', id, code, tokenHash(token), name, timestamp),
            ]);
        } else {
            const joined = await sql(`INSERT INTO math_room_members(id,room,token,name,seen)
                SELECT ?, code, ?, ?, ? FROM math_rooms WHERE code = ? AND expires > ? AND
                (SELECT COUNT(*) FROM math_room_members WHERE room = ? AND seen > ?) < ?
                RETURNING id`, id, tokenHash(token), name, timestamp, code, timestamp, code, timestamp - presenceWindow, roomCapacity).first();
            if (!joined) return error('Room is full or the invite has expired.', 409);
        }
        return json({ code, id, token, host: creating });
    }

    const { code, id, token } = data;
    if (!roomCode.test(code) || !roomMemberId.test(id) || typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) return error('Join a room first.', 401);
    const member = await sql(`SELECT m.name, m.seen, r.host FROM math_room_members m JOIN math_rooms r ON m.room = r.code
         WHERE m.id = ? AND m.room = ? AND m.token = ? AND r.expires > ?`, id, code, tokenHash(token), timestamp).first();
    if (!member) return error('This room has ended or your invite is no longer active.', 410);

    if (data.action === 'download') {
        if (!Number.isSafeInteger(data.fileId) || data.fileId <= 0) return error('File unavailable.', 404);
        const file = await sql("SELECT payload FROM math_room_events WHERE room = ? AND id = ? AND kind = 'attachment'",
            code, data.fileId).first();
        if (!file) return error('File unavailable.', 404);
        const {type, bytes} = JSON.parse(file.payload);
        return new Response(Buffer.from(bytes, 'base64'), {headers: {
            ...headers, 'Cache-Control': 'no-store', 'Content-Type': type, 'Content-Disposition': 'attachment',
        }});
    }
    if (data.action === 'upload') {
        if (member.seen <= timestamp - presenceWindow) return error('Reconnect before sending a file.', 409);
        const file = validateAttachment(data.file);
        const result = await sql(`INSERT INTO math_room_events(room,author,name,kind,payload,created)
            SELECT ?, ?, ?, 'attachment', ?, ? WHERE
            (SELECT COUNT(*) FROM math_room_events WHERE room = ?) < 4000 AND
            (SELECT COUNT(*) FROM math_room_events WHERE room = ? AND kind = 'attachment') < 12
            RETURNING id`, code, id, member.name, JSON.stringify(file), timestamp, code, code).first();
        return result ? json(result) : error('This room has reached its file limit.', 429);
    }

    if (data.action === 'end' || data.action === 'remove') {
        if (member.host !== id) return error('Only the host can do that.', 403);
        if (data.action === 'end') await sql('DELETE FROM math_rooms WHERE code = ?', code).run();
        else if (roomMemberId.test(data.target) && data.target !== id) {
            await sql('DELETE FROM math_room_members WHERE room = ? AND id = ?', code, data.target).run();
        }
        return json({ ok: true });
    }
    if (data.action === 'leave') {
        if (member.host === id) await sql('UPDATE math_room_members SET seen = 0, voice = 0 WHERE room = ? AND id = ?', code, id).run();
        else await sql('DELETE FROM math_room_members WHERE room = ? AND id = ?', code, id).run();
        return json({ ok: true });
    }
    if (data.action === 'voice' || data.action === 'sync') {
        if (data.action === 'voice') {
            await sql('UPDATE math_room_members SET voice = ?, seen = ? WHERE room = ? AND id = ?', data.voice === true ? 1 : 0, timestamp, code, id).run();
        } else if (member.seen < timestamp - 10) {
            await sql(`UPDATE math_room_members SET seen = ?, voice = CASE WHEN seen <= ? THEN 0 ELSE voice END
                WHERE room = ? AND id = ? AND (seen > ? OR
                (SELECT COUNT(*) FROM math_room_members WHERE room = ? AND seen > ?) < ?)`,
                timestamp, timestamp - presenceWindow, code, id, timestamp - presenceWindow, code, timestamp - presenceWindow, roomCapacity).run();
        }
        if (data.action === 'voice') return json({ ok: true });
        const after = Number.isSafeInteger(data.after) && data.after > 0 ? data.after : 0;
        const [active, events] = await db.batch([
            sql('SELECT id, name, voice FROM math_room_members WHERE room = ? AND seen > ? ORDER BY seen, id', code, timestamp - presenceWindow),
            sql(`SELECT id, author, name, kind,
            CASE WHEN kind = 'attachment' THEN json_remove(payload, '$.bytes') ELSE payload END AS payload
            FROM math_room_events WHERE room = ? AND id > ? AND
            (target IS NULL OR (target = ? AND created >= ?)) ORDER BY id LIMIT 100`, code, after, id, timestamp - 30),
        ]);
        if (!active.results.some(person => person.id === id)) return error('The room is full. Try rejoining later.', 410);
        return json({ host: member.host, people: active.results, events: events.results.map(event => ({ ...event, payload: JSON.parse(event.payload) })) });
    }
    if (data.action === 'event') {
        if (member.seen <= timestamp - presenceWindow) return error('Reconnect before sending an update.', 409);
        const payload = validateRoomEvent(data);
        if (['clear','view','scroll'].includes(data.kind) && member.host !== id) return error('Only the host can do that.', 403);
        const target = data.kind === 'signal' ? data.target : null;
        if (target && !await sql('SELECT id FROM math_room_members WHERE room = ? AND id = ? AND seen > ?',
            code, target, timestamp - presenceWindow).first()) return error('That person has left voice.', 409);
        const result = await sql(`INSERT INTO math_room_events(room,author,name,kind,target,payload,created)
            SELECT ?, ?, ?, ?, ?, ?, ? WHERE
            (SELECT COUNT(*) FROM math_room_events WHERE room = ?) < 4000 AND
            (SELECT COUNT(*) FROM math_room_events WHERE room = ? AND author = ? AND created >= ?) < 35
            RETURNING id`, code, id, member.name, data.kind, target, JSON.stringify(payload), timestamp,
            code, code, id, timestamp - 5).first();
        return result ? json(result) : error('Room update limit reached. Wait a moment or start a new room.', 429);
    }
    return error('Unknown room action', 400);
}

export default {
    async fetch(request, env) {
        const path = new URL(request.url).pathname;
        if (!path.startsWith('/api/')) {
            const response = await env.ASSETS.fetch(request);
            const decorated = new Response(response.body, response);
            for (const [key, value] of Object.entries(headers)) decorated.headers.set(key, value);
            const url = new URL(request.url);
            if (path === '/' && url.searchParams.get('group') === '1') decorated.headers.set('X-Frame-Options','SAMEORIGIN');
            return decorated;
        }

        try {
            const db = env.DB;
            if (path === '/api/rooms' || path === '/api/room-file') return await rooms(request, db, path === '/api/room-file');
            const method = request.method;
            const cookie = request.headers.get('Cookie')?.match(/(?:^|;\s*)mv_session=([^;]*)/);
            if (path === '/api/account' && method === 'POST') return await account(request, db);
            if (path === '/api/progress' && (method === 'GET' || method === 'PUT')) {
                if (!cookie) return error('Sign in first', 401);
                return await progress(request, db, tokenHash(cookie[1]));
            }
            if (path === '/api/logout' && method === 'POST') {
                if (cookie) await db.prepare('DELETE FROM sessions WHERE token = ?').bind(tokenHash(cookie[1])).run();
                return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
            }
            return error('Not found', 404);
        } catch (failure) {
            if (failure instanceof Response) return failure;
            console.error('MathVerse API failed', failure?.name);
            return error('Cloud service temporarily unavailable', 503);
        }
    },
};

