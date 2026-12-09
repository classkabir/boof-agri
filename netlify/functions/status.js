exports.handler = async () => ({
  statusCode: 200,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  },
  body: JSON.stringify({
    project: "BOOF Agri by WHEATPI",
    version: "0.1.0",
    status: "running",
    languages: ["fa", "en"],
    modules: [
      "Apple disease detection",
      "Agricultural assistant",
      "Orchard management"
    ]
  })
});
