// A framework would supply its required request/response signature here.
export function cancellationEntry(request, workflow) {
  return workflow.execute(request.body);
}
