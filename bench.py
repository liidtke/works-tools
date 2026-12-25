#!/usr/bin/env python3
import http.client
import json
import os
import re
import signal
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent / "works"
BLOOD_DIR = ROOT / "blood" / "apps" / "gateway"
DOTNET_DIR = ROOT / "Works.App.Gateway"
DOTNET_DLL = DOTNET_DIR / "bin" / "Release" / "net10.0" / "Works.App.Gateway.dll"
BLOOD_BIN = TOOLS / "works-gateway-release"
MOCK_BIN = TOOLS / "mock_upstream"
LOADGEN = TOOLS / "loadgen"

WORK_SPORT = 16293
ACCT_PORT = 16159
DOTNET_PORT = 16172
BLOOD_PORT = 16173

CLK_TCK = os.sysconf("SC_CLK_TCK")
PAGE_SIZE = os.sysconf("SC_PAGE_SIZE")

procs = []


def cleanup():
    for p in reversed(procs):
        if p.poll() is None:
            p.terminate()
            try:
                p.wait(timeout=3)
            except Exception:
                p.kill()
                p.wait()
    procs.clear()


def wait_port(port, timeout=15.0):
    deadline = time.time() + timeout
    while time.time() < deadline:
        s = socket.socket()
        s.settimeout(0.2)
        try:
            s.connect(("127.0.0.1", port))
            s.close()
            return
        except OSError:
            s.close()
            time.sleep(0.05)
    raise RuntimeError(f"port {port} did not open")


def wait_http(port, path="/static/error.css", timeout=20.0):
    deadline = time.time() + timeout
    last = None
    while time.time() < deadline:
        try:
            c = http.client.HTTPConnection("127.0.0.1", port, timeout=1)
            c.request("GET", path)
            r = c.getresponse()
            r.read()
            c.close()
            if r.status == 200:
                return
            last = r.status
        except Exception as e:
            last = e
        time.sleep(0.1)
    raise RuntimeError(f"gateway on {port} not ready: {last}")


def login_cookie(port):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    c.request("GET", "/login")
    r = c.getresponse()
    r.read()
    cookies = r.headers.get_all("Set-Cookie") or []
    c.close()
    for ck in cookies:
        m = re.match(r"\s*Works\.Auth=([^;]+)", ck)
        if m:
            cookie = "Works.Auth=" + m.group(1)
            c = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
            c.request("GET", "/hello", headers={"Cookie": cookie})
            r = c.getresponse()
            r.read()
            c.close()
            if r.status == 200:
                return cookie
            raise RuntimeError(f"cookie rejected on port {port}: {r.status}")
    raise RuntimeError(f"no Works.Auth cookie on port {port}: {cookies}")


def proc_cpu_seconds(pid):
    try:
        data = Path(f"/proc/{pid}/stat").read_text()
        tail = data[data.rfind(")") + 2:].split()
        utime = int(tail[11])
        stime = int(tail[12])
        return (utime + stime) / CLK_TCK
    except Exception:
        return 0.0


def proc_rss_kb(pid):
    try:
        for line in Path(f"/proc/{pid}/status").read_text().splitlines():
            if line.startswith("VmRSS:"):
                return int(line.split()[1])
    except Exception:
        pass
    return 0


def run_loadgen(port, threads, duration, warmup, path, cookie, gw_pid):
    args = [str(LOADGEN), "127.0.0.1", str(port), str(threads), str(duration), str(warmup), path]
    if cookie:
        args.append(cookie)
    p = subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    rss_peak = 0
    cpu_start = proc_cpu_seconds(gw_pid)
    t_start = time.monotonic()
    while p.poll() is None:
        rss = proc_rss_kb(gw_pid)
        if rss > rss_peak:
            rss_peak = rss
        time.sleep(0.1)
    elapsed = time.monotonic() - t_start
    out, err = p.communicate()
    cpu = max(0.0, proc_cpu_seconds(gw_pid) - cpu_start)
    if not out.strip():
        raise RuntimeError(f"loadgen failed: rc={p.returncode} err={err}")
    result = json.loads(out.strip().splitlines()[-1])
    result["cpu_cores"] = round(cpu / elapsed, 2) if elapsed > 0 else 0.0
    result["rss_peak_kb"] = rss_peak
    if result["errors"]:
        raise RuntimeError(f"loadgen errors: {result}")
    return result


def main():
    os.makedirs(TOOLS, exist_ok=True)
    signal.signal(signal.SIGINT, lambda *_: (cleanup(), sys.exit(130)))
    signal.signal(signal.SIGTERM, lambda *_: (cleanup(), sys.exit(143)))

    print("starting mock upstreams", flush=True)
    for port in (WORK_SPORT, ACCT_PORT):
        log = open(f"{TOOLS}/mock-{port}.log", "w")
        p = subprocess.Popen([str(MOCK_BIN), str(port)], stdout=log, stderr=log)
        procs.append(p)
        wait_port(port)

    common_env = os.environ.copy()
    common_env.update({
        "ASPNETCORE_ENVIRONMENT": "Development",
        "Gateway__InternalApiKey": "works-gateway-dev-key",
        "Gateway__RevalidateMinutes": "60",
        "ReverseProxy__Clusters__works__Destinations__works__Address": f"http://127.0.0.1:{WORK_SPORT}/",
        "ReverseProxy__Clusters__accounting__Destinations__accounting__Address": f"http://127.0.0.1:{ACCT_PORT}/",
    })

    print("starting .NET gateway", flush=True)
    dotnet_env = common_env.copy()
    dotnet_env["ASPNETCORE_URLS"] = f"http://127.0.0.1:{DOTNET_PORT}"
    log = open(f"{TOOLS}/gateway-dotnet.log", "w")
    dotnet_p = subprocess.Popen(
        ["dotnet", str(DOTNET_DLL)],
        cwd=str(DOTNET_DIR), env=dotnet_env, stdout=log, stderr=log,
    )
    procs.append(dotnet_p)
    wait_http(DOTNET_PORT)

    print("starting Blood gateway", flush=True)
    blood_env = common_env.copy()
    blood_env["ASPNETCORE_URLS"] = f"http://127.0.0.1:{BLOOD_PORT}"
    log = open(f"{TOOLS}/gateway-blood.log", "w")
    blood_p = subprocess.Popen(
        [str(BLOOD_BIN)],
        cwd=str(BLOOD_DIR), env=blood_env, stdout=log, stderr=log,
    )
    procs.append(blood_p)
    wait_http(BLOOD_PORT)

    dotnet_cookie = login_cookie(DOTNET_PORT)
    blood_cookie = login_cookie(BLOOD_PORT)
    print("login cookies acquired", flush=True)

    scenarios = [
        ("static", "/static/error.css", None),
        ("redirect", "/", None),
        ("login", "/login", None),
        ("auth_small", "/hello", "cookie"),
        ("auth_large", "/large", "cookie"),
    ]
    gateways = [
        ("dotnet", DOTNET_PORT, dotnet_p.pid, dotnet_cookie),
        ("blood", BLOOD_PORT, blood_p.pid, blood_cookie),
    ]

    results = {}
    for conns in (64, 256):
        results[str(conns)] = {}
        for name, path, cookie_kind in scenarios:
            results[str(conns)][name] = {}
            for gw_name, port, pid, cookie in gateways:
                print(f"running conns={conns} scenario={name} gateway={gw_name}", flush=True)
                r = run_loadgen(port, conns, 6.0, 2.0, path, cookie if cookie_kind else None, pid)
                results[str(conns)][name][gw_name] = r
                print(f"  {r['req_per_s']:.0f} req/s p99={r['p99_ms']:.2f} ms cpu={r['cpu_cores']} rss={r['rss_peak_kb']} KB", flush=True)

    with open(f"{TOOLS}/bench_results.json", "w") as f:
        json.dump(results, f, indent=2)
    print(f"wrote {TOOLS}/bench_results.json", flush=True)


if __name__ == "__main__":
    try:
        main()
    finally:
        cleanup()
