// Returns the latest 50 readings, newest first. CORS is set on the Function App (portal), not here.
module.exports = async function (context, req, readings) {
  context.res = {
    headers: { "Content-Type": "application/json" },
    body: (readings || []).map(({ _rid, _self, _etag, _attachments, _ts, ...r }) => r)
  };
};
