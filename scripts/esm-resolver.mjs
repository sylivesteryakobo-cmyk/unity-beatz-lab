export function resolve(specifier, context, nextResolve) {
  if (/^[a-zA-Z]:\\/.test(specifier)) {
    return nextResolve('file:///' + specifier.replace(/\\/g, '/'), context);
  }
  return nextResolve(specifier, context);
}
