import os, secrets, hashlib, re, json
from flask import Flask, request, jsonify, send_from_directory, make_response
import psycopg
from psycopg.types.json import Jsonb
app=Flask(__name__,static_folder=None)
app.config['MAX_CONTENT_LENGTH']=262144
def db():
    c=psycopg.connect(os.environ['DATABASE_URL'],connect_timeout=5)
    c.execute("CREATE TABLE IF NOT EXISTS profiles (name text PRIMARY KEY, salt text NOT NULL, digest text NOT NULL, progress jsonb NOT NULL DEFAULT '{}'::jsonb, revision integer NOT NULL DEFAULT 0)")
    c.execute("CREATE TABLE IF NOT EXISTS sessions (token text PRIMARY KEY, name text REFERENCES profiles(name), expires timestamptz NOT NULL DEFAULT now()+interval '7 days')")
    return c
def digest(p,s): return hashlib.scrypt(p.encode(),salt=bytes.fromhex(s),n=16384,r=8,p=1).hex()
def tokenhash(t): return hashlib.sha256(t.encode()).hexdigest()
def identity(c):
    t=request.cookies.get('mv_session','')
    return c.execute("SELECT name FROM sessions WHERE token=%s AND expires>now()", (tokenhash(t),)).fetchone()
@app.after_request
def headers(r):
    r.headers['X-Content-Type-Options']='nosniff'
    r.headers['Referrer-Policy']='no-referrer'
    r.headers['X-Frame-Options']='DENY'
    if request.path.startswith('/api/'): r.headers['Cache-Control']='no-store'
    return r
@app.get('/')
def home(): return send_from_directory('.', 'index.html')
@app.get('/play')
def play(): return send_from_directory('.', 'play.html')
@app.post('/api/account')
def account():
    if not request.is_json: return jsonify(error='JSON required'),415
    d=request.get_json(); n=str(d.get('name','')).lower().strip(); p=str(d.get('password',''))
    if not re.fullmatch(r'[a-z0-9_]{3,32}',n) or not 12<=len(p)<=128: return jsonify(error='Use a 3–32 character username and a password of 12–128 characters.'),400
    with db() as c:
        if d.get('create'):
            s=secrets.token_hex(16)
            if not c.execute('INSERT INTO profiles(name,salt,digest) VALUES(%s,%s,%s) ON CONFLICT DO NOTHING RETURNING name',(n,s,digest(p,s))).fetchone(): return jsonify(error='Username unavailable'),409
        else:
            row=c.execute('SELECT salt,digest FROM profiles WHERE name=%s',(n,)).fetchone()
            if not row or not secrets.compare_digest(digest(p,row[0]),row[1]): return jsonify(error='Invalid login'),401
        t=secrets.token_urlsafe(32)
        c.execute('INSERT INTO sessions(token,name) VALUES(%s,%s)',(tokenhash(t),n))
    r=jsonify(name=n);r.set_cookie('mv_session',t,secure=True,httponly=True,samesite='Strict',max_age=604800);return r
@app.route('/api/progress',methods=['GET','PUT'])
def progress():
    with db() as c:
        who=identity(c)
        if not who:return jsonify(error='Sign in first'),401
        n=who[0]
        if request.method=='PUT':
            if not request.is_json:return jsonify(error='JSON required'),415
            d=request.get_json()
            if not isinstance(d.get('progress'),dict) or type(d.get('revision')) is not int:return jsonify(error='Invalid data'),400
            row=c.execute('UPDATE profiles SET progress=%s,revision=revision+1 WHERE name=%s AND revision=%s RETURNING revision',(Jsonb(d['progress']),n,d['revision'])).fetchone()
            if not row:return jsonify(error='Cloud changed on another device. Reload before saving.'),409
            return jsonify(revision=row[0])
        row=c.execute('SELECT progress,revision FROM profiles WHERE name=%s',(n,)).fetchone()
        return jsonify(name=n,progress=row[0],revision=row[1])
@app.post('/api/logout')
def logout():
    with db() as c:c.execute('DELETE FROM sessions WHERE token=%s',(tokenhash(request.cookies.get('mv_session','')),))
    r=jsonify(ok=True);r.delete_cookie('mv_session');return r
@app.errorhandler(psycopg.Error)
def unavailable(e):return jsonify(error='Cloud service temporarily unavailable'),503
