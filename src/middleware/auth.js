// Auth is out of scope for v0 (PRD section 7): every request is treated as
// this fixed org+user so downstream stories can build against req.auth.
const STUBBED_AUTH = {
  org: { orgId: 'org_demo', name: 'Demo Org' },
  user: { userId: 'user_demo', name: 'Demo User', email: 'demo@example.com' },
};

function stubbedAuth(req, res, next) {
  req.auth = STUBBED_AUTH;
  next();
}

module.exports = { stubbedAuth, STUBBED_AUTH };
