const $ = id => document.getElementById(id);
const invite = $('invite');
const urlCode = new URL(location.href).searchParams.get('code');
if (urlCode) invite.value = urlCode;
const allowedView = /^(?:board|learn(?:~\d+-\d+(?::\d{1,2}:\d{1,2})?)?|practice(?:~[a-z0-9:-]{1,48})?|worksheet|quiz|games|arcade|gamelab|platformer|triangle-lab|play-[0-7](?:~[0-5])?)$/;
const board = $('drawing');
const overlay = $('annotation');
const activityArea = $('activity-area');
const surface = $('activity-surface');
const originalActivityHeight = 510;
let activityHeight = originalActivityHeight;
new ResizeObserver(() => {
    if (activityArea.clientWidth && activityArea.clientHeight) {
        const scale = Math.min(activityArea.clientWidth / 390, 1.45);
        activityHeight = activityArea.clientHeight / scale;
        surface.style.setProperty('--activity-height', `${activityHeight}px`);
        const resolution = Math.round(activityHeight * 2);
        if (overlay.height !== resolution) overlay.height = resolution;
        scheduleDraw();
        surface.style.setProperty('--activity-scale',String(scale));
    }
}).observe(activityArea);
const peers = new Map();
const viewButtons = [...document.querySelectorAll('[data-view]')];
const micButton = $('mic');
const drawButton = $('annotate');
const pen = $('pen');
pen.onchange = () => pen.parentElement.style.setProperty('--pen-color',pen.value);
let room, timer, lastEvent, lastView, queuedView, pointer, activeStroke, mic;
let gameEvents = [];
let gameQueue = Promise.resolve();
let messages = [];
let strokes = [];
let frameReady = false;
let visibleView = 'board';
let activityView = 'learn';
let scrollOffset = 0;
let drawingQueue = Promise.resolve();
let previewUrl;

async function request(action, body = {}, session = room) {
    const endpoint = ['upload','download'].includes(action) ? '/api/room-file' : '/api/rooms';
    const response = await fetch(endpoint, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({...session, ...body, action}),
        signal: AbortSignal.timeout(endpoint === '/api/room-file' ? 30000 : 10000),
    });
    if (response.ok && action === 'download') return response.blob();
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error || 'Room unavailable.'), { status:response.status });
    return result;
}
const send = (kind, payload, target) => request('event', {kind,payload,target});
function sendDrawing(kind, payload) {
    const session = room;
    drawingQueue = drawingQueue.then(async () => {
        if (room === session) await request('event', {kind,payload}, session);
    }).catch(err => { if (room === session) status(err.message); });
}
function status(text) { $('room-status').textContent = text; }
function mediaStatus(text, quiet = false) {
    $('media-status').toggleAttribute('data-quiet',quiet);
    $('media-status').textContent = text;
}
const roomMenu = $('participants');
document.addEventListener('pointerdown', event => {
    if (roomMenu.open && !roomMenu.contains(event.target)) roomMenu.open = false;
});
roomMenu.addEventListener('keydown',event => {
    if (event.key === 'Escape' && roomMenu.open) {
        roomMenu.open = false;
        $('people-count').focus();
    }
});
function updateMicButton() {
    micButton.setAttribute('aria-pressed',String(Boolean(mic)));
    micButton.title = mic ? 'Mute mic' : 'Turn mic on';
}
function leave(message = '') {
    cancelAnimationFrame(paintFrame);
    clearTimeout(timer);
    room = null;
    drawingQueue = Promise.resolve();
    $('file-preview').close();
    setChatOpen(false);
    setChatUnread(false);
    setChatExpanded(false);
    setClearOptions(false);
    $('attachment-status').textContent = '';
    $('attach').disabled = false;
    activeStroke = null;
    pointer = null;
    for (const id of peers.keys()) closePeer(id);
    mic?.stop();
    mic = null;
    frameReady = false;
    $('activity').removeAttribute('src');
    $('room').hidden = true;
    roomMenu.open = false;
    roomMenu.hidden = true;
    $('entry-title').hidden = false;
    $('entry').hidden = false;
    $('entry-status').textContent = message;
    $('follow').checked = true;
    updateMicButton();
    $('enable-audio').hidden = true;
    mediaStatus('');
}
async function enter(action) {
    if (!$('nickname').reportValidity()) return;
    if ($('entry').contains(document.activeElement)) document.activeElement.blur();
    const controls = [$('create'), $('join-form').querySelector('[type=submit]')];
    controls.forEach(button => { button.disabled = true; });
    $('entry-status').textContent = 'Connecting…';
    try {
        room = await request(action, {
            name:$('nickname').value, code:invite.value.replace(/[\s-]/g,'').toUpperCase(),
        });
        previousBroadcast = undefined;
        gameEvents = [];
        gameQueue = Promise.resolve();
        lastEvent = 0;
        lastView = 'board';
        activityView = 'learn';
        queuedView = null;
        strokes = [];
        messages = [];
        $('messages').replaceChildren();
        draw();
        $('code').textContent = room.code;
        $('end').hidden = !room.host;
        $('clear').setAttribute('aria-label', room.host ? 'Drawing clear options' : 'Clear my drawing');
        $('clear').title = room.host ? 'Drawing clear options' : 'Clear my drawing';
        if (room.host) $('clear').setAttribute('aria-expanded','false');
        else $('clear').removeAttribute('aria-expanded');
        $('follow-option').hidden = room.host;
        roomMenu.open = false;
        roomMenu.hidden = false;
        $('entry-title').hidden = true;
        $('entry').hidden = true;
        $('room').hidden = false;
        board.removeAttribute('data-drawing');
        showView('board');
        document.querySelector('[data-view=board]').focus({preventScroll:true});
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
    catch { status('Share the code shown beside Copy invite.'); }
};
$('leave').onclick = () => { void request('leave').catch(() => {}); leave(); };
$('end').onclick = async () => {
    if (!confirm('End this group for everyone?')) return;
    try { await request('end'); leave('Group ended.'); }
    catch (err) { status(err.message); }
};
const chatPanel = $('chat');
const chatViewport = window.visualViewport;
const chatToggle = $('chat-toggle');
const chatExpand = $('chat-expand');
function setChatUnread(unread) {
    $('chat-unread').hidden = !unread;
    chatToggle.setAttribute('aria-label', unread ? 'Chat, unread messages' : 'Chat');
}
function setChatExpanded(expanded) {
    chatPanel.dataset.layout = expanded ? 'screen' : 'overlay';
    const label = expanded ? 'Collapse chat' : 'Expand chat';
    chatExpand.setAttribute('aria-label',label);
    chatExpand.title = label;
    chatExpand.setAttribute('aria-pressed',String(expanded));
    fitChatToViewport();
}
chatExpand.onclick = () => {
    setChatExpanded(chatPanel.dataset.layout !== 'screen');
    $('messages').scrollTop = $('messages').scrollHeight;
};
function fitChatToViewport() {
    if (chatPanel.hidden || !chatViewport) return;
    const panelTop = chatPanel.getBoundingClientRect().top;
    const height = Math.max(104, chatViewport.offsetTop + chatViewport.height - panelTop - 8);
    chatPanel.style.setProperty('--chat-visible-height', `${height}px`);
}
chatViewport?.addEventListener('resize', fitChatToViewport);
chatViewport?.addEventListener('scroll', fitChatToViewport);
window.addEventListener('resize', fitChatToViewport);
function setChatOpen(open, restoreFocus = false) {
    $('chat').hidden = !open;
    $('chat-toggle').setAttribute('aria-expanded',String(open));
    if (open) {
        setChatUnread(false);
        fitChatToViewport();
        $('messages').scrollTop = $('messages').scrollHeight;
    }
    else if (restoreFocus) $('chat-toggle').focus({preventScroll:true});
}
$('chat-toggle').onclick = () => setChatOpen($('chat').hidden);
$('chat-close').onclick = () => setChatOpen(false,true);
$('chat').addEventListener('keydown',event => {
    if (event.key === 'Escape') {
        event.preventDefault();
        setChatOpen(false,true);
    }
});
$('message-form').onsubmit = async event => {
    event.preventDefault();
    const input = $('message');
    const button = event.currentTarget.querySelector('button[type=submit]');
    const value = input.value.trim();
    if (!value || button.disabled) return;
    button.disabled = true;
    try { await send('chat',value); if (input.value.trim() === value) input.value = ''; }
    catch (err) { status(err.message); }
    finally { button.disabled = false; }
};
function setClearOptions(open) {
    $('clear-options').hidden = !open;
    if (room?.host) $('clear').setAttribute('aria-expanded',String(open));
}
$('clear').onclick = () => {
    if (room.host) setClearOptions($('clear-options').hidden);
    else sendDrawing('clear-own',visibleView);
};
$('clear-mine').onclick = () => {
    sendDrawing('clear-own',visibleView);
    setClearOptions(false);
    $('clear').focus();
};
$('clear-everyone').onclick = () => {
    if (confirm('Clear everyone’s drawing on this screen?')) sendDrawing('clear',visibleView);
    setClearOptions(false);
    $('clear').focus();
};
document.addEventListener('click',event => {
    if (!$('eraser').contains(event.target)) setClearOptions(false);
});
$('eraser').onkeydown = event => {
    if (event.key === 'Escape') {
        setClearOptions(false);
        $('clear').focus();
    }
};

const attachmentInput = $('attachment');
function attachmentStatus(message) { $('attachment-status').textContent = message; }
$('attach').onclick = () => attachmentInput.click();
attachmentInput.onchange = async () => {
    const [file] = attachmentInput.files;
    attachmentInput.value = '';
    if (!room || !file) return;
    if (!file.size || file.size > 1400000) {
        attachmentStatus('Choose a nonempty file up to 1.4 MB.');
        return;
    }
    const session = room;
    $('attach').disabled = true;
    attachmentStatus('Sharing file…');
    try {
        const bytes = await new Promise((resolve,reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = () => reject(new Error('Could not read the file.'));
            reader.readAsDataURL(file);
        });
        if (room !== session) return;
        await request('upload',{file:{name:file.name,bytes}},session);
        if (room === session) attachmentStatus('File shared.');
    } catch (err) {
        if (room === session) attachmentStatus(err.message);
    } finally {
        if (room === session) $('attach').disabled = false;
    }
};

const filePreview = $('file-preview');
filePreview.addEventListener('close', () => {
    if (!filePreview.open && previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = undefined;
        $('file-image').removeAttribute('src');
        $('save-image').removeAttribute('href');
    }
});
async function openAttachment(event, button) {
    const session = room;
    const {name, type} = event.payload;
    button.disabled = true;
    attachmentStatus('Loading file…');
    try {
        const blob = await request('download',{fileId:event.id},session);
        if (room !== session) return;
        const url = URL.createObjectURL(blob);
        if (type.startsWith('image/')) {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            previewUrl = url;
            $('file-title').textContent = name;
            $('file-image').alt = name;
            $('file-image').src = url;
            $('save-image').href = url;
            $('save-image').download = name;
            if (!filePreview.open) filePreview.showModal();
        } else {
            const link = document.createElement('a');
            link.href = url;
            link.download = name;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url),30000);
        }
        attachmentStatus('');
    } catch (err) {
        if (room === session) attachmentStatus(err.message);
    } finally {
        button.disabled = false;
    }
}

function renderPeople(list, host) {
    $('people-count').textContent = 'Room · ' + list.length;
    $('people-count').setAttribute('aria-label','Room menu, ' + list.length + (list.length === 1 ? ' person' : ' people'));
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
    line.append(author);
    if (event.kind === 'attachment') {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'attachment-link';
        button.textContent = event.payload.name;
        button.setAttribute('aria-label',
            (event.payload.type.startsWith('image/') ? 'View ' : 'Download ') + event.payload.name);
        button.onclick = () => openAttachment(event,button);
        line.append(button);
    } else line.append(event.payload);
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
        renderPeople(data.people,data.host);
        updatePeers(data.people);
        for (const event of data.events) {
            lastEvent = event.id;
            if (event.kind === 'signal') receiveSignal(event);
            else if (event.kind === 'game') {
                const item = {id:event.id, own:event.author === session.id, ...event.payload};
                gameEvents.push(item);
                if (frameReady) $('activity').contentWindow.postMessage({type:'mv-room-game-events',items:[item]},location.origin);
            }
            else if (event.kind === 'stroke') strokes.push({...event.payload,author:event.author});
            else if (event.kind === 'clear' || event.kind === 'clear-own') {
                strokes = strokes.filter(stroke => (stroke.surface || 'board') !== (event.payload || 'board')
                    || (event.kind === 'clear-own' && stroke.author !== event.author));
            }
            else if (event.kind === 'chat' || event.kind === 'attachment') {
                renderMessage(event);
                if (event.author !== session.id && chatPanel.hidden) setChatUnread(true);
            }
            else if (event.kind === 'scroll' && !room.host && $('follow').checked && event.payload.view === visibleView) {
                $('activity').contentWindow.postMessage({type:'mv-room-scroll',offset:event.payload.offset},location.origin);
            }
            else if (event.kind === 'view') {
                lastView = event.payload;
                if (!room.host && $('follow').checked) showView(lastView);
            }
        }
        if (data.events.some(event => ['stroke','clear','clear-own'].includes(event.kind))) scheduleDraw();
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
function renderStroke(paint, canvas, stroke, offset) {
    const points = stroke.points;
    // Activity marks use lesson-space coordinates so a taller viewport does not stretch ink.
    const yOnCanvas = canvas === board ? y => y * canvas.height : y =>
        (y * (stroke.height ?? originalActivityHeight) + (stroke.offset || 0) - offset)
        * canvas.height / activityHeight;
    paint.strokeStyle = paint.fillStyle = stroke.color;
    paint.lineWidth = 4;
    paint.lineJoin = paint.lineCap = 'round';
    paint.beginPath();
    points.forEach(([x,y],i) => i ? paint.lineTo(x*canvas.width,yOnCanvas(y)) : paint.moveTo(x*canvas.width,yOnCanvas(y)));
    if (points.length === 1) {
        const [x,y] = points[0];
        paint.arc(x*canvas.width,yOnCanvas(y),2,0,Math.PI*2);
        paint.fill();
    } else paint.stroke();
}
const drawingContexts = new Map([board,overlay].map(canvas => [canvas,canvas.getContext('2d')]));
function draw() {
    const canvas = visibleView === 'board' ? board : overlay;
    const paint = drawingContexts.get(canvas);
    const offset = canvas === board ? 0 : scrollOffset;
    paint.clearRect(0,0,canvas.width,canvas.height);
    for (const stroke of strokes) {
        if ((stroke.surface || 'board') === visibleView) renderStroke(paint,canvas,stroke,offset);
    }
    if (activeStroke?.surface === visibleView) renderStroke(paint,canvas,activeStroke,offset);
}
function scheduleDraw() {
    cancelAnimationFrame(paintFrame);
    paintFrame = requestAnimationFrame(draw);
}
function point(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    const clamp = number => Math.max(0,Math.min(1,number));
    return [clamp((event.clientX-rect.left)/rect.width),clamp((event.clientY-rect.top)/rect.height)];
}
for (const canvas of [board,overlay]) {
    canvas.oncontextmenu = event => event.preventDefault();
    canvas.onselectstart = event => event.preventDefault();
    canvas.onpointerdown = event => {
        if (!room || !canvas.hasAttribute('data-drawing') || pointer != null || event.button !== 0) return;
        event.preventDefault();
        window.getSelection()?.removeAllRanges();
        pointer = event.pointerId;
        canvas.setPointerCapture(pointer);
        activeStroke = {surface:visibleView, offset:canvas === board ? 0 : scrollOffset, color:pen.value, points:[point(event,canvas)]};
        if (canvas === overlay) activeStroke.height = activityHeight;
        scheduleDraw();
    };
    canvas.onpointermove = event => {
        if (event.pointerId !== pointer || !activeStroke) return;
        const points = activeStroke.points;
        if (points.length < 400) points.push(point(event,canvas));
        else points[points.length-1] = point(event,canvas);
        scheduleDraw();
    };
    canvas.onlostpointercapture = event => {
        if (event.pointerId !== pointer) return;
        const stroke = activeStroke;
        activeStroke = null;
        pointer = null;
        scheduleDraw();
        if (stroke && room) sendDrawing('stroke',stroke);
    };
}
function drawingCanvas() {
    return visibleView === 'board' ? board : overlay;
}
function updateDrawButton() {
    const enabled = drawingCanvas().hasAttribute('data-drawing');
    const label = visibleView === 'board' ? 'Draw on whiteboard' : 'Draw on activity';
    drawButton.setAttribute('aria-label',label);
    drawButton.setAttribute('aria-pressed',String(enabled));
    drawButton.title = enabled ? 'Stop drawing' : label;
}
drawButton.onclick = () => {
    const canvas = drawingCanvas();
    canvas.toggleAttribute('data-drawing');
    updateDrawButton();
};
function setSurface(view) {
    activityArea.toggleAttribute('data-campaign', /^play-[0-7](?:~|$)/.test(view));
    if (view !== 'board') activityView = view;
    if (view !== visibleView) {
        visibleView = view;
        scrollOffset = 0;
        overlay.removeAttribute('data-drawing');
        scheduleDraw();
    }
}
function showView(view) {
    if (!allowedView.test(view)) return;
    const frame = $('activity');
    setSurface(view);
    const boardVisible = view === 'board';
    $('board').hidden = !boardVisible;
    activityArea.hidden = boardVisible;
    updateDrawButton();
    const route = view.split('~')[0];
    viewButtons.forEach(button => {
        const active = (button.dataset.view === 'board') === boardVisible;
        button.setAttribute('aria-pressed',String(active));
    });
    if (boardVisible) return;
    if (!frameReady) {
        queuedView = view;
        if (!frame.getAttribute('src')) frame.src = '/?group=1#' + route;
    } else frame.contentWindow.postMessage({type:'mv-room-view',view,follow:!room.host && $('follow').checked},location.origin);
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
        if (button.getAttribute('aria-pressed') === 'true') return;
        const view = button.dataset.view === 'board' ? 'board' : activityView;
        if (!room.host) $('follow').checked = false;
        showView(view);
        if (room.host) navigate(view);
    };
});
$('follow').onchange = () => { if ($('follow').checked) showView(lastView); };
window.addEventListener('message',event => {
    const frame = $('activity');
    if (!room || event.origin !== location.origin || event.source !== frame.contentWindow) return;
    if (event.data?.type === 'mv-room-ready') {
        frameReady = true;
        if (queuedView) frame.contentWindow.postMessage({type:'mv-room-view',view:queuedView,follow:!room.host && $('follow').checked},location.origin);
        queuedView = null;
        if (gameEvents.length) frame.contentWindow.postMessage({type:'mv-room-game-events',items:gameEvents},location.origin);
    }
    if (activityArea.hidden) return;
    if (event.data?.type === 'mv-room-game-position' &&
        /^play-[0-7]~[0-5]$/.test(event.data.view) &&
        event.data.view.split('~')[0] === visibleView.split('~')[0]) {
        setSurface(event.data.view);
    }
    if (event.data?.type === 'mv-room-game-action' && /^play-[0-7]/.test(visibleView) &&
        visibleView.split('~')[0] === 'play-' + event.data.payload?.mission) {
        const session = room;
        gameQueue = gameQueue.then(() => room === session && send('game',event.data.payload)).catch(err => {
            if (room !== session) return;
            status(err.message);
            frame.contentWindow.postMessage({type:'mv-room-game-error'},location.origin);
        });
    }
    if (event.data?.type === 'mv-room-view' && allowedView.test(event.data.view)) {
        if (room.host) { setSurface(event.data.view); navigate(event.data.view); }
        else if (!$('follow').checked) setSurface(event.data.view);
    }
    if (event.data?.type === 'mv-room-scroll' && Number.isSafeInteger(event.data.offset) && event.data.offset >= 0) {
        scrollOffset = event.data.offset;
        scheduleDraw();
        if (room.host && visibleView !== 'board') {
            void send('scroll',{view:visibleView,offset:scrollOffset}).catch(err => status(err.message));
        }
    }
});

function closePeer(id) {
    const peer = peers.get(id);
    if (!peer) return;
    peers.delete(id);
    peer.pc.close();
    peer.audio.remove();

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
    const peer = {id,pc,audio,signaling:Promise.resolve()};
    pc.ontrack = ({track}) => {
        if (track.kind !== 'audio') return;
        audio.srcObject = new MediaStream([track]);
        const listen = () => audio.play().catch(() => { $('enable-audio').hidden = false; });
        track.onunmute = listen;
        void listen();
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
        return transceiver.sender.replaceTrack(transceiver.receiver.track.kind === 'audio' ? mic ?? null : null);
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
micButton.onclick = async () => {
    const session = room;
    micButton.disabled = true;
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
                updateMicButton();
                mediaStatus('Mic muted',true);
                void request('voice',{voice:false}).catch(() => {});
                void updateTracks().catch(() => {});
            };
        }
        updateMicButton();
        await updateTracks();
        await request('voice',{voice:Boolean(mic)},session);
        mediaStatus(mic ? 'Mic on' : 'Mic muted',true);
    } catch (err) {
        mediaStatus(err.name === 'NotAllowedError' ? 'Microphone access was declined.' : err.message);
    } finally { micButton.disabled = false; }
};
window.addEventListener('pagehide', () => {
    mic?.stop();
});
