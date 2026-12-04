// A scene is split over several files: each file is a class with some of its methods, and this adds them to the scene.
export function addParts(scene, ...parts) {
  for (const part of parts) for (const name of Object.getOwnPropertyNames(part.prototype)) {
    if (name === 'constructor') continue;
    if (Object.prototype.hasOwnProperty.call(scene.prototype, name)) throw new Error('two methods called ' + name);
    Object.defineProperty(scene.prototype, name, Object.getOwnPropertyDescriptor(part.prototype, name));
  }
}
