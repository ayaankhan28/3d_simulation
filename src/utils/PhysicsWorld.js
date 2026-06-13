import * as CANNON from 'cannon-es';

export function createPhysicsWorld() {
  const world = new CANNON.World({
    gravity: new CANNON.Vec3(0, -9.82, 0),
  });
  world.broadphase = new CANNON.NaiveBroadphase();
  world.solver.iterations = 10;

  // Ground plane
  const groundBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Plane(),
  });
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(groundBody);

  // Walls
  const wallDefs = [
    { pos: [0, 5, -8], euler: [0, 0, 0] },          // back
    { pos: [0, 5, 8], euler: [0, Math.PI, 0] },      // front
    { pos: [-8, 5, 0], euler: [0, Math.PI / 2, 0] }, // left
    { pos: [8, 5, 0], euler: [0, -Math.PI / 2, 0] }, // right
  ];
  wallDefs.forEach(({ pos, euler }) => {
    const wall = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Plane(),
    });
    wall.position.set(...pos);
    wall.quaternion.setFromEuler(...euler);
    world.addBody(wall);
  });

  return world;
}

export function addBall(world, position, radius = 0.4, mass = 1) {
  const body = new CANNON.Body({
    mass,
    shape: new CANNON.Sphere(radius),
    linearDamping: 0.2,
    angularDamping: 0.2,
  });
  body.position.set(...position);
  // Random initial velocity
  body.velocity.set(
    (Math.random() - 0.5) * 6,
    Math.random() * 3,
    (Math.random() - 0.5) * 6
  );
  world.addBody(body);
  return body;
}

export function addBox(world, position, halfExtents = [0.4, 0.4, 0.4], mass = 1) {
  const body = new CANNON.Body({
    mass,
    shape: new CANNON.Box(new CANNON.Vec3(...halfExtents)),
    linearDamping: 0.3,
    angularDamping: 0.3,
  });
  body.position.set(...position);
  body.velocity.set(
    (Math.random() - 0.5) * 5,
    Math.random() * 2,
    (Math.random() - 0.5) * 5
  );
  body.angularVelocity.set(
    Math.random() * 3,
    Math.random() * 3,
    Math.random() * 3
  );
  world.addBody(body);
  return body;
}
