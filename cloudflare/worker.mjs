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

async function readBody(request) {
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
            if (size > 262144) {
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

export default {
    async fetch(request, env) {
        const path = new URL(request.url).pathname;
        if (!path.startsWith('/api/')) {
            const response = await env.ASSETS.fetch(request);
            const decorated = new Response(response.body, response);
            for (const [key, value] of Object.entries(headers)) decorated.headers.set(key, value);
            return decorated;
        }

        try {
            const db = env.DB;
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
