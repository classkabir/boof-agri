from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import json
import os
import urllib.request
import urllib.error
import socket

APP_DIR = os.path.abspath("app")


class AgroServer(SimpleHTTPRequestHandler):

    def send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/":
            data = {
                "project": "BOOF Agri by WHEATPI",
                "version": "0.1.0",
                "status": "running",
                "languages": ["fa", "en"],
                "modules": [
                    "Apple disease detection",
                    "Agricultural assistant",
                    "Orchard management"
                ]
            }
            self.send_json(200, data)
            return

        super().do_GET()

    def do_POST(self):
        if self.path.split("?")[0] != "/api/pi/verify":
            self.send_json(404, {"error": "Endpoint not found"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))

            if length <= 0 or length > 16384:
                self.send_json(400, {"error": "Invalid request size"})
                return

            raw_body = self.rfile.read(length)
            payload = json.loads(raw_body.decode("utf-8"))

            if not isinstance(payload, dict):
                self.send_json(400, {"error": "Invalid JSON object"})
                return

            token = payload.get("accessToken")

            if not isinstance(token, str) or not token.strip():
                self.send_json(400, {"error": "Missing access token"})
                return

            request = urllib.request.Request(
                "https://api.minepi.com/v2/me",
                headers={
                    "Authorization": "Bearer " + token.strip(),
                    "Accept": "application/json"
                },
                method="GET"
            )

            with urllib.request.urlopen(request, timeout=12) as response:
                user = json.loads(response.read().decode("utf-8"))

            if not isinstance(user, dict):
                self.send_json(502, {"error": "Invalid Pi identity response"})
                return

            identity = user.get("user", user)

            if not isinstance(identity, dict):
                self.send_json(502, {"error": "Invalid Pi identity response"})
                return

            uid = identity.get("uid")
            username = identity.get("username")

            if not isinstance(uid, str) or not uid.strip():
                self.send_json(502, {"error": "Invalid Pi identity response"})
                return

            self.send_json(200, {
                "verified": True,
                "uid": uid,
                "username": username if isinstance(username, str) else None
            })

        except (UnicodeDecodeError, json.JSONDecodeError, ValueError):
            self.send_json(400, {"error": "Invalid verification request"})

        except urllib.error.HTTPError as error:
            if error.code in (401, 403):
                self.send_json(401, {"error": "Invalid or expired Pi access token"})
            else:
                self.send_json(502, {"error": "Pi identity verification failed"})

        except urllib.error.URLError as error:
            if isinstance(error.reason, (TimeoutError, socket.timeout)):
                self.send_json(504, {"error": "Pi verification timed out"})
            else:
                self.send_json(503, {"error": "Cannot connect to Pi verification service"})

        except (TimeoutError, socket.timeout):
            self.send_json(504, {"error": "Pi verification timed out"})

        except Exception:
            self.send_json(500, {"error": "Internal server error"})

    def log_message(self, format, *args):
        print(format % args)


os.chdir(APP_DIR)
PORT = int(os.environ.get("PORT", "8080"))
server = ThreadingHTTPServer(("0.0.0.0", PORT), AgroServer)

print(f"BOOF Agri server started on port {PORT}")
server.serve_forever()
