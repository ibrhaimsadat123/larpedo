"use client";

import { useEffect, useRef } from "react";

// A full-screen canvas behind the page: drifting specks, bubbles, sonar
// ripples, your dive lamp and the torpedo.
export default function Ocean({ still }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const lamp = { x: -999, y: -999 };
    const torpedo = { x: -100, y: 0, angle: 0, mode: "off", time: 0 };
    let bubbles = [];
    let rings = [];
    let specks = [];
    let width, height, frame;

    const random = (min, max) => min + Math.random() * (max - min);

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      specks = Array.from({ length: Math.min(140, (width * height) / 9000) }, () => ({
        x: random(0, width),
        y: random(0, height),
        size: random(0.6, 2.4),
      }));
      if (still) draw();
    }

    // Where the pufferfish is on screen right now.
    function target() {
      const box = document.getElementById("target")?.getBoundingClientRect();
      if (!box) return { x: width / 2, y: height / 2, r: 100 };
      return { x: box.x + box.width / 2, y: box.y + box.height / 2, r: box.width / 2 };
    }

    function burst(x, y, count, speed) {
      for (let i = 0; i < count; i++) {
        bubbles.push({
          x,
          y,
          vx: random(-speed, speed),
          vy: random(-speed, speed),
          size: random(2, 7),
          life: random(40, 90),
        });
      }
    }

    function onOcean({ detail }) {
      if (still) return;
      const goal = target();
      if (detail.type === "ping") {
        rings.push({ x: detail.x ?? goal.x, y: detail.y ?? goal.y, r: 8 });
      }
      if (detail.type === "launch") {
        Object.assign(torpedo, { x: -80, y: height * 0.8, angle: -0.4, mode: "hunt", time: 0 });
      }
      if (detail.type === "hit") {
        torpedo.mode = "strike";
      }
      if (detail.type === "miss" && torpedo.mode !== "off") {
        torpedo.mode = "miss";
      }
    }

    function moveTorpedo() {
      const t = torpedo;
      if (t.mode === "off") return;
      const goal = target();
      t.time += 1;
      let aim = { x: goal.x, y: goal.y };
      if (t.mode === "hunt") {
        // circle the fish until the answer comes back
        const spin = t.time / 30;
        aim.x += Math.cos(spin) * (goal.r + 40);
        aim.y += Math.sin(spin) * (goal.r + 10);
      }
      if (t.mode === "miss") aim = { x: width + 300, y: height + 200 };

      const wanted = Math.atan2(aim.y - t.y, aim.x - t.x);
      const turn = Math.atan2(Math.sin(wanted - t.angle), Math.cos(wanted - t.angle));
      t.angle += turn * (t.mode === "strike" ? 0.4 : 0.1);
      const speed = t.mode === "strike" ? 18 : 9;
      t.x += Math.cos(t.angle) * speed;
      t.y += Math.sin(t.angle) * speed;
      burst(t.x - Math.cos(t.angle) * 44, t.y - Math.sin(t.angle) * 44, 1, 0.6);

      if (t.mode === "strike" && Math.hypot(goal.x - t.x, goal.y - t.y) < 30) {
        t.mode = "off";
        burst(goal.x, goal.y, 110, 15);
        rings.push({ x: goal.x, y: goal.y, r: 20 }, { x: goal.x, y: goal.y, r: 60 });
        document.body.classList.add("boom");
        setTimeout(() => document.body.classList.remove("boom"), 900);
      }
      if (t.mode === "miss" && t.x > width + 100) t.mode = "off";
    }

    function drawTorpedo() {
      if (torpedo.mode === "off") return;
      ctx.save();
      ctx.translate(torpedo.x, torpedo.y);
      ctx.rotate(torpedo.angle);
      const part = (color, path) => {
        ctx.fillStyle = color;
        ctx.fill(new Path2D(path));
      };
      part("#ffb13d", "M-36 -4L-48 -18L-30 -10ZM-36 4L-48 18L-30 10Z");
      part("#d7e6e2", "M-36 -5Q-10 -14 22 -11V11Q-10 14 -36 5Z");
      part("#ff5c39", "M22 -11Q44 -9 44 0Q44 9 22 11Z");
      part("#0a2b38", "M8 -12H13V12H8Z");
      part("#ffb13d", `M-40 ${Math.sin(torpedo.time) * 11}L-37 0L-40 ${-Math.sin(torpedo.time) * 11}Z`);
      ctx.restore();
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      const light = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, 220);
      light.addColorStop(0, "rgba(150, 235, 220, 0.16)");
      light.addColorStop(1, "rgba(150, 235, 220, 0)");
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, width, height);

      // specks glow brighter near the lamp
      for (const s of specks) {
        const near = Math.max(0, 1 - Math.hypot(s.x - lamp.x, s.y - lamp.y) / 200);
        ctx.fillStyle = `rgba(205, 240, 232, ${0.22 + near * 0.7})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size + near, 0, Math.PI * 2);
        ctx.fill();
        if (!still) {
          s.y = (s.y + s.size * 0.12) % height;
          s.x = (s.x + Math.sin(s.y / 60) * 0.15 + width) % width;
        }
      }

      ctx.lineWidth = 2;
      for (const b of bubbles) {
        ctx.strokeStyle = `rgba(200, 245, 238, ${Math.min(1, b.life / 40) * 0.8})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
        ctx.stroke();
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.94;
        b.vy = b.vy * 0.94 - 0.08; // bubbles float up
        b.life -= 1;
      }
      bubbles = bubbles.filter((b) => b.life > 0);

      for (const ring of rings) {
        ctx.strokeStyle = `rgba(125, 240, 205, ${Math.max(0, 1 - ring.r / 320)})`;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.stroke();
        ring.r += 5;
      }
      rings = rings.filter((ring) => ring.r < 320);

      moveTorpedo();
      drawTorpedo();
    }

    function loop() {
      draw();
      frame = requestAnimationFrame(loop);
    }

    function onMove(event) {
      lamp.x = event.clientX;
      lamp.y = event.clientY;
      // the fish's eyes read these two values
      const root = document.documentElement.style;
      root.setProperty("--mx", (lamp.x / width) * 2 - 1);
      root.setProperty("--my", (lamp.y / height) * 2 - 1);
    }

    function onDown(event) {
      onMove(event);
      if (still || event.target.closest("button, a, textarea, label")) return;
      burst(event.clientX, event.clientY, 14, 3);
      rings.push({ x: event.clientX, y: event.clientY, r: 4 });
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("ocean", onOcean);
    if (!still) loop();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("ocean", onOcean);
    };
  }, [still]);

  return <canvas ref={canvasRef} className="ocean" aria-hidden="true" />;
}
