# p2t-other

Disposable, data-free K12 P2 ENTRY test service. `/healthz` and `/version` are bounded read-only responses; deployment supplies the exact `K12_COMMIT`. No credentials, dependencies or persistent data.

Local tests: `node --test test_service.cjs`. The registration declares permitted names; it does not publish DNS or confer address ownership.
