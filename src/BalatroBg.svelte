<script lang="ts">
    let {
        fps = 60,
        blur = 0,
        crt = false,
        crtCurve = false,
        crtOverBlur = true,
        crtScanlines = 1,
        crtMask = 1,
        crtBloom = 1,
        crtNoise = 1,
        crtVignette = 1,
        crtCurveAmount = 1,
        unifiedCrt = false,
    }: {
        fps?: number;
        blur?: number;
        crt?: boolean;
        crtCurve?: boolean;
        crtOverBlur?: boolean;
        crtScanlines?: number;
        crtMask?: number;
        crtBloom?: number;
        crtNoise?: number;
        crtVignette?: number;
        crtCurveAmount?: number;
        unifiedCrt?: boolean;
    } = $props();

    let canvas: HTMLCanvasElement | undefined = $state();
    let redraw: (() => void) | null = null;

    let cfg = {
        blur: 0,
        crt: false,
        crtCurve: false,
        crtOverBlur: true,
        scanlines: 1,
        mask: 1,
        bloom: 1,
        noise: 1,
        vignette: 1,
        curveAmount: 1,
        unifiedCrt: false,
    };

    $effect(() => {
        cfg.blur = blur;
        cfg.crt = crt;
        cfg.crtCurve = crt && crtCurve;
        cfg.crtOverBlur = crtOverBlur;
        cfg.scanlines = crtScanlines;
        cfg.mask = crtMask;
        cfg.bloom = crtBloom;
        cfg.noise = crtNoise;
        cfg.vignette = crtVignette;
        cfg.curveAmount = crtCurveAmount;
        cfg.unifiedCrt = unifiedCrt;
        redraw?.();
    });

    const VERT = `
        attribute vec2 a_pos;
        varying vec2 v_uv;
        void main() {
            v_uv = a_pos * 0.5 + 0.5;
            gl_Position = vec4(a_pos, 0.0, 1.0);
        }
    `;

    const FRAG_BALATRO = `
        precision highp float;
        uniform vec2 iResolution;
        uniform float iTime;

        #define SPIN_ROTATION -2.0
        #define SPIN_SPEED 7.0
        #define OFFSET vec2(0.0)
        #define COLOUR_1 vec4(0.871, 0.267, 0.231, 1.0)
        #define COLOUR_2 vec4(0.0, 0.42, 0.706, 1.0)
        #define COLOUR_3 vec4(0.086, 0.137, 0.145, 1.0)
        #define CONTRAST 3.5
        #define LIGTHING 0.4
        #define SPIN_AMOUNT 0.25
        #define PIXEL_FILTER 745.0
        #define SPIN_EASE 1.0
        #define PI 3.14159265359
        #define IS_ROTATE false

        vec4 effect(vec2 screenSize, vec2 screen_coords) {
            float pixel_size = length(screenSize.xy) / PIXEL_FILTER;
            vec2 uv = (floor(screen_coords.xy * (1.0 / pixel_size)) * pixel_size - 0.5 * screenSize.xy) / length(screenSize.xy) - OFFSET;
            float uv_len = length(uv);

            float speed = (SPIN_ROTATION * SPIN_EASE * 0.2);
            if (IS_ROTATE) {
                speed = iTime * speed;
            }
            speed += 302.2;
            float new_pixel_angle = atan(uv.y, uv.x) + speed - SPIN_EASE * 20.0 * (1.0 * SPIN_AMOUNT * uv_len + (1.0 - 1.0 * SPIN_AMOUNT));
            vec2 mid = (screenSize.xy / length(screenSize.xy)) / 2.0;
            uv = (vec2((uv_len * cos(new_pixel_angle) + mid.x), (uv_len * sin(new_pixel_angle) + mid.y)) - mid);

            uv *= 30.0;
            speed = iTime * (SPIN_SPEED);
            vec2 uv2 = vec2(uv.x + uv.y);

            for (int i = 0; i < 5; i++) {
                uv2 += sin(max(uv.x, uv.y)) + uv;
                uv += 0.5 * vec2(cos(5.1123314 + 0.353 * uv2.y + speed * 0.131121), sin(uv2.x - 0.113 * speed));
                uv -= 1.0 * cos(uv.x + uv.y) - 1.0 * sin(uv.x * 0.711 - uv.y);
            }

            float contrast_mod = (0.25 * CONTRAST + 0.5 * SPIN_AMOUNT + 1.2);
            float paint_res = min(2.0, max(0.0, length(uv) * (0.035) * contrast_mod));
            float c1p = max(0.0, 1.0 - contrast_mod * abs(1.0 - paint_res));
            float c2p = max(0.0, 1.0 - contrast_mod * abs(paint_res));
            float c3p = 1.0 - min(1.0, c1p + c2p);
            float light = (LIGTHING - 0.2) * max(c1p * 5.0 - 4.0, 0.0) + LIGTHING * max(c2p * 5.0 - 4.0, 0.0);
            return (0.3 / CONTRAST) * COLOUR_1 + (1.0 - 0.3 / CONTRAST) * (COLOUR_1 * c1p + COLOUR_2 * c2p + vec4(c3p * COLOUR_3.rgb, c3p * COLOUR_1.a)) + light;
        }

        void main() {
            gl_FragColor = effect(iResolution.xy, gl_FragCoord.xy);
        }
    `;

    const FRAG_BLUR = `
        precision highp float;
        uniform sampler2D uTex;
        uniform vec2 uDir;
        varying vec2 v_uv;

        void main() {
            vec4 sum = texture2D(uTex, v_uv) * 0.227027;
            sum += texture2D(uTex, v_uv + uDir * 1.0) * 0.1945946;
            sum += texture2D(uTex, v_uv - uDir * 1.0) * 0.1945946;
            sum += texture2D(uTex, v_uv + uDir * 2.0) * 0.1216216;
            sum += texture2D(uTex, v_uv - uDir * 2.0) * 0.1216216;
            sum += texture2D(uTex, v_uv + uDir * 3.0) * 0.054054;
            sum += texture2D(uTex, v_uv - uDir * 3.0) * 0.054054;
            sum += texture2D(uTex, v_uv + uDir * 4.0) * 0.016216;
            sum += texture2D(uTex, v_uv - uDir * 4.0) * 0.016216;
            gl_FragColor = sum;
        }
    `;

    const FRAG_CRT = `
        precision highp float;
        uniform sampler2D uTex;
        uniform vec2 iResolution;
        uniform float iTime;
        uniform float uCrtCurve;
        uniform float uScanlines;
        uniform float uMask;
        uniform float uBloom;
        uniform float uNoise;
        uniform float uVignette;
        uniform float uCurveAmount;
        uniform float uSkipMask;
        varying vec2 v_uv;

        #define PI 3.14159265359

        void main() {
            vec2 uv = v_uv;
            vec2 sampleUv = uv;
            float aspect = iResolution.x / max(1.0, iResolution.y);

            if (uCrtCurve >= 0.5) {
                vec2 centered = uv * 2.0 - 1.0;
                float ca = max(0.0, uCurveAmount);
                vec2 k = vec2(1.0 / 3.2, 1.0 / 2.8) * sqrt(ca);
                vec2 bend = abs(centered.yx) * k;
                vec2 curved = centered + centered * (bend * bend);
                curved /= vec2(1.0 + k.x * k.x, 1.0 + k.y * k.y);
                sampleUv = curved * 0.5 + 0.5;
            }

            vec2 fromCenter = sampleUv - 0.5;
            float r2 = dot(fromCenter, fromCenter);
            float caStrength = uCrtCurve >= 0.5 ? (0.002 + 0.015 * r2 * uCurveAmount) : (0.001 + 0.004 * r2);
            vec2 caOffset = fromCenter * caStrength;

            vec3 base = texture2D(uTex, sampleUv).rgb;
            float r = texture2D(uTex, clamp(sampleUv + caOffset, 0.0, 1.0)).r;
            float b = texture2D(uTex, clamp(sampleUv - caOffset, 0.0, 1.0)).b;
            vec3 col = vec3(r, base.g, b);

            if (uBloom > 0.0) {
                vec2 bloomStep = vec2(0.012);
                vec3 halo = (
                    texture2D(uTex, clamp(sampleUv + vec2(bloomStep.x, bloomStep.y), 0.0, 1.0)).rgb +
                    texture2D(uTex, clamp(sampleUv + vec2(-bloomStep.x, bloomStep.y), 0.0, 1.0)).rgb +
                    texture2D(uTex, clamp(sampleUv + vec2(bloomStep.x, -bloomStep.y), 0.0, 1.0)).rgb +
                    texture2D(uTex, clamp(sampleUv + vec2(-bloomStep.x, -bloomStep.y), 0.0, 1.0)).rgb
                ) * 0.25;
                col += (max(col - 0.35, 0.0) * 0.65 + max(halo - 0.25, 0.0) * 0.55) * uBloom;
            }

            if (uSkipMask < 0.5) {
                vec2 crtCoord = sampleUv * vec2(360.0 * aspect, 240.0);

                float scanAmp = clamp(0.22 * uScanlines, 0.0, 0.45);
                float scanline = (1.0 - scanAmp) + scanAmp * sin(crtCoord.y * PI * 2.0);
                float hum = 1.0 + 0.05 * uNoise * sin(sampleUv.y * 8.0 - iTime * 1.6) * sin(sampleUv.y * 42.0 + iTime * 5.0);

                float triad = fract(crtCoord.x);
                float maskAmp = clamp(0.28 * uMask, 0.0, 0.48);
                float maskBase = 1.0 - maskAmp;
                vec3 mask = vec3(
                    maskBase + maskAmp * cos((triad - 0.16) * PI * 2.0),
                    maskBase + maskAmp * cos((triad - 0.50) * PI * 2.0),
                    maskBase + maskAmp * cos((triad - 0.84) * PI * 2.0)
                );
                float cellAmp = clamp(0.12 * uMask, 0.0, 0.25);
                float cellY = (1.0 - cellAmp) + cellAmp * cos(fract(crtCoord.y) * PI * 2.0);
                float boost = 1.0 + 0.12 * uMask + 0.06 * uScanlines;
                col *= scanline * hum * mask * cellY * boost;

                if (uNoise > 0.0) {
                    float noise = fract(sin(dot(gl_FragCoord.xy + fract(iTime) * 137.0, vec2(12.9898, 78.233))) * 43758.5453);
                    col += (noise - 0.5) * 0.035 * uNoise;
                }
            }

            float vigBase = uCrtCurve >= 0.5 ? 1.15 : 0.75;
            float vig = clamp(1.0 - r2 * vigBase * uVignette, 0.0, 1.0);
            vig = pow(vig, uCrtCurve >= 0.5 ? 1.25 : 1.1);
            col *= vig;

            gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }
    `;

    type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };

    function buildProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string) {
        const compile = (type: number, src: string) => {
            const s = gl.createShader(type);
            if (!s) return null;
            gl.shaderSource(s, src);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
                gl.deleteShader(s);
                return null;
            }
            return s;
        };
        const vs = compile(gl.VERTEX_SHADER, vsSrc);
        const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
        if (!vs || !fs) {
            if (vs) gl.deleteShader(vs);
            if (fs) gl.deleteShader(fs);
            return null;
        }
        const prog = gl.createProgram();
        if (!prog) {
            gl.deleteShader(vs);
            gl.deleteShader(fs);
            return null;
        }
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.bindAttribLocation(prog, 0, "a_pos");
        gl.linkProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            gl.deleteProgram(prog);
            return null;
        }
        return prog;
    }

    function makeTarget(gl: WebGLRenderingContext, w: number, h: number): Target | null {
        const tex = gl.createTexture();
        const fbo = gl.createFramebuffer();
        if (!tex || !fbo) {
            if (tex) gl.deleteTexture(tex);
            if (fbo) gl.deleteFramebuffer(fbo);
            return null;
        }
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return { tex, fbo, w, h };
    }

    function freeTarget(gl: WebGLRenderingContext, target: Target | null) {
        if (!target) return null;
        gl.deleteTexture(target.tex);
        gl.deleteFramebuffer(target.fbo);
        return null;
    }

    $effect(() => {
        if (!canvas) return;
        const gl = canvas.getContext("webgl", {
            alpha: false,
            antialias: false,
            depth: false,
            stencil: false,
            preserveDrawingBuffer: false,
            powerPreference: "low-power",
        });
        if (!gl) return;

        const progBalatro = buildProgram(gl, VERT, FRAG_BALATRO);
        if (!progBalatro) return;

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        const uBalRes = gl.getUniformLocation(progBalatro, "iResolution");
        const uBalTime = gl.getUniformLocation(progBalatro, "iTime");

        let progBlur: WebGLProgram | null = null;
        let uBlurTex: WebGLUniformLocation | null = null;
        let uBlurDir: WebGLUniformLocation | null = null;

        let progCrt: WebGLProgram | null = null;
        let uCrtTex: WebGLUniformLocation | null = null;
        let uCrtRes: WebGLUniformLocation | null = null;
        let uCrtTime: WebGLUniformLocation | null = null;
        let uCrtCurve: WebGLUniformLocation | null = null;
        let uScanlines: WebGLUniformLocation | null = null;
        let uMask: WebGLUniformLocation | null = null;
        let uBloom: WebGLUniformLocation | null = null;
        let uNoise: WebGLUniformLocation | null = null;
        let uVignette: WebGLUniformLocation | null = null;
        let uCurveAmount: WebGLUniformLocation | null = null;
        let uSkipMask: WebGLUniformLocation | null = null;

        let targetA: Target | null = null;
        let targetB: Target | null = null;
        let viewW = 1;
        let viewH = 1;

        const ensureCrtProgram = () => {
            if (progCrt) return true;
            progCrt = buildProgram(gl, VERT, FRAG_CRT);
            if (!progCrt) return false;
            uCrtTex = gl.getUniformLocation(progCrt, "uTex");
            uCrtRes = gl.getUniformLocation(progCrt, "iResolution");
            uCrtTime = gl.getUniformLocation(progCrt, "iTime");
            uCrtCurve = gl.getUniformLocation(progCrt, "uCrtCurve");
            uScanlines = gl.getUniformLocation(progCrt, "uScanlines");
            uMask = gl.getUniformLocation(progCrt, "uMask");
            uBloom = gl.getUniformLocation(progCrt, "uBloom");
            uNoise = gl.getUniformLocation(progCrt, "uNoise");
            uVignette = gl.getUniformLocation(progCrt, "uVignette");
            uCurveAmount = gl.getUniformLocation(progCrt, "uCurveAmount");
            uSkipMask = gl.getUniformLocation(progCrt, "uSkipMask");
            return true;
        };

        const ensureBlurProgram = () => {
            if (progBlur) return true;
            progBlur = buildProgram(gl, VERT, FRAG_BLUR);
            if (!progBlur) return false;
            uBlurTex = gl.getUniformLocation(progBlur, "uTex");
            uBlurDir = gl.getUniformLocation(progBlur, "uDir");
            return true;
        };

        const syncCanvasSize = () => {
            if (!canvas) return;
            viewW = Math.max(1, window.innerWidth);
            viewH = Math.max(1, window.innerHeight);
            // Balatro itself is block-quantized (PIXEL_FILTER 745), so 1x CSS resolution is identical;
            // CRT mode uses up to 1.5x DPR for crisp scanlines and phosphor mask without 4K fillrate cost.
            const screenScale = cfg.crt ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;
            const w = Math.max(1, Math.floor(viewW * screenScale));
            const h = Math.max(1, Math.floor(viewH * screenScale));
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
            }
        };

        const syncTargets = () => {
            if (!cfg.crt) {
                targetA = freeTarget(gl, targetA);
                targetB = freeTarget(gl, targetB);
                return;
            }
            const needBlur = cfg.crtOverBlur && cfg.blur > 0;
            const fboScale = needBlur && cfg.blur > 8 ? 0.5 : 1;
            const fw = Math.max(1, Math.floor(viewW * fboScale));
            const fh = Math.max(1, Math.floor(viewH * fboScale));

            if (!targetA || targetA.w !== fw || targetA.h !== fh) {
                targetA = freeTarget(gl, targetA);
                targetA = makeTarget(gl, fw, fh);
            }
            if (needBlur) {
                if (!targetB || targetB.w !== fw || targetB.h !== fh) {
                    targetB = freeTarget(gl, targetB);
                    targetB = makeTarget(gl, fw, fh);
                }
            } else {
                targetB = freeTarget(gl, targetB);
            }
        };

        syncCanvasSize();
        window.addEventListener("resize", syncCanvasSize);

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let elapsed = 0;
        let lastNow = performance.now();
        let lastDraw = 0;
        let raf = 0;

        const draw = (now: number) => {
            if (document.hidden) {
                raf = 0;
                return;
            }
            const minDelta = 1000 / Math.max(1, fps);
            if ((lastDraw === 0 || now - lastDraw >= minDelta) && canvas) {
                elapsed += (now - lastNow) / 1000;
                lastNow = now;
                lastDraw = now;

                syncCanvasSize();
                syncTargets();

                const w = canvas.width;
                const h = canvas.height;
                const t = reduced ? 0 : elapsed;

                if (!cfg.crt || !targetA || !ensureCrtProgram()) {
                    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                    gl.viewport(0, 0, w, h);
                    gl.useProgram(progBalatro);
                    gl.uniform2f(uBalRes, w, h);
                    gl.uniform1f(uBalTime, t);
                    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                } else {
                    const fw = targetA.w;
                    const fh = targetA.h;

                    // Pass 1: Render Balatro shader at offscreen FBO resolution
                    gl.bindFramebuffer(gl.FRAMEBUFFER, targetA.fbo);
                    gl.viewport(0, 0, fw, fh);
                    gl.useProgram(progBalatro);
                    gl.uniform2f(uBalRes, fw, fh);
                    gl.uniform1f(uBalTime, t);
                    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

                    // Pass 2: Optional separable blur underneath CRT
                    if (cfg.crtOverBlur && cfg.blur > 0 && targetB && ensureBlurProgram()) {
                        const fboScale = fw / viewW;
                        const passes = cfg.blur > 16 ? 2 : 1;
                        const stepPx = (cfg.blur * fboScale) / (4.0 * passes);
                        gl.useProgram(progBlur);
                        gl.activeTexture(gl.TEXTURE0);
                        gl.uniform1i(uBlurTex, 0);

                        for (let p = 0; p < passes; p++) {
                            gl.bindFramebuffer(gl.FRAMEBUFFER, targetB.fbo);
                            gl.bindTexture(gl.TEXTURE_2D, targetA.tex);
                            gl.uniform2f(uBlurDir, stepPx / fw, 0);
                            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

                            gl.bindFramebuffer(gl.FRAMEBUFFER, targetA.fbo);
                            gl.bindTexture(gl.TEXTURE_2D, targetB.tex);
                            gl.uniform2f(uBlurDir, 0, stepPx / fh);
                            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                        }
                    }

                    // Pass 3: CRT post-process to screen
                    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                    gl.viewport(0, 0, w, h);
                    gl.useProgram(progCrt);
                    gl.activeTexture(gl.TEXTURE0);
                    gl.bindTexture(gl.TEXTURE_2D, targetA.tex);
                    gl.uniform1i(uCrtTex, 0);
                    gl.uniform2f(uCrtRes, w, h);
                    gl.uniform1f(uCrtTime, t);
                    gl.uniform1f(uCrtCurve, cfg.crtCurve ? 1 : 0);
                    gl.uniform1f(uScanlines, cfg.scanlines);
                    gl.uniform1f(uMask, cfg.mask);
                    gl.uniform1f(uBloom, cfg.bloom);
                    gl.uniform1f(uNoise, cfg.noise);
                    gl.uniform1f(uVignette, cfg.vignette);
                    gl.uniform1f(uCurveAmount, cfg.curveAmount);
                    gl.uniform1f(uSkipMask, cfg.unifiedCrt ? 1 : 0);
                    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                }
            }
            if (!reduced) raf = requestAnimationFrame(draw);
        };

        const onVisibility = () => {
            if (document.hidden) {
                cancelAnimationFrame(raf);
                raf = 0;
            } else if (!reduced && raf === 0) {
                lastNow = performance.now();
                lastDraw = 0;
                raf = requestAnimationFrame(draw);
            }
        };

        document.addEventListener("visibilitychange", onVisibility);
        redraw = () => {
            if (reduced && !document.hidden && raf === 0) {
                lastDraw = 0;
                raf = requestAnimationFrame(draw);
            }
        };
        raf = requestAnimationFrame(draw);

        return () => {
            redraw = null;
            cancelAnimationFrame(raf);
            document.removeEventListener("visibilitychange", onVisibility);
            window.removeEventListener("resize", syncCanvasSize);
            targetA = freeTarget(gl, targetA);
            targetB = freeTarget(gl, targetB);
            gl.deleteBuffer(buf);
            gl.deleteProgram(progBalatro);
            if (progBlur) gl.deleteProgram(progBlur);
            if (progCrt) gl.deleteProgram(progCrt);
        };
    });

    const cssBlur = $derived(blur > 0 && !(crt && crtOverBlur));
</script>

<canvas
    bind:this={canvas}
    class="balatro"
    style:filter={cssBlur ? `blur(${blur}px)` : null}
    style:scale={cssBlur ? "1.06" : null}
    aria-hidden="true"
></canvas>

<style>
    .balatro {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
        pointer-events: none;
    }
</style>
