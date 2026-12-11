import {Matrix4, Vector3} from 'three';
import {loadSpringGeometry, springTitleUrl} from './art/opening/spring-geometry.js';
import {sceneVertex, sceneFragment, depthFragment, focusVertex, focusFragment} from './opening-spring-shaders.js';

const shotLength = 4;
const motionlessFrames = [1.55, 6.42, 10.85, 13.90];
const titleAndWorkshop = new Vector3(-5.5, 3.4, 1);
const up = new Vector3(0, 0, 1);
const origin = new Vector3();
const identity = new Matrix4();
const radians = Math.PI / 180;
const aspect = 16 / 9;
const shadowSize = 1024;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mix = (a, b, amount) => a + (b - a) * amount;
const mix3 = (a, b, amount) => a.map((value, index) => mix(value, b[index], amount));
function smooth(start, end, time) {
  const amount = clamp((time - start) / (end - start), 0, 1);
  return amount * amount * (3 - 2 * amount);
}

function framing(index, time, steppedTime) {
  const amount = clamp(time / shotLength - index, 0, 1);
  switch (index) {
    case 0: {
      const actor = [-3.94, -12.3 + steppedTime * 1.46, .079];
      return {
        actor, eye: mix3([15.2, -23.1, 24.3], [12.4, -20.7, 22.9], amount),
        target: mix3([-.4, -5.8, .70], [-.6, -4.15, .75], amount),
        aim: [actor[0], actor[1], .62], fov: 31, width: .086, blur: 30, sun: [.44, -.62, .63]
      };
    }
    case 1: {
      const phase = steppedTime - 4;
      const actor = [-3.88 + .16 * Math.sin(phase * 2.1), -6.46 + phase * 2.42, .079];
      return {
        actor, eye: mix3([7.6, -8.2, 15.6], [7.4, 2.4, 14.7], amount),
        target: mix3([-1.66, -3.9, .10], [-1.65, 1.48, .15], amount),
        aim: [actor[0], actor[1], .59], fov: 29, width: .079, blur: 29, sun: [.63, -.56, .53]
      };
    }
    case 2:
      return {
        actor: [-6.50, 2.98, .096], eye: mix3([-6.05, .19, 2.69], [-5.98, .40, 2.61], amount),
        target: mix3([-5.72, 3.16, .96], [-5.64, 3.18, 1.10], amount),
        aim: mix3([-5.62, 3.11, 1.14], [-5.42, 3.18, 1.47], smooth(9.6, 10.7, time)),
        fov: 34.5 + 3 * smooth(9.2, 11.5, time), width: .116, blur: 19, sun: [.67, -.67, .32]
      };
    default:
      return {
        actor: [-5.98, 3.46, 0], eye: mix3([-5.58, 1.05, 2.88], [-5.64, 1.29, 2.78], amount),
        target: mix3([-5.67, 5.0, 1.91], [-5.67, 5.0, 1.94], amount),
        aim: [-5.67, 4.95, 1.91], fov: 26, width: .14, blur: 23, sun: [.62, -.73, .28]
      };
  }
}

function viewFrom(eye, target) {
  return new Matrix4().lookAt(eye, target, up).setPosition(eye).invert();
}

function modelPose([x, y, z], yaw = 0, pitch = 0, scale = 1) {
  const ca = Math.cos(yaw), sa = Math.sin(yaw);
  const cb = Math.cos(pitch), sb = Math.sin(pitch);
  return new Matrix4().set(
    ca * scale, -sa * cb * scale, sa * sb * scale, x,
    sa * scale, ca * cb * scale, -ca * sb * scale, y,
    0, sb * scale, cb * scale, z,
    0, 0, 0, 1
  );
}

function revealPose(time) {
  const release = smooth(9.35, 10.86, time);
  const stand = smooth(9.40, 10.38, time);
  const hover = smooth(10.64, 10.96, time) * .012 * Math.sin((time - 10.70) * 3);
  const lift = release * .432 + smooth(9.41, 9.80, time) * .066 + hover;
  const tip = (1 - stand) * Math.PI / 2;
  return {
    vial: modelPose(
      [-5.425 + .205 * stand, 3.167 + .013 * stand, 1.139 + lift],
      tip, tip + .025 * stand * Math.sin((time - 9.4) * 2.3)
    ),
    charge: .16 * smooth(8.87, 9.40, time) + .84 * smooth(9.42, 10.45, time)
  };
}

function createRenderer(canvas, gl, geometry, lettering) {
  const cleanup = [];
  let disposed = false;

  function resource(value, release) {
    if (!value) throw new Error('Unable to allocate opening scene graphics.');
    cleanup.push(() => release.call(gl, value));
    return value;
  }

  function shader(type, source) {
    const handle = resource(gl.createShader(type), gl.deleteShader);
    gl.shaderSource(handle, source);
    gl.compileShader(handle);
    if (!gl.getShaderParameter(handle, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(handle) || 'Opening scene shader did not compile.');
    }
    return handle;
  }

  function program(vertex, fragment, names) {
    const handle = resource(gl.createProgram(), gl.deleteProgram);
    gl.attachShader(handle, vertex);
    gl.attachShader(handle, fragment);
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(handle) || 'Opening scene shader did not link.');
    }
    const uniforms = Object.fromEntries(names.map(name => [name, gl.getUniformLocation(handle, name)]));
    return {handle, uniforms};
  }

  function texture(filter) {
    const handle = resource(gl.createTexture(), gl.deleteTexture);
    gl.bindTexture(gl.TEXTURE_2D, handle);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return handle;
  }

  function checkFramebuffer() {
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('Unable to allocate the opening scene framebuffer.');
    }
  }

  function surface(vertices) {
    const vao = resource(gl.createVertexArray(), gl.deleteVertexArray);
    const buffer = resource(gl.createBuffer(), gl.deleteBuffer);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const attributes = [[3, 0], [3, 12], [4, 24], [2, 40]];
    for (const [index, [size, offset]] of attributes.entries()) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, 48, offset);
    }
    let count = 0;
    function upload(data, usage = gl.DYNAMIC_DRAW) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      count = data.length / 12;
    }
    if (vertices) upload(vertices, gl.STATIC_DRAW);
    function draw(location, pose = identity) {
      gl.uniformMatrix4fv(location, false, pose.elements);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
    return {upload, draw};
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cleanup.reverse().forEach(release => release());
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  try {
    const vertex = shader(gl.VERTEX_SHADER, sceneVertex);
    const main = program(vertex, shader(gl.FRAGMENT_SHADER, sceneFragment),
      ['vp', 'model', 'lightVP', 'shade', 'letters', 'eye', 'sun', 'lamp', 'feet', 't', 'shot', 'charge']);
    const depth = program(vertex, shader(gl.FRAGMENT_SHADER, depthFragment), ['vp', 'model']);
    const focus = program(shader(gl.VERTEX_SHADER, focusVertex), shader(gl.FRAGMENT_SHADER, focusFragment),
      ['frame', 'center', 'width', 'amp', 'res']);

    const shadowTarget = resource(gl.createFramebuffer(), gl.deleteFramebuffer);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
    const shadowMap = texture(gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, shadowSize, shadowSize, 0,
      gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowMap, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    checkFramebuffer();

    const frameTarget = resource(gl.createFramebuffer(), gl.deleteFramebuffer);
    const frameTexture = texture(gl.LINEAR);
    const frameDepth = resource(gl.createRenderbuffer(), gl.deleteRenderbuffer);
    gl.bindRenderbuffer(gl.RENDERBUFFER, frameDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frameTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, frameTexture, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, frameDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const letteringTexture = texture(gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lettering);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    const town = surface(geometry.town);
    const shop = surface(geometry.shop);
    const revealShop = surface(geometry.revealShop);
    const sign = surface(geometry.sign);
    const river = surface(geometry.river);
    const veiledActor = surface(geometry.veiledActor);
    const actor = geometry.actor === geometry.veiledActor ? veiledActor : surface(geometry.actor);
    const standingLimbs = surface(geometry.standingLimbs);
    const lid = surface(geometry.lid);
    const bottle = surface(geometry.bottle);
    const gait = surface();
    const trail = surface();
    const {gait: gaitFrames, trail: trailFrames} = geometry;
    const emptyArray = resource(gl.createVertexArray(), gl.deleteVertexArray);
    const backdrops = [[town, shop], [town, shop], [town, revealShop], [town, shop, sign]];
    let lastShot = -1;
    let lastTrail = -1;
    let lastGait = -1;
    let width = 0, height = 0;

    function resize() {
      const cssWidth = canvas.clientWidth || 1280;
      const cssHeight = canvas.clientHeight || 720;
      const density = Math.min(globalThis.devicePixelRatio || 1, 1.5, 1280 / Math.max(cssWidth, cssHeight));
      const canvasWidth = Math.max(1, Math.round(cssWidth * density));
      const canvasHeight = Math.max(1, Math.round(cssHeight * density));
      if (canvas.width !== canvasWidth) canvas.width = canvasWidth;
      if (canvas.height !== canvasHeight) canvas.height = canvasHeight;

      const newWidth = Math.max(1, Math.min(canvasWidth, Math.round(canvasHeight * aspect)));
      const newHeight = Math.max(1, Math.min(canvasHeight, Math.round(canvasWidth / aspect)));
      if (width === newWidth && height === newHeight) return;
      width = newWidth;
      height = newHeight;
      gl.bindFramebuffer(gl.FRAMEBUFFER, frameTarget);
      gl.bindTexture(gl.TEXTURE_2D, frameTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindRenderbuffer(gl.RENDERBUFFER, frameDepth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
      checkFramebuffer();
    }

    function render(index, _progress, time, reduced = false) {
      if (disposed || gl.isContextLost()) return;
      if (reduced) time = motionlessFrames[index];
      const exterior = index < 2;
      const workshop = index === 2;
      const step = clamp(Math.floor(time * 8 + .0001), 0, 63);
      const steppedTime = exterior ? step / 8 : time;
      const shot = framing(index, time, steppedTime);
      const eye = new Vector3(...shot.eye);
      const target = new Vector3(...shot.target);
      const sun = new Vector3(...shot.sun).normalize();
      const lightTarget = exterior ? origin : titleAndWorkshop;
      const lightEye = lightTarget.clone().addScaledVector(sun, 40);
      const shadowArea = exterior ? 21.5 : 4.5;
      const lightVP = new Matrix4().makeOrthographic(-shadowArea, shadowArea, shadowArea, -shadowArea, 1, 90)
        .multiply(viewFrom(lightEye, lightTarget));
      const near = .052;
      const extent = Math.tan(shot.fov * radians / 2) * near;
      const vp = new Matrix4().makePerspective(-extent * aspect, extent * aspect, extent, -extent, near, 130)
        .multiply(viewFrom(eye, target));
      const focusY = new Vector3(...shot.aim).applyMatrix4(vp).y;
      const focalCenter = clamp((focusY + 1) / 2, workshop ? .34 : .22, workshop ? .68 : .75);
      const backdrop = backdrops[index];

      resize();
      gl.enable(gl.DEPTH_TEST);
      if (lastShot !== index) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
        gl.viewport(0, 0, shadowSize, shadowSize);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1, 1.5);
        gl.useProgram(depth.handle);
        gl.uniformMatrix4fv(depth.uniforms.vp, false, lightVP.elements);
        for (const mesh of backdrop) mesh.draw(depth.uniforms.model);
        gl.disable(gl.POLYGON_OFFSET_FILL);
        lastShot = index;
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, frameTarget);
      gl.viewport(0, 0, width, height);
      gl.clearColor(.23, .28, .34, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(main.handle);
      const u = main.uniforms;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, shadowMap);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, letteringTexture);
      gl.uniform1i(u.shade, 0);
      gl.uniform1i(u.letters, 1);
      gl.uniform3fv(u.eye, shot.eye);
      gl.uniform3f(u.sun, sun.x, sun.y, sun.z);
      gl.uniform3f(u.feet, shot.actor[0], shot.actor[1], workshop ? .117 : .02);
      gl.uniform1f(u.t, steppedTime);
      gl.uniform1f(u.shot, index);
      gl.uniformMatrix4fv(u.vp, false, vp.elements);
      gl.uniformMatrix4fv(u.lightVP, false, lightVP.elements);

      // The lid, glass and its light all share the cinematic clock.
      const reveal = workshop ? revealPose(time) : null;
      const lamp = new Vector3(-5.22, 3.18, 1.805 + .021 * Math.sin((time - 10.8) * 3));
      if (reveal) lamp.set(0, 0, .215).applyMatrix4(reveal.vial);
      gl.uniform3f(u.lamp, lamp.x, lamp.y, lamp.z);
      gl.uniform1f(u.charge, reveal?.charge ?? 1);
      for (const mesh of backdrop) mesh.draw(u.model);
      if (exterior) {
        river.draw(u.model);
        if (index === 1) {
          if (lastTrail !== step) {
            trail.upload(trailFrames[step - 32]);
            lastTrail = step;
          }
          trail.draw(u.model);
        }
        if (lastGait !== step) {
          gait.upload(gaitFrames[step]);
          lastGait = step;
        }
        const [x, y, z] = shot.actor;
        const bob = .023 * Math.abs(Math.sin(steppedTime * 15.5));
        const yaw = index === 0 ? -.07 : -.20 + .19 * Math.sin(steppedTime);
        const walking = modelPose([x, y, z + bob], yaw, 0, 1.32);
        actor.draw(u.model, walking);
        gait.draw(u.model, walking);
      } else {
        if (workshop) {
          const standing = modelPose(shot.actor, -1.25, 0, 1.4);
          veiledActor.draw(u.model, standing);
          standingLimbs.draw(u.model, standing);
        }
        lid.draw(u.model, modelPose([-5.22, 3.397, 1.215], 0, -1.78 * smooth(8.69, 9.58, time)));
        if (reveal) bottle.draw(u.model, reveal.vial);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.DEPTH_TEST);
      gl.clearColor(.072, .099, .112, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.viewport(Math.floor((canvas.width - width) / 2), Math.floor((canvas.height - height) / 2), width, height);
      gl.useProgram(focus.handle);
      gl.bindVertexArray(emptyArray);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, frameTexture);
      const post = focus.uniforms;
      gl.uniform1i(post.frame, 0);
      gl.uniform1f(post.center, focalCenter);
      gl.uniform1f(post.width, shot.width);
      gl.uniform1f(post.amp, shot.blur * width / 1280);
      gl.uniform2f(post.res, width, height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    resize();
    return {render, dispose};
  } catch (error) {
    dispose();
    throw error;
  }
}

export async function createOpeningScene(canvas, signal) {
  signal?.throwIfAborted();
  const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, stencil: false});
  if (!gl) throw new Error('WebGL 2 is unavailable for the opening scene.');
  const image = new Image();
  image.src = springTitleUrl;
  try {
    const [geometry] = await Promise.all([loadSpringGeometry(signal), image.decode()]);
    signal?.throwIfAborted();
    return createRenderer(canvas, gl, geometry, image);
  } catch (error) {
    if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
}
