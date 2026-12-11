"""
ローカルサーバー（アプリを見るための小さなサーバー）

使い方：
  python serve.py          … このPCだけで見る（ふつうはこちら）
                             ブラウザで http://localhost:8000 を開く
  python serve.py --phone  … 同じWi-Fiにつないだスマホからも見る
                             画面に出るアドレス（http://192.168.…:8000）をスマホで開く
                             ※ 家のWi-Fiなど、信頼できる場所だけで使ってください
止めるときは Ctrl + C。

ふつうの「python -m http.server」との違い：
ブラウザに「ファイルを覚えておかないで」と伝えるので、
JSON や CSS を直したあと、再読み込みするだけで新しい内容が表示されます。
"""
import http.server
import os
import socket
import sys

PORT = 8000
PHONE_MODE = "--phone" in sys.argv


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def lan_address():
    """このPCの、Wi-Fi の中でのアドレス（192.168.… など）を調べる"""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.0.2.1", 80))  # 実際には何も送りません（道順を調べるだけ）
        return s.getsockname()[0]
    except OSError:
        return None
    finally:
        s.close()


class Server(http.server.ThreadingHTTPServer):
    # Windows では、同じポートでサーバーが2つ動けてしまうことがあるので、それを防ぐ
    allow_reuse_address = False

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def is_answering(address):
    """そのアドレスで、もうサーバーが返事をしているか調べる"""
    try:
        with socket.create_connection((address, PORT), timeout=0.5):
            return True
    except OSError:
        return False


# このファイルがあるフォルダを、サーバーの一番上にする
os.chdir(os.path.dirname(os.path.abspath(__file__)))
ip = lan_address() if PHONE_MODE else None

# すでにサーバーが動いていたら、2つ目は起動しない
if is_answering("127.0.0.1"):
    if PHONE_MODE and ip and is_answering(ip):
        print("スマホ用のサーバーは、もう動いています。新しく起動する必要はありません。")
        print(f"スマホで開くには  → http://{ip}:{PORT}")
    elif PHONE_MODE:
        print("このPC用のサーバーが動いているので、スマホからは見られません。")
        print("前のサーバーを Ctrl + C で止めてから、もう一度実行してください。")
    else:
        print("サーバーは、もう動いています。新しく起動する必要はありません。")
        print(f"このPCで開くには → http://localhost:{PORT}")
    sys.exit(0)

# ふつうは、このPCの中からだけ見られる 127.0.0.1 で動かす
# --phone のときは、同じWi-Fiのスマホからも見られる 0.0.0.0 で動かす
# （ThreadingHTTPServer：同時にいくつ読み込まれても固まらない）
host = "0.0.0.0" if PHONE_MODE else "127.0.0.1"
try:
    httpd = Server((host, PORT), NoCacheHandler)
except OSError:
    print(f"ポート {PORT} は、ほかのプログラムが使っています。")
    print("そのプログラムを閉じてから、もう一度実行してください。")
    sys.exit(1)

print(f"このPCで開くには → http://localhost:{PORT}")
if PHONE_MODE:
    if ip:
        print(f"スマホで開くには  → http://{ip}:{PORT}  （PCと同じWi-Fiにつないでください）")
    else:
        print("Wi-Fi のアドレスが見つかりませんでした。PCがWi-Fiにつながっているか確認してください。")
print("止めるときは Ctrl + C")
try:
    httpd.serve_forever()
except KeyboardInterrupt:
    print("\nサーバーを止めました。")
