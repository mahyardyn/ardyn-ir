var e=[`#3f6c50`,`#4f7e9b`,`#90c5e9`,`#bcb3a5`,`#ff6d50`,`#ceb288`],t=[`--wave-stop-1`,`--wave-stop-2`,`--wave-stop-3`,`--wave-stop-4`,`--wave-stop-5`,`--wave-stop-6`],n=`
	attribute vec3 position;
	uniform vec2 px;
	uniform vec2 boundarySpace;
	varying vec2 uv;
	precision highp float;
	void main() {
		vec3 pos = position;
		vec2 scale = 1.0 - boundarySpace * 2.0;
		pos.xy = pos.xy * scale;
		uv = vec2(0.5) + (pos.xy) * 0.5;
		gl_Position = vec4(pos, 1.0);
	}
`,r=`
	attribute vec3 position;
	uniform vec2 px;
	precision highp float;
	varying vec2 uv;
	void main() {
		vec3 pos = position;
		uv = 0.5 + pos.xy * 0.5;
		vec2 n = sign(pos.xy);
		pos.xy = abs(pos.xy) - px * 1.0;
		pos.xy *= n;
		gl_Position = vec4(pos, 1.0);
	}
`,i=`
	precision highp float;
	attribute vec3 position;
	attribute vec2 uv;
	uniform vec2 center;
	uniform vec2 scale;
	uniform vec2 px;
	varying vec2 vUv;
	void main() {
		vec2 pos = position.xy * scale * 2.0 * px + center;
		vUv = uv;
		gl_Position = vec4(pos, 0.0, 1.0);
	}
`,a=`
	precision highp float;
	uniform sampler2D velocity;
	uniform float dt;
	uniform bool isBFECC;
	uniform vec2 fboSize;
	uniform vec2 px;
	varying vec2 uv;
	void main() {
		vec2 ratio = max(fboSize.x, fboSize.y) / fboSize;
		if (isBFECC == false) {
			vec2 vel = texture2D(velocity, uv).xy;
			vec2 uv2 = uv - vel * dt * ratio;
			vec2 newVel = texture2D(velocity, uv2).xy;
			gl_FragColor = vec4(newVel, 0.0, 0.0);
		} else {
			vec2 spot_new = uv;
			vec2 vel_old = texture2D(velocity, uv).xy;
			vec2 spot_old = spot_new - vel_old * dt * ratio;
			vec2 vel_new1 = texture2D(velocity, spot_old).xy;
			vec2 spot_new2 = spot_old + vel_new1 * dt * ratio;
			vec2 error = spot_new2 - spot_new;
			vec2 spot_new3 = spot_new - error / 2.0;
			vec2 vel_2 = texture2D(velocity, spot_new3).xy;
			vec2 spot_old2 = spot_new3 - vel_2 * dt * ratio;
			vec2 newVel2 = texture2D(velocity, spot_old2).xy;
			gl_FragColor = vec4(newVel2, 0.0, 0.0);
		}
	}
`,o=`
	precision highp float;
	uniform sampler2D velocity;
	uniform sampler2D palette;
	uniform vec4 bgColor;
	varying vec2 uv;
	void main() {
		vec2 vel = texture2D(velocity, uv).xy;
		float rawLen = length(vel);
		// Gentle knee at the top end so the full palette shows without harsh white-hot clipping
		float lenv = clamp(rawLen / (1.0 + rawLen * 0.22), 0.0, 1.0);
		vec3 c = texture2D(palette, vec2(lenv, 0.5)).rgb * 0.9;
		// Output straight RGB when compositing over transparent canvas so gl.SRC_ALPHA doesn't premultiply twice
		vec3 outRGB = bgColor.a > 0.0 ? mix(bgColor.rgb, c, lenv) : c;
		float outA = mix(bgColor.a, 0.56, lenv);
		gl_FragColor = vec4(outRGB, outA);
	}
`,s=`
	precision highp float;
	uniform sampler2D velocity;
	uniform float dt;
	uniform vec2 px;
	varying vec2 uv;
	void main() {
		float x0 = texture2D(velocity, uv - vec2(px.x, 0.0)).x;
		float x1 = texture2D(velocity, uv + vec2(px.x, 0.0)).x;
		float y0 = texture2D(velocity, uv - vec2(0.0, px.y)).y;
		float y1 = texture2D(velocity, uv + vec2(0.0, px.y)).y;
		float divergence = (x1 - x0 + y1 - y0) / 2.0;
		gl_FragColor = vec4(divergence / dt);
	}
`,c=`
	precision highp float;
	uniform vec2 force;
	uniform vec2 center;
	uniform vec2 scale;
	uniform vec2 px;
	varying vec2 vUv;
	void main() {
		vec2 circle = (vUv - 0.5) * 2.0;
		float d = 1.0 - min(length(circle), 1.0);
		d *= d;
		gl_FragColor = vec4(force * d, 0.0, 1.0);
	}
`,l=`
	precision highp float;
	uniform sampler2D pressure;
	uniform sampler2D divergence;
	uniform vec2 px;
	varying vec2 uv;
	void main() {
		float p0 = texture2D(pressure, uv + vec2(px.x * 2.0, 0.0)).r;
		float p1 = texture2D(pressure, uv - vec2(px.x * 2.0, 0.0)).r;
		float p2 = texture2D(pressure, uv + vec2(0.0, px.y * 2.0)).r;
		float p3 = texture2D(pressure, uv - vec2(0.0, px.y * 2.0)).r;
		float div = texture2D(divergence, uv).r;
		float newP = (p0 + p1 + p2 + p3) / 4.0 - div;
		gl_FragColor = vec4(newP);
	}
`,u=`
	precision highp float;
	uniform sampler2D pressure;
	uniform sampler2D velocity;
	uniform vec2 px;
	uniform float dt;
	varying vec2 uv;
	void main() {
		float step = 1.0;
		float p0 = texture2D(pressure, uv + vec2(px.x * step, 0.0)).r;
		float p1 = texture2D(pressure, uv - vec2(px.x * step, 0.0)).r;
		float p2 = texture2D(pressure, uv + vec2(0.0, px.y * step)).r;
		float p3 = texture2D(pressure, uv - vec2(0.0, px.y * step)).r;
		vec2 v = texture2D(velocity, uv).xy;
		vec2 gradP = vec2(p0 - p1, p2 - p3) * 0.5;
		v = v - gradP * dt;
		gl_FragColor = vec4(v, 0.0, 1.0);
	}
`,d=`
	precision highp float;
	uniform sampler2D velocity;
	uniform sampler2D velocity_new;
	uniform float v;
	uniform vec2 px;
	uniform float dt;
	varying vec2 uv;
	void main() {
		vec2 old = texture2D(velocity, uv).xy;
		vec2 new0 = texture2D(velocity_new, uv + vec2(px.x * 2.0, 0.0)).xy;
		vec2 new1 = texture2D(velocity_new, uv - vec2(px.x * 2.0, 0.0)).xy;
		vec2 new2 = texture2D(velocity_new, uv + vec2(0.0, px.y * 2.0)).xy;
		vec2 new3 = texture2D(velocity_new, uv - vec2(0.0, px.y * 2.0)).xy;
		vec2 newv = 4.0 * old + v * dt * (new0 + new1 + new2 + new3);
		newv /= 4.0 * (1.0 + v * dt);
		gl_FragColor = vec4(newv, 0.0, 0.0);
	}
`;function f(e,t,n){let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(e.deleteShader(r),null)):null}function p(e,t,n){let r=f(e,e.VERTEX_SHADER,t),i=f(e,e.FRAGMENT_SHADER,n);if(!r||!i)return null;let a=e.createProgram();return a?(e.attachShader(a,r),e.attachShader(a,i),e.linkProgram(a),e.getProgramParameter(a,e.LINK_STATUS)?a:(e.deleteProgram(a),null)):null}function m(e){let t=e/255;return t<=.04045?t/12.92:((t+.055)/1.055)**2.4}function h(e){let t=Math.max(0,Math.min(1,e)),n=t<=.0031308?12.92*t:1.055*t**(1/2.4)-.055;return Math.round(n*255)}function g([e,t,n]){let r=m(e),i=m(t),a=m(n),o=Math.cbrt(.4122214708*r+.5363325363*i+.0514459929*a),s=Math.cbrt(.2119034982*r+.6806995451*i+.1073969566*a),c=Math.cbrt(.0883024619*r+.2817188376*i+.6299787005*a);return[.2104542553*o+.793617785*s-.0040720468*c,1.9779984951*o-2.428592205*s+.4505937099*c,.0259040371*o+.7827717662*s-.808675766*c]}function _([e,t,n]){let r=e+.3963377774*t+.2158037573*n,i=e-.1055613458*t-.0638541728*n,a=e-.0894841775*t-1.291485548*n,o=r*r*r,s=i*i*i,c=a*a*a;return[h(4.0767416621*o-3.3077115913*s+.2309699292*c),h(-1.2684380046*o+2.6097574011*s-.3413193965*c),h(-.0041960863*o-.7034186147*s+1.707614701*c)]}function ee(e){let t=e.trim(),n=/^rgb\(\s*(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})\s*\)$/i.exec(t);if(n){let e=Number(n[1]),t=Number(n[2]),r=Number(n[3]);return e<=255&&t<=255&&r<=255?[e,t,r]:null}let r=t.replace(/^#/,``);return r.length===3&&/^[0-9a-f]{3}$/i.test(r)?[parseInt(r.charAt(0)+r.charAt(0),16),parseInt(r.charAt(1)+r.charAt(1),16),parseInt(r.charAt(2)+r.charAt(2),16)]:r.length===6&&/^[0-9a-f]{6}$/i.test(r)?[parseInt(r.slice(0,2),16),parseInt(r.slice(2,4),16),parseInt(r.slice(4,6),16)]:null}function te(e){return ee(e)??[225,218,205]}function ne(e=document.documentElement){if(typeof window>`u`||typeof window.getComputedStyle!=`function`)return null;let n=window.getComputedStyle(e),r=[];for(let e of t){let t=n.getPropertyValue(e).trim();if(!t||!ee(t))return null;r.push(t)}return r}function re(t,n=256){let r=t.length>0?t:e,i=(r.length===1?[r[0],r[0]]:r).map(te),a=i.map(g),o=[0];for(let e=1;e<a.length;e++){let t=a[e-1],n=a[e],r=Math.hypot(n[0]-t[0],n[1]-t[1],n[2]-t[2]);o.push(o[e-1]+r)}let s=o[o.length-1]??0,c=new Uint8Array(n*4),l=i.length-1;for(let e=0;e<n;e++){let t;if(e===0||s===0)t=i[0];else if(e===n-1)t=i[l];else{let r=e/(n-1)*s,i=0;for(;i<o.length-2&&o[i+1]<r;)i++;let c=o[i],l=o[i+1]-c,u=l>0?(r-c)/l:0,d=a[i],f=a[i+1];t=_([d[0]+(f[0]-d[0])*u,d[1]+(f[1]-d[1])*u,d[2]+(f[2]-d[2])*u])}c[e*4+0]=t[0],c[e*4+1]=t[1],c[e*4+2]=t[2],c[e*4+3]=255}return c}function ie(e){let t=e.getExtension(`OES_texture_half_float`),n=e.getExtension(`OES_texture_half_float_linear`),r=e.getExtension(`OES_texture_float`),i=e.getExtension(`OES_texture_float_linear`);e.getExtension(`WEBGL_color_buffer_float`),e.getExtension(`EXT_color_buffer_half_float`);let a=[];t&&a.push({type:t.HALF_FLOAT_OES,filter:n?e.LINEAR:e.NEAREST}),r&&a.push({type:e.FLOAT,filter:i?e.LINEAR:e.NEAREST});for(let t of a){let n=e.createTexture(),r=e.createFramebuffer();if(!n||!r)break;e.bindTexture(e.TEXTURE_2D,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,t.filter),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,t.filter),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,4,4,0,e.RGBA,t.type,null),e.bindFramebuffer(e.FRAMEBUFFER,r),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,n,0);let i=e.checkFramebufferStatus(e.FRAMEBUFFER);if(e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindTexture(e.TEXTURE_2D,null),e.deleteFramebuffer(r),e.deleteTexture(n),i===e.FRAMEBUFFER_COMPLETE)return t}return{type:e.UNSIGNED_BYTE,filter:e.LINEAR}}function v(e,t,n,r){let i=e.createTexture(),a=e.createFramebuffer();return!i||!a?null:(e.bindTexture(e.TEXTURE_2D,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,r.filter),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,r.filter),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,t,n,0,e.RGBA,r.type,null),e.bindFramebuffer(e.FRAMEBUFFER,a),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,i,0),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindTexture(e.TEXTURE_2D,null),{framebuffer:a,texture:i,width:t,height:n})}function ae(e,t,n,r,i){(t.width!==n||t.height!==r)&&(t.width=n,t.height=r,e.bindTexture(e.TEXTURE_2D,t.texture),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,n,r,0,e.RGBA,i.type,null),e.bindTexture(e.TEXTURE_2D,null))}var oe=/swiftshader|llvmpipe|software|microsoft basic render/i;function se(e){if(typeof e.getExtension!=`function`||typeof e.getParameter!=`function`)return!1;let t=e.getExtension(`WEBGL_debug_renderer_info`);if(!t)return!1;let n=e.getParameter(t.UNMASKED_RENDERER_WEBGL);return typeof n==`string`&&oe.test(n)}function ce(t={}){let f=document.getElementById(`liquid-wave-canvas`);if(!f)return;let m=window.matchMedia(`(prefers-reduced-motion: reduce)`),h=window.matchMedia(`(forced-colors: active)`);if(m.matches||h.matches)return;let g=f.getContext(`webgl`,{alpha:!0,antialias:!1,powerPreference:`default`,failIfMajorPerformanceCaveat:!0});if(!g||se(g))return;let _=f.dataset,ee=[t.color1??_.color1,t.color2??_.color2,t.color3??_.color3].filter(Boolean),te=_.colors?JSON.parse(_.colors):void 0,oe=t.colors&&t.colors.length>0?t.colors:te&&te.length>0?te:ee.length>0?ee:ne()??e,ce=t.mouseForce??(_.mouseForce?Number(_.mouseForce):20),y=t.cursorSize??(_.cursorSize?Number(_.cursorSize):100),le=t.isViscous??(_.isViscous?_.isViscous===`true`:!1),ue=t.viscous??(_.viscous?Number(_.viscous):30),de=t.iterationsViscous??(_.iterationsViscous?Number(_.iterationsViscous):32),fe=t.iterationsPoisson??(_.iterationsPoisson?Number(_.iterationsPoisson):16),b=t.dt??(_.dt?Number(_.dt):.014),pe=t.BFECC??(!_.bfecc||_.bfecc!==`false`),x=t.resolution??(_.resolution?Number(_.resolution):.5),me=t.isBounce??(_.isBounce?_.isBounce===`true`:!1),he=t.autoDemo??(!_.autoDemo||_.autoDemo!==`false`),ge=t.autoSpeed??(_.autoSpeed?Number(_.autoSpeed):.5),_e=t.autoIntensity??(_.autoIntensity?Number(_.autoIntensity):2.2),ve=t.takeoverDuration??.25,ye=t.autoResumeDelay??2500,be=t.autoRampDuration??.6,S=p(g,n,a),C=p(g,r,a),w=p(g,i,c),T=p(g,n,d),E=p(g,n,s),D=p(g,n,l),O=p(g,n,u),k=p(g,n,o);if(!S||!C||!w||!T||!E||!D||!O||!k)return;let A={advection:{position:g.getAttribLocation(S,`position`),boundarySpace:g.getUniformLocation(S,`boundarySpace`),px:g.getUniformLocation(S,`px`),fboSize:g.getUniformLocation(S,`fboSize`),dt:g.getUniformLocation(S,`dt`),isBFECC:g.getUniformLocation(S,`isBFECC`),velocity:g.getUniformLocation(S,`velocity`)},boundary:{position:g.getAttribLocation(C,`position`),px:g.getUniformLocation(C,`px`),fboSize:g.getUniformLocation(C,`fboSize`),dt:g.getUniformLocation(C,`dt`),isBFECC:g.getUniformLocation(C,`isBFECC`),velocity:g.getUniformLocation(C,`velocity`)},externalForce:{position:g.getAttribLocation(w,`position`),uv:g.getAttribLocation(w,`uv`),px:g.getUniformLocation(w,`px`),force:g.getUniformLocation(w,`force`),center:g.getUniformLocation(w,`center`),scale:g.getUniformLocation(w,`scale`)},viscous:{position:g.getAttribLocation(T,`position`),boundarySpace:g.getUniformLocation(T,`boundarySpace`),px:g.getUniformLocation(T,`px`),v:g.getUniformLocation(T,`v`),dt:g.getUniformLocation(T,`dt`),velocity:g.getUniformLocation(T,`velocity`),velocityNew:g.getUniformLocation(T,`velocity_new`)},divergence:{position:g.getAttribLocation(E,`position`),boundarySpace:g.getUniformLocation(E,`boundarySpace`),px:g.getUniformLocation(E,`px`),dt:g.getUniformLocation(E,`dt`),velocity:g.getUniformLocation(E,`velocity`)},poisson:{position:g.getAttribLocation(D,`position`),boundarySpace:g.getUniformLocation(D,`boundarySpace`),px:g.getUniformLocation(D,`px`),divergence:g.getUniformLocation(D,`divergence`),pressure:g.getUniformLocation(D,`pressure`)},pressure:{position:g.getAttribLocation(O,`position`),boundarySpace:g.getUniformLocation(O,`boundarySpace`),px:g.getUniformLocation(O,`px`),dt:g.getUniformLocation(O,`dt`),pressure:g.getUniformLocation(O,`pressure`),velocity:g.getUniformLocation(O,`velocity`)},color:{position:g.getAttribLocation(k,`position`),boundarySpace:g.getUniformLocation(k,`boundarySpace`),bgColor:g.getUniformLocation(k,`bgColor`),velocity:g.getUniformLocation(k,`velocity`),palette:g.getUniformLocation(k,`palette`)}},xe=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,xe),g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,-1,0,-1,1,0,-1,1,0,1,-1,0,1,1,0]),g.STATIC_DRAW);let Se=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,Se),g.bufferData(g.ARRAY_BUFFER,new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,-.5,.5,0,0,1,-.5,.5,0,0,1,.5,-.5,0,1,0,.5,.5,0,1,1]),g.STATIC_DRAW);let Ce=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,Ce),g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,0,-1,1,0,-1,1,0,1,1,0,1,1,0,1,-1,0,1,-1,0,-1,-1,0]),g.STATIC_DRAW);let we=g.createTexture(),Te=re(oe,256);g.bindTexture(g.TEXTURE_2D,we),g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR),g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR),g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE),g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE),g.texImage2D(g.TEXTURE_2D,0,g.RGBA,256,1,0,g.RGBA,g.UNSIGNED_BYTE,Te),g.bindTexture(g.TEXTURE_2D,null);let j=ie(g),M=Math.max(1,window.innerWidth),N=Math.max(1,window.innerHeight),P=Math.min(window.devicePixelRatio||1,1.5),F=Math.round(M*P),I=Math.round(N*P),L=Math.max(1,Math.round(x*M)),R=Math.max(1,Math.round(x*N)),z=1/L,B=1/R,V=v(g,L,R,j),H=v(g,L,R,j),U=v(g,L,R,j),Ee=v(g,L,R,j),De=v(g,L,R,j),W=v(g,L,R,j),Oe=v(g,L,R,j);if(!V||!H||!U||!Ee||!De||!W||!Oe)return;let ke=[V,H,U,Ee,De,W,Oe];function Ae(){if(f&&g){P=Math.min(window.devicePixelRatio||1,1.5),M=Math.max(1,window.innerWidth),N=Math.max(1,window.innerHeight),F=Math.round(M*P),I=Math.round(N*P),(f.width!==F||f.height!==I)&&(f.width=F,f.height=I),L=Math.max(1,Math.round(x*M)),R=Math.max(1,Math.round(x*N)),z=1/L,B=1/R;for(let e of ke)ae(g,e,L,R,j)}}function je(e,t){let n=null;return function(...r){n!==null&&clearTimeout(n),n=setTimeout(()=>{e(...r)},t)}}let Me=je(Ae,200);Ae(),window.addEventListener(`resize`,Me,{passive:!0});let G={coordsX:0,coordsY:0,oldX:0,oldY:0,diffX:0,diffY:0,hasUserControl:!1,isAutoActive:!1,takeoverActive:!1,takeoverStartTime:0,takeoverFromX:0,takeoverFromY:0,takeoverToX:0,takeoverToY:0,lastUserInteraction:performance.now()-ye},K={active:!1,currentX:-.35,currentY:-.2,targetX:.35,targetY:.25,lastTime:performance.now(),activationTime:performance.now(),margin:.2};function Ne(){K.targetX=(Math.random()*2-1)*(1-K.margin),K.targetY=(Math.random()*2-1)*(1-K.margin)}function Pe(e,t){let n=e/Math.max(1,M),r=t/Math.max(1,N);G.coordsX=n*2-1,G.coordsY=-(r*2-1)}function Fe(e,t){G.lastUserInteraction=performance.now();let n=G.isAutoActive;if(K.active&&(K.active=!1,G.isAutoActive=!1),n&&!G.hasUserControl&&!G.takeoverActive){let n=e/Math.max(1,M),r=t/Math.max(1,N);G.takeoverFromX=G.coordsX,G.takeoverFromY=G.coordsY,G.takeoverToX=n*2-1,G.takeoverToY=-(r*2-1),G.takeoverStartTime=performance.now(),G.takeoverActive=!0,G.hasUserControl=!0,G.isAutoActive=!1}else Pe(e,t),G.hasUserControl=!0}window.addEventListener(`mousemove`,e=>{Fe(e.clientX,e.clientY)},{passive:!0}),window.addEventListener(`touchstart`,e=>{e.touches.length===1&&e.touches[0]&&Fe(e.touches[0].clientX,e.touches[0].clientY)},{passive:!0}),window.addEventListener(`touchmove`,e=>{e.touches.length===1&&e.touches[0]&&Fe(e.touches[0].clientX,e.touches[0].clientY)},{passive:!0});function Ie(){if(!he)return;let e=performance.now();if(e-G.lastUserInteraction<ye){K.active&&(K.active=!1,G.isAutoActive=!1);return}K.active||(K.active=!0,(G.coordsX!==0||G.coordsY!==0)&&(K.currentX=G.coordsX,K.currentY=G.coordsY),K.lastTime=e,K.activationTime=e),G.isAutoActive=!0;let t=(e-K.lastTime)/1e3;K.lastTime=e,t>.2&&(t=.016);let n=K.targetX-K.currentX,r=K.targetY-K.currentY,i=Math.hypot(n,r);if(i<.01){Ne();return}let a=be*1e3,o=1;if(a>0){let t=Math.min(1,(e-K.activationTime)/a);o=t*t*(3-2*t)}let s=ge*t*o,c=Math.min(s,i);K.currentX+=n/i*c,K.currentY+=r/i*c,G.coordsX=K.currentX,G.coordsY=K.currentY}function Le(){if(G.takeoverActive){let e=(performance.now()-G.takeoverStartTime)/(ve*1e3);if(e>=1)G.takeoverActive=!1,G.coordsX=G.takeoverToX,G.coordsY=G.takeoverToY,G.oldX=G.coordsX,G.oldY=G.coordsY,G.diffX=0,G.diffY=0;else{let t=e*e*(3-2*e);G.coordsX=G.takeoverFromX+(G.takeoverToX-G.takeoverFromX)*t,G.coordsY=G.takeoverFromY+(G.takeoverToY-G.takeoverFromY)*t}}G.diffX=G.coordsX-G.oldX,G.diffY=G.coordsY-G.oldY,G.oldX=G.coordsX,G.oldY=G.coordsY,G.oldX===0&&G.oldY===0&&(G.diffX=0,G.diffY=0),G.isAutoActive&&!G.takeoverActive&&(G.diffX*=_e,G.diffY*=_e)}function q(e){g&&(g.bindBuffer(g.ARRAY_BUFFER,xe),e>=0&&(g.enableVertexAttribArray(e),g.vertexAttribPointer(e,3,g.FLOAT,!1,0,0)))}function J(e,t,n){g&&(g.activeTexture(g.TEXTURE0+e),g.bindTexture(g.TEXTURE_2D,t),n!==null&&g.uniform1i(n,e))}function Y(e){g&&(e?(g.bindFramebuffer(g.FRAMEBUFFER,e.framebuffer),g.viewport(0,0,e.width,e.height)):(g.bindFramebuffer(g.FRAMEBUFFER,null),g.viewport(0,0,F,I)))}let X=null,Re=!0,Z=!1,ze=!1,Be=0,Ve=0,He=0;function Ue(){if(!g||!Re)return;let e=performance.now();if(Ve>0){let t=e-Ve;if(Be++,Be>3&&t>100&&t<1e3){if(He++,He>=6){Q(),Ge(),$&&($.hidden=!0);return}}else He=0}Ve=e,Ie(),Le();let t=me?0:z,n=me?0:B;if(g.disable(g.BLEND),Y(H),g.useProgram(S),q(A.advection.position),g.uniform2f(A.advection.boundarySpace,z,B),g.uniform2f(A.advection.px,z,B),g.uniform2f(A.advection.fboSize,L,R),g.uniform1f(A.advection.dt,b),g.uniform1i(A.advection.isBFECC,+!!pe),J(0,V.texture,A.advection.velocity),g.drawArrays(g.TRIANGLES,0,6),me){g.useProgram(C),g.bindBuffer(g.ARRAY_BUFFER,Ce);let e=A.boundary.position;e>=0&&(g.enableVertexAttribArray(e),g.vertexAttribPointer(e,3,g.FLOAT,!1,0,0)),g.uniform2f(A.boundary.px,z,B),g.uniform2f(A.boundary.fboSize,L,R),g.uniform1f(A.boundary.dt,b),g.uniform1i(A.boundary.isBFECC,+!!pe),J(0,V.texture,A.boundary.velocity),g.drawArrays(g.LINES,0,8)}g.enable(g.BLEND),g.blendFunc(g.SRC_ALPHA,g.ONE),Y(H),g.useProgram(w),g.bindBuffer(g.ARRAY_BUFFER,Se);let r=A.externalForce.position,i=A.externalForce.uv;r>=0&&(g.enableVertexAttribArray(r),g.vertexAttribPointer(r,3,g.FLOAT,!1,20,0)),i>=0&&(g.enableVertexAttribArray(i),g.vertexAttribPointer(i,2,g.FLOAT,!1,20,12));let a=G.diffX/2*ce,o=G.diffY/2*ce,s=Math.min(.45,y*z),c=Math.min(.45,y*B),l=Math.min(Math.max(G.coordsX,-1+s+z*2),1-s-z*2),u=Math.min(Math.max(G.coordsY,-1+c+B*2),1-c-B*2);g.uniform2f(A.externalForce.px,z,B),g.uniform2f(A.externalForce.force,a,o),g.uniform2f(A.externalForce.center,l,u),g.uniform2f(A.externalForce.scale,y,y),g.drawArrays(g.TRIANGLES,0,6),i>=0&&g.disableVertexAttribArray(i),g.disable(g.BLEND);let d=H;if(le){g.useProgram(T),q(A.viscous.position),g.uniform2f(A.viscous.boundarySpace,t,n),g.uniform2f(A.viscous.px,z,B),g.uniform1f(A.viscous.v,ue),g.uniform1f(A.viscous.dt,b),J(0,H.texture,A.viscous.velocity);let e=U;for(let t=0;t<de;t++){let n=t%2==0?U:Ee;e=t%2==0?Ee:U,Y(e),J(1,n.texture,A.viscous.velocityNew),g.drawArrays(g.TRIANGLES,0,6)}d=e}Y(De),g.useProgram(E),q(A.divergence.position),g.uniform2f(A.divergence.boundarySpace,t,n),g.uniform2f(A.divergence.px,z,B),g.uniform1f(A.divergence.dt,b),J(0,d.texture,A.divergence.velocity),g.drawArrays(g.TRIANGLES,0,6),g.useProgram(D),q(A.poisson.position),g.uniform2f(A.poisson.boundarySpace,t,n),g.uniform2f(A.poisson.px,z,B),J(0,De.texture,A.poisson.divergence);let f=W;for(let e=0;e<fe;e++){let t=e%2==0?W:Oe;f=e%2==0?Oe:W,Y(f),J(1,t.texture,A.poisson.pressure),g.drawArrays(g.TRIANGLES,0,6)}Y(V),g.useProgram(O),q(A.pressure.position),g.uniform2f(A.pressure.boundarySpace,t,n),g.uniform2f(A.pressure.px,z,B),g.uniform1f(A.pressure.dt,b),J(0,f.texture,A.pressure.pressure),J(1,d.texture,A.pressure.velocity),g.drawArrays(g.TRIANGLES,0,6),Y(null),g.clearColor(0,0,0,0),g.clear(g.COLOR_BUFFER_BIT),g.enable(g.BLEND),g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA),g.useProgram(k),q(A.color.position),g.uniform2f(A.color.boundarySpace,0,0),g.uniform4f(A.color.bgColor,0,0,0,0),J(0,V.texture,A.color.velocity),J(1,we,A.color.palette),g.drawArrays(g.TRIANGLES,0,6),X=requestAnimationFrame(Ue)}function We(){return!document.hidden&&!Z&&!m.matches&&!h.matches&&!ze}function Ge(){g&&(Y(null),g.clearColor(0,0,0,0),g.clear(g.COLOR_BUFFER_BIT))}function Q(){Re=!1,X!==null&&(cancelAnimationFrame(X),X=null)}function Ke(){We()&&(Re=!0,He=0,Ve=0,K.lastTime=performance.now(),X===null&&(X=requestAnimationFrame(Ue)))}let $=document.getElementById(`liquid-wave-toggle`);$&&($.hidden=!1,$.textContent=`Pause background`,$.addEventListener(`click`,()=>{Z=!Z,Z?(Q(),$.textContent=`Play background`):($.textContent=`Pause background`,Ke())}));function qe(){m.matches||h.matches?(Q(),Ge(),$&&($.hidden=!0)):($&&($.hidden=!1,$.textContent=Z?`Play background`:`Pause background`),Ke())}typeof m.addEventListener==`function`&&m.addEventListener(`change`,qe),typeof h.addEventListener==`function`&&h.addEventListener(`change`,qe),f.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),ze=!0,Q()}),f.addEventListener(`webglcontextrestored`,()=>{ze=!1,Ke()}),document.addEventListener(`visibilitychange`,()=>{document.hidden?Q():Ke()}),X=requestAnimationFrame(Ue)}var y=window;typeof y.requestIdleCallback==`function`?y.requestIdleCallback(()=>ce(),{timeout:1500}):window.addEventListener(`load`,()=>ce());