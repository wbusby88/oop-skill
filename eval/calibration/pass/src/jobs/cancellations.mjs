export function runCancellations({ application }) { return application.runDueCancellations(); }
export function suspendSubscriptions({ application, ids }) { return application.suspendMany(ids); }
