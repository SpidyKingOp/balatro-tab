<script lang="ts">
    let { intro = true }: { intro?: boolean } = $props();

    let cardEl: HTMLDivElement | undefined = $state();
    let shadowEl: HTMLDivElement | undefined = $state();
    let dragging = $state(false);
    let hovered = $state(false);

    // Position & rotation spring state (updated inside rAF with zero Svelte reactivity overhead)
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    let rotX = 0;
    let rotY = 0;
    let rotZ = 0;
    let vRotX = 0;
    let vRotY = 0;
    let vRotZ = 0;
    let scale = 1;
    let vScale = 0;

    let pointerStartX = 0;
    let pointerStartY = 0;
    let grabOffsetX = 0;
    let grabOffsetY = 0;
    let grabLocalX = 0;
    let grabLocalY = 0;
    let targetX = 0;
    let targetY = 0;
    let hoverTiltX = 0;
    let hoverTiltY = 0;

    function clamp(v: number, min: number, max: number) {
        return v < min ? min : v > max ? max : v;
    }

    function onPointerDown(e: PointerEvent) {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        e.preventDefault();
        cardEl?.setPointerCapture(e.pointerId);
        dragging = true;
        pointerStartX = e.clientX;
        pointerStartY = e.clientY;
        grabOffsetX = x;
        grabOffsetY = y;
        targetX = x;
        targetY = y;

        if (cardEl) {
            const rect = cardEl.getBoundingClientRect();
            grabLocalX = clamp((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5, -0.5, 0.5);
            grabLocalY = clamp((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5, -0.5, 0.5);
        }
        vScale += 0.7;
    }

    function onPointerMove(e: PointerEvent) {
        if (!cardEl) return;
        if (dragging) {
            const dx = grabOffsetX + (e.clientX - pointerStartX);
            const dy = grabOffsetY + (e.clientY - pointerStartY);
            const dist = Math.hypot(dx, dy);
            const resist = 1 / (1 + dist * 0.0002);
            targetX = dx * resist;
            targetY = dy * resist;
        }
        const rect = cardEl.getBoundingClientRect();
        const nx = clamp((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5, -0.5, 0.5);
        const ny = clamp((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5, -0.5, 0.5);
        hoverTiltY = nx * 20;
        hoverTiltX = -ny * 20;
    }

    function release(e: PointerEvent) {
        if (!dragging) return;
        dragging = false;
        vScale -= 0.5;
        if (cardEl?.hasPointerCapture(e.pointerId)) {
            cardEl.releasePointerCapture(e.pointerId);
        }
    }

    $effect(() => {
        if (!cardEl) return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let raf = 0;
        let last = performance.now();
        let lastPaint = 0;
        let elapsed = 0;

        const step = (now: number) => {
            if (document.hidden) {
                raf = 0;
                return;
            }
            const settling =
                dragging ||
                hovered ||
                x !== 0 ||
                y !== 0 ||
                vx !== 0 ||
                vy !== 0 ||
                Math.abs(vRotZ) > 0.05 ||
                Math.abs(vScale) > 0.005;

            if (!settling && !reduced && lastPaint !== 0 && now - lastPaint < 32) {
                raf = requestAnimationFrame(step);
                return;
            }

            const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
            last = now;
            lastPaint = now;
            elapsed += dt;

            if (dragging) {
                const prevX = x;
                const prevY = y;
                const follow = 1 - Math.exp(-26 * dt);
                x += (targetX - x) * follow;
                y += (targetY - y) * follow;
                const instVx = (x - prevX) / dt;
                const instVy = (y - prevY) / dt;
                vx = vx * 0.55 + instVx * 0.45;
                vy = vy * 0.55 + instVy * 0.45;
            } else if (x !== 0 || y !== 0 || vx !== 0 || vy !== 0) {
                const stiffness = 260;
                const damping = 16.5;
                const ax = -stiffness * x - damping * vx;
                const ay = -stiffness * y - damping * vy;
                vx += ax * dt;
                vy += ay * dt;
                x += vx * dt;
                y += vy * dt;

                if (Math.abs(x) < 0.05 && Math.abs(y) < 0.05 && Math.abs(vx) < 0.15 && Math.abs(vy) < 0.15) {
                    x = 0;
                    y = 0;
                    vx = 0;
                    vy = 0;
                }
            }

            const idleY = reduced || dragging ? 0 : Math.sin(elapsed * 1.6) * 4;
            const idleRotZ = reduced ? 0 : Math.sin(elapsed * 1.05) * 2.2;
            const idleRotX = reduced ? 0 : Math.cos(elapsed * 1.25) * 3.0;
            const idleRotY = reduced ? 0 : Math.sin(elapsed * 0.85) * 3.5;

            const torque = dragging ? (grabLocalY * -vx + grabLocalX * vy) * 0.014 : 0;
            const velRotZ = clamp(vx * 0.014 + torque, -18, 18);
            const velRotY = clamp(vx * 0.009, -14, 14);
            const velRotX = clamp(-vy * 0.009, -14, 14);

            const goalRotZ = idleRotZ + velRotZ;
            const goalRotX = (hovered || dragging ? hoverTiltX : idleRotX) + velRotX;
            const goalRotY = (hovered || dragging ? hoverTiltY : idleRotY) + velRotY;
            const goalScale = dragging ? 1.09 : hovered ? 1.05 : 1;

            const rStiff = 320;
            const rDamp = 18;
            vRotZ += ((goalRotZ - rotZ) * rStiff - rDamp * vRotZ) * dt;
            vRotX += ((goalRotX - rotX) * rStiff - rDamp * vRotX) * dt;
            vRotY += ((goalRotY - rotY) * rStiff - rDamp * vRotY) * dt;
            rotZ += vRotZ * dt;
            rotX += vRotX * dt;
            rotY += vRotY * dt;

            const sStiff = 400;
            const sDamp = 20;
            vScale += ((goalScale - scale) * sStiff - sDamp * vScale) * dt;
            scale += vScale * dt;

            const lift = dragging ? 28 : hovered ? 14 : 8;
            const shX = clamp(-rotY * 0.55 + 6, -20, 24);
            const shY = clamp(rotX * 0.45 + lift, 6, 38);

            if (cardEl) {
                cardEl.style.transform = `translate3d(${x.toFixed(2)}px, ${(y + idleY).toFixed(2)}px, 0) perspective(700px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
            }
            if (shadowEl) {
                shadowEl.style.transform = `translate3d(${(x + shX).toFixed(1)}px, ${(y + idleY + shY).toFixed(1)}px, 0) rotateZ(${rotZ.toFixed(2)}deg) scale(${(scale * (dragging ? 1.04 : 0.98)).toFixed(4)})`;
                shadowEl.style.opacity = dragging ? "0.42" : hovered ? "0.52" : "0.55";
            }

            if (!reduced || settling) {
                raf = requestAnimationFrame(step);
            } else {
                raf = 0;
            }
        };

        const onVis = () => {
            if (document.hidden) {
                cancelAnimationFrame(raf);
                raf = 0;
            } else if (raf === 0) {
                last = performance.now();
                lastPaint = 0;
                raf = requestAnimationFrame(step);
            }
        };

        document.addEventListener("visibilitychange", onVis);
        raf = requestAnimationFrame(step);

        return () => {
            cancelAnimationFrame(raf);
            document.removeEventListener("visibilitychange", onVis);
        };
    });
</script>

<div class={["card-anchor", intro && "intro", dragging && "dragging"]}>
    <img class="balatro-logo" src="/balatro-logo.png" alt="Balatro" draggable="false" decoding="async" />
    <div bind:this={shadowEl} class="card-shadow" aria-hidden="true"></div>
    <div
        bind:this={cardEl}
        class={["balatro-card", dragging && "dragging"]}
        role="img"
        aria-label="Draggable Ace of Spades card"
        onpointerdown={onPointerDown}
        onpointermove={onPointerMove}
        onpointerup={release}
        onpointercancel={release}
        onpointerenter={() => (hovered = true)}
        onpointerleave={() => {
            hovered = false;
            hoverTiltX = 0;
            hoverTiltY = 0;
        }}
    >
        <img src="/balatro-ace.png" alt="" draggable="false" decoding="async" />
    </div>
</div>

<style>
    .card-anchor {
        position: relative;
        z-index: 1;
        width: min(92vw, 600px);
        height: 372px;
        flex-shrink: 0;
        pointer-events: none;
        contain: layout style;
    }

    .balatro-logo {
        position: relative;
        z-index: 1;
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
        image-rendering: pixelated;
        pointer-events: none;
        filter: drop-shadow(0 8px 18px rgb(0 0 0 / 0.55));
    }

    .card-shadow {
        position: absolute;
        left: 50%;
        top: 50%;
        z-index: 1;
        width: 108px;
        height: 144px;
        margin-left: -54px;
        margin-top: -72px;
        border-radius: 10px;
        background: rgb(0 0 0 / 0.85);
        filter: blur(12px);
        pointer-events: none;
        will-change: transform, opacity;
    }

    .balatro-card {
        position: absolute;
        left: 50%;
        top: 50%;
        z-index: 2;
        width: 108px;
        height: 144px;
        margin-left: -54px;
        margin-top: -72px;
        border-radius: 8px;
        pointer-events: auto;
        cursor: grab;
        user-select: none;
        touch-action: none;
        will-change: transform;
        transform-style: preserve-3d;
    }

    .balatro-card.dragging {
        cursor: grabbing;
    }

    .card-anchor.intro .balatro-logo {
        animation: balatroLogoIn calc(0.48s * var(--motion, 1)) cubic-bezier(0.22, 1.28, 0.36, 1) both;
    }

    .card-anchor.intro .balatro-card,
    .card-anchor.intro .card-shadow {
        animation: balatroCardIn calc(0.52s * var(--motion, 1)) cubic-bezier(0.22, 1.28, 0.36, 1) calc(0.08s * var(--motion, 1)) both;
    }

    @keyframes balatroLogoIn {
        from {
            opacity: 0;
            transform: translateY(-10px) scale(0.86);
        }
        to {
            opacity: 1;
            transform: none;
        }
    }

    @keyframes balatroCardIn {
        from {
            opacity: 0;
            scale: 0.72;
        }
        to {
            opacity: 1;
            scale: 1;
        }
    }

    .balatro-card img {
        display: block;
        width: 100%;
        height: 100%;
        image-rendering: pixelated;
        pointer-events: none;
    }

    @media (max-width: 720px) {
        .card-anchor {
            width: min(92vw, 400px);
            height: 248px;
        }
        .card-shadow,
        .balatro-card {
            width: 72px;
            height: 96px;
            margin-left: -36px;
            margin-top: -48px;
        }
    }
</style>
