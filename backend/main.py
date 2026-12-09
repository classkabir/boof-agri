from http.server import HTTPServer, BaseHTTPRequestHandler
import json

class AgroAPI(BaseHTTPRequestHandler):

    def do_GET(self):
        if self.path == "/":
            data = {
                "project": "WHEATPI Agro",
                "version": "0.1.0",
                "status": "running",
                "languages": ["fa", "en"],
                "modules": [
                    "Apple disease detection",
                    "Agricultural assistant",
                    "Orchard management"
                ]
            }

            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self.wfile.write(
                json.dumps(data, ensure_ascii=False).encode()
            )
        else:
            self.send_error(404)

server = HTTPServer(("127.0.0.1", 8000), AgroAPI)

print("WHEATPI Agro is running!")
print("Address: http://127.0.0.1:8000")

server.serve_forever()
