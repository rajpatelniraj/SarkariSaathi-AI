import threading
import time
import webbrowser
import socket
from urllib.request import urlopen
import uvicorn
from backend.main import app

def open_browser(url):
    for _ in range(60):
        try:
            with urlopen(url+'api/health',timeout=1) as response:
                if b'saathi-v7' in response.read():
                    webbrowser.open(url)
                    return
        except OSError:
            pass
        time.sleep(.2)

if __name__=='__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',8786))
        url='http://127.0.0.1:8786/'
        print('SarkariSaathi Bihar | '+url,flush=True)
        threading.Thread(target=open_browser,args=(url,),daemon=True).start()
        uvicorn.Server(uvicorn.Config(app,access_log=False)).run(sockets=[sock])
