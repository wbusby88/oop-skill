const fail = (code) => { throw Object.assign(new Error(code), { code }); };
export function runCli(args, { application }) {
  const [command, ...rest] = args;
  if (command === 'schedule' && rest.length === 2) {
    if (!/^-?\d+$/.test(rest[1])) fail('INVALID_TIME');
    return application.scheduleCancellation(rest[0], Number(rest[1]));
  }
  if (command === 'cancel' && rest.length === 1) return application.cancel(rest[0]);
  if (command === 'run-due' && rest.length === 0) return application.runDueCancellations();
  if (command === 'suspend-many') return application.suspendMany(rest);
  fail('INVALID_COMMAND');
}
