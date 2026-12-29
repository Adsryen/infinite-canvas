# -*- coding: utf-8 -*-
"""Convert infinite-canvas pure-web IndexedDB backup (our ic-migrate format) to CLI FsStorage workspace."""
import json, base64, hashlib, os, sys, re, shutil

SRC, OUT = sys.argv[1], sys.argv[2]
EXT = {"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/gif":"gif","image/avif":"avif","image/svg+xml":"svg",
       "video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov","audio/mpeg":"mp3","audio/wav":"wav","audio/ogg":"ogg","audio/mp4":"m4a","audio/webm":"weba"}
def safe(key):
    return key if re.fullmatch(r"[a-z0-9_-]{1,100}", key) else hashlib.sha256(key.encode("utf-8")).hexdigest()
def blob(e):
    return (e.get("type") or "", base64.b64decode(e["b"]))
def dec(e):
    if not isinstance(e, dict): return e
    t = e.get("t")
    if t in ("null","u"): return None
    if t == "p": return e["v"]
    if t == "n": return e["v"]
    if t == "bi": return int(e["v"])
    if t == "blob": return blob(e)
    if t == "file": return blob(e)
    if t in ("ab","ta"): return base64.b64decode(e["b"])
    if t == "date": return e["v"]
    if t == "arr": return [dec(x) for x in e["v"]]
    if t == "map": return {str(dec(k)): dec(v) for k, v in e["v"]}
    if t == "set": return [dec(x) for x in e["v"]]
    if t == "re": return e.get("src")
    if t == "obj": return {k: dec(v) for k, v in e["v"].items()}
    return e
def write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f: json.dump(obj, f, ensure_ascii=False, indent=1)

backup = json.load(open(SRC, encoding="utf-8"))
dbs = backup.get("databases", {})
db = dbs.get("infinite-canvas-v1", {}).get("stores", {})
os.makedirs(OUT, exist_ok=True)
stats = {}
def recs(name):
    st = db.get(name) or {}
    return st.get("records") or []

def put_records(name, outdir, strip_work=False):
    n = 0
    for key, enc in recs(name):
        val = dec(enc)
        if key is None: continue
        key = str(key)
        if strip_work and isinstance(val, dict) and "updatedAt" in val:
            rec = {"key": key, "value": {k: v for k, v in val.items() if k != "updatedAt"}}
            if val.get("updatedAt"): rec["updatedAt"] = val["updatedAt"]
        else:
            rec = {"key": key, "value": val}
        write_json(os.path.join(OUT, outdir, safe(key) + ".json"), rec)
        n += 1
    stats[name] = n

# binary collections
def put_binary(name, outdir):
    n = 0; total = 0
    for key, enc in recs(name):
        val = dec(enc)
        if not (isinstance(val, tuple) and len(val) == 2): continue
        mime, data = val
        mime = (mime or "").lower()
        if not mime:
            if data[:8] == b"\x89PNG\r\n\x1a\n": mime = "image/png"
            elif data[:3] == b"\xff\xd8\xff": mime = "image/jpeg"
            elif data[:4] == b"RIFF": mime = "image/webp"
            elif data[:6] in (b"GIF87a", b"GIF89a"): mime = "image/gif"
            else: mime = "application/octet-stream"
        key = str(key); base = os.path.join(OUT, outdir, safe(key))
        os.makedirs(os.path.dirname(base), exist_ok=True)
        ext = EXT.get(mime, "bin")
        with open(base + "." + ext, "wb") as f: f.write(data)
        write_json(base + ".json", {"key": key, "value": {"mime": mime}})
        n += 1; total += len(data)
    stats[name] = {"records": n, "bytes": total}

put_binary("image_files", "assets/images")
put_binary("image_previews", "assets/previews")
put_binary("media_files", "assets/media")
def put_app_state():
    n_state = 0
    for key, enc in recs("app_state"):
        key = str(key); val = dec(enc)
        if key == "infinite-canvas:asset_store":
            parsed = json.loads(val) if isinstance(val, str) else val
            write_json(os.path.join(OUT, "library/state.json"), {"key": "state", "value": parsed}); n_state += 1
        elif key == "infinite-canvas:call_scripts":
            parsed = json.loads(val) if isinstance(val, str) else val
            write_json(os.path.join(OUT, "scripts/state.json"), {"key": "state", "value": parsed}); n_state += 1
        else:
            write_json(os.path.join(OUT, "state", safe(key) + ".json"), {"key": key, "value": val}); n_state += 1
    stats["app_state"] = n_state
put_app_state()
put_records("projects_v1", "projects")
put_records("works", "works", strip_work=True)
put_records("device_preferences", "preferences")
put_records("image_generation_logs", "records/image")
put_records("video_generation_logs", "records/video")
put_records("audio_generation_logs", "records/audio")
put_records("create_agent_records", "records/agent")
put_records("agent_chat", "chats")

# channels -> private/channels/channels.json (key "channels")
ch = recs("channels")
if ch:
    val = dec(ch[0][1])
    write_json(os.path.join(OUT, "private/channels/channels.json"), {"key": "channels", "value": val})
    stats["channels"] = len(val) if isinstance(val, list) else 1
else:
    stats["channels"] = 0
# workspace_config -> private/config/workspace.json (key "workspace")
wc = recs("workspace_config")
if wc:
    val = dec(wc[0][1])
    write_json(os.path.join(OUT, "private/config/workspace.json"), {"key": "workspace", "value": val})
    stats["workspace_config"] = 1
else:
    stats["workspace_config"] = 0

known = {"image_files","image_previews","media_files","app_state","projects_v1","works","device_preferences","image_generation_logs","video_generation_logs","audio_generation_logs","create_agent_records","agent_chat","channels","workspace_config","prompt_cache","plugin_video_tasks","local-forage-detect-blob-support"}
stats["skipped_stores"] = [k for k in db.keys() if k not in known]
stats["other_dbs"] = [k for k in dbs.keys() if k != "infinite-canvas-v1"]
stats["localStorage_keys"] = list((backup.get("localStorage") or {}).keys())
print(json.dumps(stats, ensure_ascii=False, indent=1))