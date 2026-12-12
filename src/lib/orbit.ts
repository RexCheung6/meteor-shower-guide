/**
 * One full-screen triangle, two actual spheres. A perspective ray into the
 * celestial sphere samples NASA's equatorial panorama (RA 0 at the centre,
 * north up); the foreground uses a rotating, orthographic Earth. Its altitude
 * and lighting are illustrative, not an ephemeris of the observer's horizon.
 */
const vertex = `
  attribute vec2 position;
  varying vec2 uv;
  void main() {
    gl_Position = vec4(position, 0., 1.);
    uv = vec2(position.x, -position.y) * .5 + .5;
  }
`;
const fragment = `
  precision highp float;
  varying vec2 uv;
  uniform sampler2D stars;
  uniform sampler2D earth;
  uniform vec2 aim, axis;
  uniform float zoom, aspect, localSky, sunHeight, alpine;
  uniform mat3 toEquatorial;
  const float PI = 3.14159265;
  vec3 spherical(vec2 a) {
    return vec3(sin(a.x)*cos(a.y), sin(a.y), cos(a.x)*cos(a.y));
  }
  void main() {
    vec2 p = (uv - axis) * vec2(aspect, 1.) / zoom;
    vec3 forward = spherical(aim);
    vec3 east = vec3(cos(aim.x), 0., -sin(aim.x));
    vec3 ray = normalize(forward - p.x * east - p.y * cross(forward, east));
    vec3 horizontal = ray;
    if (localSky > .5) {
      // Astronomy Engine HOR = north/west/up; EQJ = RA0/RA90/north pole.
      ray = (toEquatorial * horizontal.zxy).yzx;
    }
    vec2 skyUV = vec2(fract(.5 - atan(ray.x,ray.z)/(2.*PI)), acos(clamp(ray.y,-1.,1.))/PI);
    vec3 stellar = texture2D(stars,skyUV).rgb;
    float grain = max(0.,dot(stellar,vec3(.27,.58,.15)) - .049);
    vec3 sky = vec3(.009,.023,.066) + vec3(.024,.056,.097) * uv.y;
    sky += grain*vec3(.7,1.06,1.55) + smoothstep(.16,.75,grain) * stellar * .72;

    if (localSky > .5) {
      sky = sky*.63 + vec3(.002,.005,.018);
      float y = horizontal.y;
      float day = smoothstep(-13., 2., sunHeight);
      float sunset = smoothstep(-17., -3., sunHeight) * (1.-smoothstep(0.,16.,sunHeight));
      vec3 dusk = vec3(.04,.16,.34) + vec3(.3,.43,.50)*exp(-abs(y)*2.);
      sky = mix(sky, dusk, day);
      sky += (vec3(.042,.09,.19)+vec3(.7,.22,.045)*sunset)*exp(-abs(y)*9.);
      if (y < 0.) {
        float angle = atan(horizontal.x,horizontal.z);
        float ridge = -.036+.013*cos(angle*13.)+.005*cos(angle*43.)+.003*cos(angle*93.);
        sky = vec3(.022,.047,.095)*(.8+day*1.7);
        if (y < ridge) sky *= .53;
        if (y < ridge*2.+.01*sin(8.*angle)) sky *= .52;
      }
      gl_FragColor = vec4(sky,1.);
      return;
    }
    if (alpine > .5) {
      // Screen-blended on top of the painted landscape. The celestial sphere
      // stays independently rotatable; the mountains are not an observing site.
      vec3 field = vec3(.61,.75,1.) * grain * .90
        + smoothstep(.08,.65,grain) * stellar * .92;
      gl_FragColor = vec4(field,1.);
      return;
    }
    float mobile = 1. - smoothstep(.8,1.18,aspect);
    float radius = mix(1.10 + aspect*.48, 1.27, mobile);
    float horizon = mix(.55, .39, mobile);
    vec2 center = vec2(mix(.94,.87,mobile),radius+horizon);
    vec2 r = vec2((uv.x-center.x)*aspect, uv.y-center.y);
    float h = length(r) - radius;
    float rim = mix(.73,.67,mobile);
    float x = (uv.x-rim)*aspect;
    float glow = exp(-abs(x)*2.5);
    vec3 atmosphere = vec3(.065,.36,1.) + glow*vec3(.23,.27,.06);
    sky += atmosphere*(.28 + .5*glow)*exp(-abs(h)*12.);
    sky += vec3(.01,.08,.23)*exp(-abs(h)*3.);
    if (h < 0.) {
      // Orthographic ray/sphere intersection, then a tilted rotation from
      // camera coordinates to the rotating planet's latitude and longitude.
      vec2 xy = vec2(r.x,-r.y)/radius;
      float z = sqrt(max(0.,1.-dot(xy,xy)));
      vec3 v = vec3(xy,z);
      float a = -.60 + (aim.y - .6)*.20;
      v.yz = mat2(cos(a),-sin(a),sin(a),cos(a))*v.yz;
      vec2 coord = vec2(fract(.78+atan(v.x,v.z)/(2.*PI)+aim.x*.023),acos(clamp(v.y,-1.,1.))/PI);
      vec3 night = texture2D(earth,coord).rgb;
      float lights = max(0.,night.r - night.b*.48);
      vec3 ocean = vec3(.007,.022,.052) + night.b * vec3(.17,.39,.63);
      vec3 cities = pow(lights,.81) * vec3(1.6,1.13,.56);
      sky = ocean + cities;
      sky += atmosphere*.58*exp(-abs(h)*21.) + vec3(.025,.09,.2)*exp(-abs(h)*5.);
    }
    sky += atmosphere*.74*exp(-abs(h)*105.);
    sky += vec3(.84,.9,1.)*exp(-abs(h)*490.)*(.56+glow*.7);
    float sun = length(vec2(x*.75,h));
    sky += vec3(1.,.63,.34)*(.64*exp(-sun*22.) + .9*exp(-sun*94.));
    gl_FragColor = vec4(sky,1.);
  }
`;

export interface View {
  yaw: number;
  pitch: number;
  zoom: number;
  axisX: number;
  axisY: number;
  alpine?: boolean;
  sky?: { sunAlt: number; toEquatorial: number[] };
}

export function createOrbit(canvas: HTMLCanvasElement, ready: () => void, fallback: () => void) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) return null;
  const program = gl.createProgram();
  if (!program) return null;
  const buffer = gl.createBuffer();
  const textures: WebGLTexture[] = [];
  let disposed = false;
  let loaded = 0;
  function dispose() {
    if (disposed) return;
    disposed = true;
    textures.forEach((tex) => gl?.deleteTexture(tex));
    gl?.deleteBuffer(buffer);
    gl?.deleteProgram(program);
  }
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment]
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      dispose();
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose();
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const aim = gl.getUniformLocation(program, "aim");
  const zoom = gl.getUniformLocation(program, "zoom");
  const axis = gl.getUniformLocation(program, "axis");
  const aspect = gl.getUniformLocation(program, "aspect");
  const localSky = gl.getUniformLocation(program, "localSky");
  const sunHeight = gl.getUniformLocation(program, "sunHeight");
  const alpine = gl.getUniformLocation(program, "alpine");
  const toEquatorial = gl.getUniformLocation(program, "toEquatorial");
  for (const [i, name] of ["stars", "earth"].entries()) {
    const image = new Image();
    image.onload = () => {
      if (disposed) return;
      const texture = gl.createTexture();
      if (!texture) {
        fallback();
        return;
      }
      textures.push(texture);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      gl.uniform1i(gl.getUniformLocation(program, name), i);
      if (++loaded === 2) ready();
    };
    image.onerror = () => {
      if (!disposed) fallback();
    };
    image.src = i ? "/atlas/earth.webp" : "/atlas/deep-sky.webp";
  }
  return {
    dispose,
    draw(view: View) {
      if (disposed || loaded !== 2) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(aspect, canvas.width / canvas.height);
      gl.uniform1f(zoom, view.zoom);
      gl.uniform1f(localSky, view.sky ? 1 : 0);
      gl.uniform1f(alpine, view.alpine ? 1 : 0);
      if (view.sky) {
        gl.uniform1f(sunHeight, view.sky.sunAlt);
        gl.uniformMatrix3fv(toEquatorial, false, view.sky.toEquatorial);
      }
      gl.uniform2f(aim, view.yaw, view.pitch);
      gl.uniform2f(axis, view.axisX, view.axisY);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}

/** Inverse of the camera ray in the fragment shader, also used without WebGL. */
export function project(ra: number, dec: number, view: View, width: number, height: number) {
  const delta = ra - view.yaw;
  const z = Math.cos(dec) * Math.cos(delta) * Math.cos(view.pitch) + Math.sin(dec) * Math.sin(view.pitch);
  if (z <= 0.1) return null;
  const scale = (height * view.zoom) / z;
  return {
    x: view.axisX * width - Math.cos(dec) * Math.sin(delta) * scale,
    y:
      height * view.axisY -
      (Math.sin(dec) * Math.cos(view.pitch) - Math.cos(dec) * Math.cos(delta) * Math.sin(view.pitch)) * scale
  };
}
