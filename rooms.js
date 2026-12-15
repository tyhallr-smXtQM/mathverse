const $ = id => document.getElementById(id);
const invite = $('invite');
const urlCode = new URL(location.href).searchParams.get('code');
if (urlCode) invite.value = urlCode;
const allowedView = /^(?:board|learn(?:~\d+-\d+)?|practice(?:~[a-z0-9:-]{1,48})?|worksheet|quiz|games|arcade|gamelab|platformer|triangle-lab|play-[0-7])$/;
const board = $('drawing');
const paint = board.getContext('2d');
const peers = new Map();
const viewButtons = [...document.querySelectorAll('[data-view]')];
let room, timer, lastEvent, lastView, hostId, queuedView, pointer, activeStroke, mic, presentation;
let messages = [];
let strokes = [];

async function request(action, body = {}, session = room) {
    const response = await fetch('/api/rooms', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({...session, ...body, action}),
        signal: AbortSignal.timeout(10000),
    });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error || 'Room unavailable.'), { status:response.status });
    return result;
}
const send = (kind, payload, target) => request('event', {kind,payload,target});
function status(text) { $('room-status').textContent = text; }
function mediaStatus(text) { $('media-status').textContent = text; }
function leave(message = '') {
    cancelAnimationFrame(paintFrame);
    clearTimeout(timer);
    room = null;
    activeStroke = null;
    pointer = null;
    for (const id of peers.keys()) closePeer(id);
    mic?.stop();
    presentation?.stop();
    mic = presentation = null;
    $('activity').removeAttribute('src');
    $('room').hidden = true;
    $('entry').hidden = false;
    $('entry-status').textContent = message;
    $('follow').checked = true;
    $('mic').textContent = 'Turn mic on';
    $('share').textContent = 'Share screen';
    $('enable-audio').hidden = true;
    mediaStatus('');
}
async function enter(action) {
    if (!$('nickname').reportValidity()) return;
    const controls = [$('create'), $('join-form').querySelector('[type=submit]')];
    controls.forEach(button => { button.disabled = true; });
    $('entry-status').textContent = 'Connecting…';
    try {
        room = await request(action, {
            name:$('nickname').value, code:invite.value.replace(/[\s-]/g,'').toUpperCase(),
        });
        previousBroadcast = undefined;
        lastEvent = 0;
        lastView = 'board';
        queuedView = null;
        strokes = [];
        messages = [];
        $('messages').replaceChildren();
        draw();
        $('code').textContent = room.code;
        $('end').hidden = $('clear').hidden = !room.host;
        $('follow-option').hidden = room.host;
        $('share').hidden = !room.host || !navigator.mediaDevices?.getDisplayMedia;
        $('entry').hidden = true;
        $('room').hidden = false;
        showView('board');
        await sync(room);
    } catch (err) {
        $('entry-status').textContent = err.message;
    } finally {
        controls.forEach(button => { button.disabled = false; });
    }
}
$('join-form').onsubmit = event => { event.preventDefault(); void enter('join'); };
$('create').onclick = () => enter('create');
$('copy').onclick = async () => {
    const url = new URL(location.pathname,location.origin);
    url.searchParams.set('code',room.code);
    try { await navigator.clipboard.writeText(url.href); status('Invite link copied.'); }
    catch { status('Share the code shown beside Copy invite link.'); }
};
$('leave').onclick = () => { void request('leave').catch(() => {}); leave(); };
$('end').onclick = async () => {
    if (!confirm('End this group for everyone?')) return;
    try { await request('end'); leave('Group ended.'); }
    catch (err) { status(err.message); }
};
$('chat-toggle').onclick = () => {
    $('chat').hidden = !$('chat').hidden;
    $('chat-toggle').setAttribute('aria-expanded', String(!$('chat').hidden));
    if (!$('chat').hidden) $('message').focus();
};
$('message-form').onsubmit = async event => {
    event.preventDefault();
    const input = $('message');
    const button = event.currentTarget.querySelector('button');
    const value = input.value.trim();
    if (!value || button.disabled) return;
    button.disabled = true;
    try { await send('chat',value); if (input.value.trim() === value) input.value = ''; }
    catch (err) { status(err.message); }
    finally { button.disabled = false; }
};
$('clear').onclick = async () => {
    if (!confirm('Clear the shared whiteboard?')) return;
    try { await send('clear',null); }
    catch (err) { status(err.message); }
};

function renderPeople(list, host) {
    $('people-count').textContent = 'People (' + list.length + ')';
    const items = list.map(person => {
        const item = document.createElement('li');
        item.textContent = person.name + (person.id === host ? ' · Host' : '') +
            (person.id === room.id ? ' (you)' : '') + (person.voice ? ' · Mic on' : '');
        if (room.host && person.id !== room.id) {
            const remove = document.createElement('button');
            remove.textContent = 'Remove';
            remove.setAttribute('aria-label', 'Remove ' + person.name);
            remove.onclick = async () => {
                if (!confirm('Remove ' + person.name + ' from this group?')) return;
                try { await request('remove',{target:person.id}); }
                catch (err) { status(err.message); }
            };
            item.append(remove);
        }
        return item;
    });
    const signature = list.map(person => [person.id,person.voice,person.name].join(':')).sort().join('|');
    if ($('people').dataset.signature !== signature) {
        $('people').dataset.signature = signature;
        $('people').replaceChildren(...items);
    }
}
function renderMessage(event) {
    const line = document.createElement('p');
    const author = document.createElement('strong');
    author.textContent = event.name + ': ';
    line.append(author,event.payload);
    messages.push(line);
    if (messages.length > 200) messages.shift().remove();
    $('messages').append(line);
    $('messages').scrollTop = $('messages').scrollHeight;
}
async function sync(session) {
    if (room !== session) return;
    let delay = 1200;
    try {
        const data = await request('sync',{after:lastEvent},session);
        if (room !== session) return;
        hostId = data.host;
        renderPeople(data.people,data.host);
        updatePeers(data.people);
        for (const event of data.events) {
            lastEvent = event.id;
            if (event.kind === 'signal') receiveSignal(event);
            else if (event.kind === 'stroke') strokes.push(event.payload);
            else if (event.kind === 'clear') strokes = [];
            else if (event.kind === 'chat') renderMessage(event);
            else if (event.kind === 'view') {
                lastView = event.payload;
                if (!room.host && $('follow').checked) showView(lastView);
            }
        }
        if (data.events.some(event => ['stroke','clear'].includes(event.kind))) scheduleDraw();
        if ($('room-status').textContent === 'Reconnecting to the group…') status('');
        if (data.events.length === 100) delay = 0;
    } catch (err) {
        if (room !== session) return;
        if (err.status === 410) { leave(err.message); return; }
        status('Reconnecting to the group…');
        delay = 3000;
    }
    if (room === session) timer = setTimeout(() => void sync(session),delay);
}

let paintFrame;
function renderStroke(stroke) {
    const points = stroke.points;
    paint.strokeStyle = paint.fillStyle = stroke.color;
    paint.lineWidth = 4;
    paint.lineJoin = paint.lineCap = 'round';
    paint.beginPath();
    points.forEach(([x,y],i) => i ? paint.lineTo(x*board.width,y*board.height) : paint.moveTo(x*board.width,y*board.height));
    if (points.length === 1) {
        const [x,y] = points[0];
        paint.arc(x*board.width,y*board.height,2,0,Math.PI*2);
        paint.fill();
    } else paint.stroke();
}
function draw() {
    paint.clearRect(0,0,board.width,board.height);
    strokes.forEach(renderStroke);
    if (activeStroke) renderStroke(activeStroke);
}
function scheduleDraw() {
    cancelAnimationFrame(paintFrame);
    paintFrame = requestAnimationFrame(draw);
}
function point(event) {
    const rect = board.getBoundingClientRect();
    const clamp = number => Math.max(0,Math.min(1,number));
    return [clamp((event.clientX-rect.left)/rect.width),clamp((event.clientY-rect.top)/rect.height)];
}
board.onpointerdown = event => {
    if (!room || pointer != null || event.button !== 0) return;
    pointer = event.pointerId;
    board.setPointerCapture(pointer);
    activeStroke = {color:$('pen').value, points:[point(event)]};
    scheduleDraw();
};
board.onpointermove = event => {
    if (event.pointerId !== pointer) return;
    const points = activeStroke.points;
    if (points.length < 400) points.push(point(event));
    else points[points.length-1] = point(event);
    scheduleDraw();
};
board.onlostpointercapture = event => {
    if (event.pointerId !== pointer) return;
    const stroke = activeStroke;
    activeStroke = null;
    pointer = null;
    scheduleDraw();
    void send('stroke',stroke).catch(err => status(err.message));
};

function showView(view) {
    const frame = $('activity');
    const boardVisible = view === 'board', screenVisible = view === 'screen';
    $('board').hidden = !boardVisible;
    $('remote-screen').hidden = !screenVisible;
    frame.hidden = boardVisible || screenVisible;
    const route = view.split('~')[0];
    viewButtons.forEach(button => {
        const name = button.dataset.view;
        const active = name === route || (name === 'games' && /^(?:play-|arcade|gamelab|platformer)/.test(route)) ||
            (name === 'practice' && ['quiz','worksheet'].includes(route)) || (name === 'learn' && route === 'triangle-lab');
        button.setAttribute('aria-pressed',String(active));
    });
    if (frame.hidden || !allowedView.test(view)) return;
    if (!frame.getAttribute('src')) {
        queuedView = view;
        frame.src = '/?group=1#' + route;
    } else frame.contentWindow.postMessage({type:'mv-room-view',view},location.origin);
}
let previousBroadcast;
function navigate(view) {
    if (!allowedView.test(view) || view === previousBroadcast) return;
    const old = previousBroadcast;
    previousBroadcast = view;
    void send('view',view).catch(err => {
        previousBroadcast = old;
        status(err.message);
    });
}
viewButtons.forEach(button => {
    button.onclick = () => {
        const view = button.dataset.view;
        if (!room.host) $('follow').checked = false;
        showView(view);
        if (room.host && view !== 'screen') navigate(view);
    };
});
$('follow').onchange = () => { if ($('follow').checked) showView(lastView); };
window.addEventListener('message',event => {
    const frame = $('activity');
    if (!room || event.origin !== location.origin || event.source !== frame.contentWindow) return;
    if (event.data?.type === 'mv-room-ready' && queuedView) {
        frame.contentWindow.postMessage({type:'mv-room-view',view:queuedView},location.origin);
        queuedView = null;
    }
    if (!frame.hidden && room.host && event.data?.type === 'mv-room-view') navigate(event.data.view);
});

function closePeer(id) {
    const peer = peers.get(id);
    if (!peer) return;
    peers.delete(id);
    peer.pc.close();
    peer.audio.remove();
    if ($('remote-screen').srcObject === peer.screen) {
        $('remote-screen').srcObject = null;
        const screenTab = viewButtons.find(button => button.dataset.view === 'screen');
        if (screenTab.getAttribute('aria-pressed') === 'true') showView('board');
        screenTab.hidden = true;
    }
}
function readyDescription(pc) {
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise(resolve => {
        const finish = () => {
            clearTimeout(timeout);
            pc.removeEventListener('icegatheringstatechange', gather);
            resolve();
        };
        const gather = () => { if (pc.iceGatheringState === 'complete') finish(); };
        const timeout = setTimeout(finish,4000);
        pc.addEventListener('icegatheringstatechange',gather);
    });
}
async function signal(peer, description) {
    await peer.pc.setLocalDescription(description);
    await readyDescription(peer.pc);
    if (room && peers.get(peer.id) === peer) await send('signal',peer.pc.localDescription.toJSON(),peer.id);
}
function peerFor(id) {
    if (peers.has(id)) return peers.get(id);
    if (typeof RTCPeerConnection !== 'function') return null;
    const pc = new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
    const audio = document.createElement('audio');
    audio.autoplay = true;
    $('local-audio').append(audio);
    const peer = {id,pc,audio,screen:null,signaling:Promise.resolve()};
    const screenTab = viewButtons.find(button => button.dataset.view === 'screen');
    pc.ontrack = ({track}) => {
        if (track.kind === 'audio') {
            audio.srcObject = new MediaStream([track]);
            const listen = () => audio.play().catch(() => { $('enable-audio').hidden = false; });
            track.onunmute = listen;
            void listen();
        } else if (id === hostId) {
            peer.screen = new MediaStream([track]);
            track.onunmute = () => {
                $('remote-screen').srcObject = peer.screen;
                screenTab.hidden = false;
            };
            track.onmute = () => {
                if ($('remote-screen').srcObject !== peer.screen) return;
                $('remote-screen').srcObject = null;
                if (screenTab.getAttribute('aria-pressed') === 'true') showView('board');
                screenTab.hidden = true;
            };
        }
    };
    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed') mediaStatus('A media connection failed. Chat and whiteboard are still connected.');
    };
    peers.set(id,peer);
    return peer;
}
async function connectTracks(pc) {
    const transceivers = pc.getTransceivers();
    await Promise.all(transceivers.map(transceiver => {
        transceiver.direction = 'sendrecv';
        return transceiver.sender.replaceTrack(transceiver.receiver.track.kind === 'audio' ? mic ?? null : presentation ?? null);
    }));
}
function updatePeers(people) {
    const ids = new Set(people.map(person => person.id));
    for (const id of peers.keys()) if (!ids.has(id)) closePeer(id);
    for (const id of ids) {
        if (id <= room.id || peers.has(id)) continue;
        const peer = peerFor(id);
        if (!peer) return;
        peer.pc.addTransceiver('audio',{direction:'sendrecv'});
        peer.pc.addTransceiver('video',{direction:'sendrecv'});
        peer.signaling = connectTracks(peer.pc).then(() => peer.pc.createOffer()).then(offer => signal(peer,offer))
            .catch(err => { if (room) mediaStatus(err.message); });
    }
}
function receiveSignal(event) {
    const peer = peerFor(event.author);
    if (!peer) return;
    peer.signaling = peer.signaling.then(async () => {
        if (peers.get(peer.id) !== peer) return;
        await peer.pc.setRemoteDescription(event.payload);
        if (event.payload.type === 'offer') {
            await connectTracks(peer.pc);
            await signal(peer,await peer.pc.createAnswer());
        }
    }).catch(err => { if (room) mediaStatus(err.message); });
}
async function updateTracks() {
    for (const {pc} of peers.values()) await connectTracks(pc);
}
$('enable-audio').onclick = async () => {
    try {
        await Promise.all([...peers.values()].filter(peer => peer.audio.srcObject).map(peer => peer.audio.play()));
        $('enable-audio').hidden = true;
    } catch { mediaStatus('Audio could not start. Check browser permissions.'); }
};
$('mic').onclick = async () => {
    const session = room;
    $('mic').disabled = true;
    try {
        if (mic) { mic.stop(); mic = null; }
        else {
            if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone access is unavailable in this browser.');
            const stream = await navigator.mediaDevices.getUserMedia({audio:true});
            const track = stream.getAudioTracks()[0];
            if (room !== session) { track.stop(); return; }
            mic = track;
            track.onended = () => {
                if (mic !== track) return;
                mic = null;
                $('mic').textContent = 'Turn mic on';
                void request('voice',{voice:false}).catch(() => {});
                void updateTracks().catch(() => {});
            };
        }
        $('mic').textContent = mic ? 'Mute mic' : 'Turn mic on';
        await updateTracks();
        await request('voice',{voice:Boolean(mic)},session);
        mediaStatus(mic ? 'Mic on' : 'Mic muted');
    } catch (err) {
        mediaStatus(err.name === 'NotAllowedError' ? 'Microphone access was declined.' : err.message);
    } finally { $('mic').disabled = false; }
};
async function stopPresentation() {
    presentation?.stop();
    presentation = null;
    $('share').textContent = 'Share screen';
    await updateTracks();
}
$('share').onclick = async () => {
    const session = room;
    try {
        if (presentation) { await stopPresentation(); return; }
        const stream = await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
        const track = stream.getVideoTracks()[0];
        if (room !== session) { track.stop(); return; }
        presentation = track;
        track.onended = () => { if (presentation === track) void stopPresentation().catch(err => mediaStatus(err.message)); };
        $('share').textContent = 'Stop sharing';
        await updateTracks();
    } catch (err) { mediaStatus(err.name === 'NotAllowedError' ? 'Screen sharing was canceled.' : err.message); }
};
window.addEventListener('pagehide', () => {
    mic?.stop();
    presentation?.stop();
});
