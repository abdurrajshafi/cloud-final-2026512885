module.exports = async function (context, req, summaries) {
  context.res = {
    headers: { "Content-Type": "application/json" },
    body: (summaries || []).map(({ _rid, _self, _etag, _attachments, _ts, ...s }) => s)
  };
};
