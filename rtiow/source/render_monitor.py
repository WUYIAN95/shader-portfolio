# -*- coding: utf-8 -*-
"""
光线追踪渲染进度监视器（带实时画面）
用法: python render_monitor.py [可执行文件名]   默认 PPM.exe
浏览器打开 http://localhost:8765 看实时进度 + 画面逐渐成形
"""
import subprocess, re, time, json, threading, os, io, sys
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
try:
    from PIL import Image
except Exception:
    Image = None

WORKDIR = r"C:\Users\Lenovo\CLionProjects\RTIOW"
EXE_NAME = sys.argv[1] if len(sys.argv) > 1 else "PPM.exe"
EXE = os.path.join(WORKDIR, EXE_NAME)
PPM = os.path.join(WORKDIR, "image.ppm")
PREVIEW = os.path.join(WORKDIR, "image_preview.png")
MINGW = r"C:\Program Files\JetBrains\CLion 2026.1.2\bin\mingw\bin"
PORT = 8765

state = {
    "running": True, "total": 0, "current": 0,
    "start": time.time(), "speed": None, "eta": None, "done": False,
    "exe": EXE_NAME,
}
# 已解析的像素 (r,g,b)，主线程写、frame 线程读，用锁保护
lock = threading.Lock()
pixels = []
dims = {"w": 0, "h": 0}


def parse_header(line):
    m = re.match(r"P3\s+(\d+)\s+(\d+)", line)
    if m:
        dims["w"] = int(m.group(1))
        dims["h"] = int(m.group(2))
        state["total"] = dims["h"]
        return True
    return False


def stdout_worker(proc):
    """逐行读 stdout：头 3 行 + 每像素一行，实时累积像素"""
    header_count = 0
    for line in proc.stdout:
        s = line.strip()
        if header_count < 3:
            if s.startswith("P3"):
                parse_header(s)
                header_count = 1
            elif re.match(r"^\d+\s+\d+$", s) and header_count == 1:
                parts = s.split(); dims["w"] = int(parts[0]); dims["h"] = int(parts[1])
                state["total"] = dims["h"]
                header_count = 2
            elif header_count == 2:
                header_count = 3
            continue
        nums = s.split()
        if len(nums) >= 3:
            try:
                with lock:
                    pixels.append((int(nums[0]), int(nums[1]), int(nums[2])))
            except ValueError:
                pass
    proc.wait()


def stderr_worker(proc):
    pat = re.compile(r"Scanlines remaining:\s*(\d+)")
    for line in proc.stderr:
        m = pat.search(line)
        if not m:
            continue
        rem = int(m.group(1))
        if state["total"] == 0:
            state["total"] = rem
        done_rows = state["total"] - rem
        state["current"] = done_rows
        elapsed = time.time() - state["start"]
        if done_rows > 0 and elapsed > 0:
            state["speed"] = done_rows / elapsed
            left = state["total"] - done_rows
            state["eta"] = left / state["speed"] if state["speed"] > 0 else None


def render_worker():
    env = os.environ.copy()
    env["PATH"] = MINGW + ";" + env.get("PATH", "")
    try:
        proc = subprocess.Popen(
            [EXE], cwd=WORKDIR, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            text=True, env=env, bufsize=1)
        t1 = threading.Thread(target=stdout_worker, args=(proc,), daemon=True)
        t2 = threading.Thread(target=stderr_worker, args=(proc,), daemon=True)
        t1.start(); t2.start()
        t1.join()
        proc.wait()
        state["running"] = False
        state["done"] = True
        state["current"] = state["total"]
        state["eta"] = 0
        # 写最终完整 PPM + 预览 PNG
        with lock:
            w, h = dims["w"], dims["h"]
            snap = list(pixels)
        with open(PPM, "w") as f:
            f.write("P3\n%d %d\n255\n" % (w, h))
            f.write("\n".join("%d %d %d" % p for p in snap))
            f.write("\n")
        if Image is not None:
            try:
                with Image.open(PPM) as im:
                    im.save(PREVIEW)
            except Exception:
                pass
    except Exception as e:
        state["running"] = False
        state["error"] = str(e)


def build_frame():
    """生成当前画面：已渲染的行填真实颜色，未渲染行留深灰底"""
    if Image is None:
        return None
    with lock:
        w, h = dims["w"], dims["h"]
        snap = list(pixels)
    if w <= 0 or h <= 0:
        return None
    done = min(h, len(snap) // w)
    img = Image.new("RGB", (w, h), (30, 41, 59))  # 未渲染区深灰蓝
    if done > 0:
        row_bytes = bytearray()
        for r, g, b in snap[:done * w]:
            row_bytes += bytes((max(0, min(255, r)), max(0, min(255, g)), max(0, min(255, b))))
        partial = Image.frombytes("RGB", (w, done), bytes(row_bytes))
        img.paste(partial, (0, 0))
    buf = io.BytesIO()
    img.save(buf, "PNG")
    return buf.getvalue()


HTML = r"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>光线追踪 · 实时渲染</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif;
    background: linear-gradient(135deg, #eef2ff 0%, #f8fafc 55%, #f0fdfa 100%);
    min-height: 100vh; color: #1e293b; padding: 22px;
    display: flex; align-items: flex-start; justify-content: center;
  }
  .card {
    width: 100%; max-width: 940px; background: #ffffff;
    border: 1px solid #e2e8f0; border-radius: 20px;
    box-shadow: 0 20px 60px rgba(79,70,229,.12), 0 2px 8px rgba(0,0,0,.04);
    padding: 28px 32px 30px;
  }
  .head { display: flex; align-items: center; gap: 12px; }
  .dot { width: 11px; height: 11px; border-radius: 50%; background: #6366f1;
         box-shadow: 0 0 0 6px rgba(99,102,241,.14); animation: pulse 1.6s infinite; }
  .done .dot { background: #10b981; box-shadow: 0 0 0 6px rgba(16,185,129,.16); animation: none; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.35} }
  h1 { font-size: 19px; font-weight: 700; }
  .sub { color: #64748b; font-size: 12px; margin: 4px 0 0 23px; }
  .stage { margin-top: 18px; position: relative; border-radius: 14px; overflow: hidden;
           background: #1e293b; border: 1px solid #334155; line-height: 0; }
  .stage img { width: 100%; height: auto; display: block; }
  .badge { position: absolute; top: 12px; left: 12px; background: rgba(15,23,42,.78);
           color: #e2e8f0; font-size: 12px; padding: 6px 11px; border-radius: 8px;
           line-height: 1.4; backdrop-filter: blur(4px); }
  .meta { display: flex; align-items: baseline; gap: 16px; margin: 18px 0 6px; }
  .pct { font-size: 40px; font-weight: 800; letter-spacing: -1.5px;
         background: linear-gradient(90deg,#4f46e5,#7c3aed,#0ea5e9);
         -webkit-background-clip: text; background-clip: text; color: transparent; }
  .pct small { font-size: 18px; }
  .stat { color: #64748b; font-size: 13px; }
  .stat b { color: #334155; font-variant-numeric: tabular-nums; }
  .bar { height: 14px; background: #eef2f7; border-radius: 8px; overflow: hidden;
         box-shadow: inset 0 1px 3px rgba(0,0,0,.06); }
  .fill { height: 100%; width: 0%; border-radius: 8px;
          background: linear-gradient(90deg,#4f46e5,#7c3aed,#0ea5e9);
          background-size: 200% 100%; transition: width .4s ease;
          animation: shine 2.5s linear infinite; }
  .done .fill { background: linear-gradient(90deg,#059669,#10b981,#34d399); animation: none; }
  @keyframes shine { to { background-position: -200% 0; } }
  .foot { display: grid; grid-template-columns: repeat(3,1fr); gap: 12px; margin-top: 18px; }
  .cell { background: #f8fafc; border: 1px solid #eef2f7; border-radius: 11px;
          padding: 12px; text-align: center; }
  .cell .k { font-size: 11px; color: #94a3b8; margin-bottom: 4px; }
  .cell .v { font-size: 17px; font-weight: 700; color: #334155; font-variant-numeric: tabular-nums; }
  .err { color: #dc2626; font-size: 13px; margin-top: 10px; }
</style>
</head>
<body>
<div class="card" id="card">
  <div class="head"><span class="dot"></span><h1>光线追踪 · 实时渲染</h1></div>
  <div class="sub" id="sub">画面正从上往下逐渐成形 …</div>
  <div class="stage">
    <img id="frame" src="/frame.png" alt="渲染画面">
    <div class="badge" id="badge">正在渲染</div>
  </div>
  <div class="meta">
    <div class="pct"><span id="pctNum">0</span><small>%</small></div>
    <div class="stat">扫描行 <b id="rows">0 / 0</b></div>
  </div>
  <div class="bar"><div class="fill" id="fill"></div></div>
  <div class="foot">
    <div class="cell"><div class="k">速度</div><div class="v" id="speed">—</div></div>
    <div class="cell"><div class="k">预计剩余</div><div class="v" id="eta">—</div></div>
    <div class="cell"><div class="k">程序</div><div class="v" id="exe" style="font-size:14px">—</div></div>
  </div>
  <div class="err" id="err"></div>
</div>
<script>
function fmtTime(sec){
  if(sec==null || !isFinite(sec)) return '—';
  sec=Math.max(0,Math.round(sec));
  const m=Math.floor(sec/60), s=sec%60;
  return m>0 ? (m+' 分 '+s+' 秒') : (s+' 秒');
}
async function tick(){
  try{
    const r = await fetch('/api', {cache:'no-store'});
    const d = await r.json();
    const pct = d.total ? Math.min(100, d.current/d.total*100) : 0;
    document.getElementById('pctNum').textContent = pct.toFixed(1);
    document.getElementById('fill').style.width = pct+'%';
    document.getElementById('rows').textContent = d.current+' / '+d.total;
    document.getElementById('speed').textContent = d.speed ? d.speed.toFixed(1)+' 行/秒' : '—';
    document.getElementById('eta').textContent = d.done ? '完成' : fmtTime(d.eta);
    document.getElementById('exe').textContent = d.exe;
    document.getElementById('frame').src = '/frame.png?t='+Date.now();
    if(d.error){ document.getElementById('err').textContent = '错误: '+d.error; }
    if(d.done){
      document.getElementById('card').classList.add('done');
      document.getElementById('sub').textContent = '渲染完成 ✓  图片已保存为 image.ppm / image_preview.png';
      document.getElementById('badge').textContent = '完成';
      return;
    }
  }catch(e){}
  setTimeout(tick, 600);
}
tick();
</script>
</body>
</html>"""


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith("/api"):
            body = json.dumps(state).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
        elif self.path.startswith("/frame.png"):
            data = build_frame()
            if data is None:
                self.send_error(503)
                return
            self.send_response(200)
            self.send_header("Content-Type", "image/png")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
        else:
            body = HTML.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(body)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    threading.Thread(target=render_worker, daemon=True).start()
    print("渲染已启动 (%s)，浏览器打开 http://localhost:%d 看实时画面" % (EXE_NAME, PORT))
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
