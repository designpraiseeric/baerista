    // @@NB_CORE_BEGIN — pure helpers (no After Effects, no ScriptUI); tested in Node by tests/notaeble.test.js
    //
    // Sketch points are stored flat [x0, y0, x1, y1, …] in frame units: the drawing frame is 1 wide,
    // and asp (its height ÷ width) tall. So a drawing keeps its shape whatever size the panel is.

    var NB_REF = 1000;   // curve fitting works in a frame 1000 px wide, so tolerances read as pixels

    // Smoothness 0…100 → how far (ref px) the fitted curve may stray from the drawn line.
    function nbTolerance(sm) {
        sm = Math.max(0, Math.min(100, sm));
        return 0.6 * Math.pow(45, sm / 100);          // 0.6 px (raw) … 27 px (silky)
    }

    // While drawing: the pen follows the cursor on a lead, more loosely the smoother the setting.
    function nbStabilize(prevX, prevY, x, y, sm) {
        var follow = 1 - 0.88 * Math.max(0, Math.min(100, sm)) / 100;   // 1 = no smoothing
        return [prevX + (x - prevX) * follow, prevY + (y - prevY) * follow];
    }
    // When the pen lifts, the lagging tip catches up with where the cursor actually stopped.
    function nbCatchUp(p, x, y, sm) {
        var lx = p[p.length - 2], ly = p[p.length - 1], d = Math.sqrt((x - lx) * (x - lx) + (y - ly) * (y - ly));
        if (d < 1e-6) return;
        var n = Math.min(12, Math.max(1, Math.round(sm / 10)));
        for (var i = 1; i <= n; i++) { var t = i / n; t = 1 - (1 - t) * (1 - t); p.push(lx + (x - lx) * t, ly + (y - ly) * t); }
    }

    function nbPts(flat, scale) {          // flat array → [[x, y], …] scaled, dropping repeats
        var out = [], s = scale || 1;
        for (var i = 0; i + 1 < flat.length; i += 2) {
            var x = flat[i] * s, y = flat[i + 1] * s, L = out[out.length - 1];
            if (!L || Math.abs(L[0] - x) > 1e-9 || Math.abs(L[1] - y) > 1e-9) out.push([x, y]);
        }
        return out;
    }
    function nbFlat(pts, scale) { var out = [], s = scale || 1; for (var i = 0; i < pts.length; i++) out.push(pts[i][0] / s, pts[i][1] / s); return out; }

    function v2sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
    function v2add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
    function v2scale(a, s) { return [a[0] * s, a[1] * s]; }
    function v2dot(a, b) { return a[0] * b[0] + a[1] * b[1]; }
    function v2len(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1]); }
    function v2norm(a) { var l = v2len(a); return l > 1e-12 ? [a[0] / l, a[1] / l] : [0, 0]; }
    function v2dist(a, b) { return v2len(v2sub(a, b)); }

    // Keeps points at least minD apart (always keeps the first and the last).
    function nbThin(pts, minD) {
        if (pts.length < 3) return pts.slice(0);
        var out = [pts[0]];
        for (var i = 1; i < pts.length - 1; i++) if (v2dist(pts[i], out[out.length - 1]) >= minD) out.push(pts[i]);
        if (out.length > 1 && v2dist(pts[pts.length - 1], out[out.length - 1]) < minD * 0.5) out.pop();
        out.push(pts[pts.length - 1]);
        return out;
    }

    // Sharp corners (kept as corners at low smoothness; rounded off when it's smoother).
    function nbCorners(pts, sm) {
        var out = [];
        if (sm > 60 || pts.length < 5) return out;
        var reach = 6 + sm * 0.12, limit = Math.cos((80 - sm * 0.3) * Math.PI / 180);   // cos of the turn that counts as a corner
        var cand = [];
        for (var i = 1; i < pts.length - 1; i++) {
            var a = i, b = i;
            while (a > 0 && v2dist(pts[a], pts[i]) < reach) a--;
            while (b < pts.length - 1 && v2dist(pts[b], pts[i]) < reach) b++;
            if (a === i || b === i) continue;
            var u = v2norm(v2sub(pts[i], pts[a])), w = v2norm(v2sub(pts[b], pts[i]));
            var c = v2dot(u, w);
            if (c < limit) cand.push({ i: i, c: c });
        }
        // keep the sharpest point of each run of candidates
        for (var k = 0; k < cand.length; k++) {
            var best = cand[k], j = k;
            while (j + 1 < cand.length && cand[j + 1].i - cand[j].i <= 2) { j++; if (cand[j].c < best.c) best = cand[j]; }
            if (best.i > 1 && best.i < pts.length - 2 && (!out.length || best.i - out[out.length - 1] > 2)) out.push(best.i);
            k = j;
        }
        return out;
    }

    // ── Schneider's curve fitting ("An Algorithm for Automatically Fitting Digitized Curves", Graphics Gems 1990)
    function bez(p, t) {
        var mt = 1 - t;
        return [mt * mt * mt * p[0][0] + 3 * mt * mt * t * p[1][0] + 3 * mt * t * t * p[2][0] + t * t * t * p[3][0],
                mt * mt * mt * p[0][1] + 3 * mt * mt * t * p[1][1] + 3 * mt * t * t * p[2][1] + t * t * t * p[3][1]];
    }
    function bezD1(p, t) {
        var mt = 1 - t;
        return [3 * mt * mt * (p[1][0] - p[0][0]) + 6 * mt * t * (p[2][0] - p[1][0]) + 3 * t * t * (p[3][0] - p[2][0]),
                3 * mt * mt * (p[1][1] - p[0][1]) + 6 * mt * t * (p[2][1] - p[1][1]) + 3 * t * t * (p[3][1] - p[2][1])];
    }
    function bezD2(p, t) {
        return [6 * (1 - t) * (p[2][0] - 2 * p[1][0] + p[0][0]) + 6 * t * (p[3][0] - 2 * p[2][0] + p[1][0]),
                6 * (1 - t) * (p[2][1] - 2 * p[1][1] + p[0][1]) + 6 * t * (p[3][1] - 2 * p[2][1] + p[1][1])];
    }
    function chordParams(d, first, last) {
        var u = [0], i;
        for (i = first + 1; i <= last; i++) u.push(u[u.length - 1] + v2dist(d[i], d[i - 1]));
        var L = u[u.length - 1] || 1;
        for (i = 0; i < u.length; i++) u[i] /= L;
        return u;
    }
    function generateBezier(d, first, last, u, t1, t2) {
        var p0 = d[first], p3 = d[last], C = [[0, 0], [0, 0]], X = [0, 0], i;
        for (i = 0; i < u.length; i++) {
            var t = u[i], mt = 1 - t;
            var a1 = v2scale(t1, 3 * mt * mt * t), a2 = v2scale(t2, 3 * mt * t * t);
            C[0][0] += v2dot(a1, a1); C[0][1] += v2dot(a1, a2); C[1][0] = C[0][1]; C[1][1] += v2dot(a2, a2);
            var base = v2add(v2scale(p0, mt * mt * mt + 3 * mt * mt * t), v2scale(p3, 3 * mt * t * t + t * t * t));
            var tmp = v2sub(d[first + i], base);
            X[0] += v2dot(a1, tmp); X[1] += v2dot(a2, tmp);
        }
        var det = C[0][0] * C[1][1] - C[1][0] * C[0][1];
        var al = det === 0 ? 0 : (X[0] * C[1][1] - X[1] * C[0][1]) / det;
        var ar = det === 0 ? 0 : (C[0][0] * X[1] - C[1][0] * X[0]) / det;
        var segLen = v2dist(p0, p3), eps = 1e-6 * segLen;
        if (al < eps || ar < eps || al > segLen * 2 || ar > segLen * 2) { al = ar = segLen / 3; }   // fall back to a gentle curve
        return [p0, v2add(p0, v2scale(t1, al)), v2add(p3, v2scale(t2, ar)), p3];
    }
    function reparam(d, first, last, u, b) {
        var out = [];
        for (var i = 0; i < u.length; i++) {
            var t = u[i], q = bez(b, t), q1 = bezD1(b, t), q2 = bezD2(b, t), diff = v2sub(q, d[first + i]);
            var num = v2dot(diff, q1), den = v2dot(q1, q1) + v2dot(diff, q2);
            var nt = den === 0 ? t : t - num / den;
            out.push(Math.max(0, Math.min(1, nt)));
        }
        return out;
    }
    function maxErr(d, first, last, b, u) {
        var worst = 0, at = Math.floor((last - first + 1) / 2);
        for (var i = first + 1; i < last; i++) {
            var e = v2dist(bez(b, u[i - first]), d[i]);
            if (e > worst) { worst = e; at = i; }
        }
        return { e: worst, i: at };
    }
    function fitCubic(d, first, last, t1, t2, tol, out, depth) {
        if (last - first === 1) {
            var dist = v2dist(d[first], d[last]) / 3;
            out.push([d[first], v2add(d[first], v2scale(t1, dist)), v2add(d[last], v2scale(t2, dist)), d[last]]);
            return;
        }
        var u = chordParams(d, first, last), b = generateBezier(d, first, last, u, t1, t2), m = maxErr(d, first, last, b, u);
        if (m.e < tol) { out.push(b); return; }
        if (m.e < tol * 4) {
            for (var it = 0; it < 8; it++) {
                u = reparam(d, first, last, u, b); b = generateBezier(d, first, last, u, t1, t2); m = maxErr(d, first, last, b, u);
                if (m.e < tol) { out.push(b); return; }
            }
        }
        if (depth > 40) { out.push(b); return; }
        var split = Math.max(first + 1, Math.min(last - 1, m.i));
        var tc = v2norm(v2sub(d[split - 1], d[split + 1]));
        if (tc[0] === 0 && tc[1] === 0) tc = v2norm(v2sub(d[split - 1], d[split]));
        fitCubic(d, first, split, t1, tc, tol, out, depth + 1);
        fitCubic(d, split, last, [-tc[0], -tc[1]], t2, tol, out, depth + 1);
    }
    function endTangent(d, from, step, last) {
        // look a little way along the line, so one jittery point doesn't set the direction
        var p = d[from], q = d[from + step], k = from + step;
        while (k !== last && v2dist(p, d[k]) < 6) { k += step; q = d[k]; }
        return v2norm(v2sub(q, p));
    }

    // Fits one pen stroke (flat frame units) → cubic segments in frame units, as AE-style vertices + tangents.
    function nbFit(flat, sm) {
        var raw = nbPts(flat, NB_REF);
        if (raw.length === 0) return { v: [], i: [], o: [] };
        if (raw.length === 1) return { v: [[raw[0][0] / NB_REF, raw[0][1] / NB_REF]], i: [[0, 0]], o: [[0, 0]] };
        var tol = nbTolerance(sm);
        var d = nbThin(raw, Math.min(2.5, 0.4 + tol * 0.25));
        if (d.length === 2) return { v: [[d[0][0] / NB_REF, d[0][1] / NB_REF], [d[1][0] / NB_REF, d[1][1] / NB_REF]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] };
        var cuts = [0].concat(nbCorners(d, sm), [d.length - 1]), segs = [];
        for (var c = 0; c + 1 < cuts.length; c++) {
            var a = cuts[c], b = cuts[c + 1];
            if (b - a < 1) continue;
            fitCubic(d, a, b, endTangent(d, a, 1, b), endTangent(d, b, -1, a), tol, segs, 0);
        }
        var V = [], I = [], O = [], s = 1 / NB_REF;
        for (var k = 0; k < segs.length; k++) {
            var sg = segs[k];
            if (k === 0) { V.push(v2scale(sg[0], s)); I.push([0, 0]); O.push(v2scale(v2sub(sg[1], sg[0]), s)); }
            else O[O.length - 1] = v2scale(v2sub(sg[1], sg[0]), s);
            V.push(v2scale(sg[3], s)); I.push(v2scale(v2sub(sg[2], sg[3]), s)); O.push([0, 0]);
        }
        return { v: V, i: I, o: O };
    }

    // A fitted path back to a polyline (frame units), for drawing in the panel.
    function nbSample(fit, step) {
        var out = [], V = fit.v;
        if (!V.length) return out;
        out.push(V[0][0], V[0][1]);
        for (var k = 0; k + 1 < V.length; k++) {
            var b = [V[k], v2add(V[k], fit.o[k]), v2add(V[k + 1], fit.i[k + 1]), V[k + 1]];
            var L = v2dist(b[0], b[1]) + v2dist(b[1], b[2]) + v2dist(b[2], b[3]);
            var n = Math.max(2, Math.min(40, Math.ceil(L / (step || 0.006))));
            for (var j = 1; j <= n; j++) { var q = bez(b, j / n); out.push(q[0], q[1]); }
        }
        return out;
    }

    // Shapes as AE paths (frame units). Line: 2 points; rect / ellipse: from corner p[0..1] to p[2..3].
    var NB_KAPPA = 0.5522847498;
    function nbShapePath(st) {
        var p = st.p;
        if (st.k === "line") return { v: [[p[0], p[1]], [p[2], p[3]]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]], closed: false };
        var x0 = Math.min(p[0], p[2]), x1 = Math.max(p[0], p[2]), y0 = Math.min(p[1], p[3]), y1 = Math.max(p[1], p[3]);
        if (st.k === "rect") return { v: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], i: [[0, 0], [0, 0], [0, 0], [0, 0]], o: [[0, 0], [0, 0], [0, 0], [0, 0]], closed: true };
        var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, kx = rx * NB_KAPPA, ky = ry * NB_KAPPA;
        return { v: [[cx, y0], [x1, cy], [cx, y1], [x0, cy]], i: [[-kx, 0], [0, -ky], [kx, 0], [0, ky]], o: [[kx, 0], [0, ky], [-kx, 0], [0, -ky]], closed: true };
    }
    function nbPath(st) {   // any stroke → AE-style path (frame units)
        if (st.k && st.k !== "pen") return nbShapePath(st);
        var f = nbFit(st.p, st.sm === undefined ? 40 : st.sm); f.closed = false;
        if (st.cl && f.v.length >= 3) {
            // a path drawn back to its own start: the last point is the first, so drop it and close the shape,
            // smoothing the seam unless it was drawn as a corner
            var n = f.v.length - 1, i0 = f.i[n], o0 = f.o[0];
            f.v.pop(); f.i.pop(); f.o.pop(); f.i[0] = i0; f.closed = true;
            var li = Math.sqrt(i0[0] * i0[0] + i0[1] * i0[1]), lo = Math.sqrt(o0[0] * o0[0] + o0[1] * o0[1]);
            if (li > 1e-9 && lo > 1e-9) {
                var dot = (-i0[0] * o0[0] - i0[1] * o0[1]) / (li * lo);
                if (dot > 0.5) {   // under ~60° apart: one smooth direction through the seam
                    var dx = o0[0] / lo - i0[0] / li, dy = o0[1] / lo - i0[1] / li, dl = Math.sqrt(dx * dx + dy * dy) || 1;
                    dx /= dl; dy /= dl;
                    f.o[0] = [dx * lo, dy * lo]; f.i[0] = [-dx * li, -dy * li];
                }
            }
        }
        return f;
    }
    function nbPolyline(st) {   // any stroke → polyline for drawing / hit-testing (frame units)
        var path = nbPath(st), out = nbSample(path, 0.005);
        if (path.closed && path.v.length) {
            var n = path.v.length - 1, b = [path.v[n], v2add(path.v[n], path.o[n]), v2add(path.v[0], path.i[0]), path.v[0]];
            for (var j = 1; j <= 16; j++) { var q = bez(b, j / 16); out.push(q[0], q[1]); }
        }
        return out;
    }

    // Shift while drawing: lines snap to 45°, rects to squares, ellipses to circles.
    function nbConstrain(kind, x0, y0, x1, y1) {
        var dx = x1 - x0, dy = y1 - y0;
        if (kind === "line" || kind === "pen") {
            var a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), r = Math.sqrt(dx * dx + dy * dy);
            return [x0 + Math.cos(a) * r, y0 + Math.sin(a) * r];
        }
        var m = Math.max(Math.abs(dx), Math.abs(dy));
        return [x0 + (dx < 0 ? -m : m), y0 + (dy < 0 ? -m : m)];
    }

    // ── geometry for the eraser and the select tool
    function nbBBox(flat) {
        var b = [Infinity, Infinity, -Infinity, -Infinity];
        for (var i = 0; i + 1 < flat.length; i += 2) {
            if (flat[i] < b[0]) b[0] = flat[i]; if (flat[i] > b[2]) b[2] = flat[i];
            if (flat[i + 1] < b[1]) b[1] = flat[i + 1]; if (flat[i + 1] > b[3]) b[3] = flat[i + 1];
        }
        return b;
    }
    function segDist(px, py, ax, ay, bx, by) {
        var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
        t = Math.max(0, Math.min(1, t));
        var x = ax + t * dx - px, y = ay + t * dy - py;
        return Math.sqrt(x * x + y * y);
    }
    function nbPolyDist(flat, x, y) {
        if (flat.length < 2) return Infinity;
        if (flat.length < 4) return Math.sqrt((flat[0] - x) * (flat[0] - x) + (flat[1] - y) * (flat[1] - y));
        var best = Infinity;
        for (var i = 0; i + 3 < flat.length; i += 2) best = Math.min(best, segDist(x, y, flat[i], flat[i + 1], flat[i + 2], flat[i + 3]));
        return best;
    }
    // Rubs out the parts of a pen line within r of (x, y): returns what's left, as 0, 1 or more lines.
    // The line is first resampled so no gap between points is wider than r/2, so the cut is clean.
    function nbErase(flat, x, y, r) {
        var dense = [], i;
        for (i = 0; i + 1 < flat.length; i += 2) {
            if (i >= 2) {
                var ax = flat[i - 2], ay = flat[i - 1], bx = flat[i], by = flat[i + 1], L = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));
                var n = Math.ceil(L / (r * 0.5));
                for (var j = 1; j < n; j++) dense.push(ax + (bx - ax) * j / n, ay + (by - ay) * j / n);
            }
            dense.push(flat[i], flat[i + 1]);
        }
        var pieces = [], cur = [], hit = false;
        for (i = 0; i + 1 < dense.length; i += 2) {
            var dx = dense[i] - x, dy = dense[i + 1] - y;
            if (dx * dx + dy * dy <= r * r) { hit = true; if (cur.length >= 4) pieces.push(cur); cur = []; }
            else cur.push(dense[i], dense[i + 1]);
        }
        if (cur.length >= 4) pieces.push(cur);
        return hit ? pieces : null;      // null: not touched
    }
    // Join ends: a new pen or line stroke that starts or ends within tol of another open stroke's start or end
    // snaps exactly onto it; with a pen stroke of the same colour, width and taper the two become one path.
    // Changes list and st in place. Returns { stroke: the stroke to add (null if st was merged into one already
    // in list), joined: how many ends snapped }.
    function nbJoinEnds(list, st, tol) {
        if (!st || (st.k && st.k !== "pen" && st.k !== "line") || !st.p || st.p.length < 4) return { stroke: st, joined: 0 };
        function open(s) { return s && s !== st && !s.cl && (!s.k || s.k === "pen" || s.k === "line") && s.p && s.p.length >= 4; }
        function end(s, e) { var p = s.p; return e === 0 ? [p[0], p[1]] : [p[p.length - 2], p[p.length - 1]]; }
        function near(x, y, skip) {
            var best = null, bd = tol;
            for (var i = 0; i < list.length; i++) {
                var s = list[i]; if (!open(s) || s === skip) continue;
                for (var e = 0; e < 2; e++) { var q = end(s, e), d = Math.sqrt((q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y)); if (d <= bd) { bd = d; best = { s: s, e: e }; } }
            }
            return best;
        }
        function same(a, b) {
            if ((a.k && a.k !== "pen") || (b.k && b.k !== "pen")) return false;
            var ca = a.c || [0, 0, 0], cb = b.c || [0, 0, 0];
            return Math.abs(ca[0] - cb[0]) < 0.01 && Math.abs(ca[1] - cb[1]) < 0.01 && Math.abs(ca[2] - cb[2]) < 0.01 &&
                Math.abs((a.w || 0) - (b.w || 0)) <= 0.02 * Math.max(a.w || 0, b.w || 0, 1e-9) && !!a.tp === !!b.tp;
        }
        function reverse(p) { var o = []; for (var i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; }
        var n = st.p.length, a = near(st.p[0], st.p[1], null), b = near(st.p[n - 2], st.p[n - 1], null), joined = 0;
        if (a) { var qa = end(a.s, a.e); st.p[0] = qa[0]; st.p[1] = qa[1]; joined++; }
        if (b) { var qb = end(b.s, b.e); st.p[n - 2] = qb[0]; st.p[n - 1] = qb[1]; joined++; }
        var target = st;
        if (a && same(a.s, st)) {           // carry on from that stroke's end
            if (a.e === 0) a.s.p = reverse(a.s.p);
            a.s.p = a.s.p.concat(st.p.slice(2));
            target = a.s;
            if (b && b.s === a.s) b = null;   // it closed the loop on itself: the point already snapped
        }
        if (b && b.s !== target && same(b.s, target)) {   // and runs on into the stroke it ends at
            var B = b.s, bp = b.e === 1 ? reverse(B.p) : B.p;
            target.p = target.p.concat(bp.slice(2));
            for (var i = 0; i < list.length; i++) if (list[i] === B) { list.splice(i, 1); break; }
        }
        // drawn back to its own start: the path closes
        var tp2 = target.p, m = tp2.length;
        if ((!target.k || target.k === "pen") && m >= 8 && !target.cl) {
            var dx0 = tp2[m - 2] - tp2[0], dy0 = tp2[m - 1] - tp2[1];
            if (Math.sqrt(dx0 * dx0 + dy0 * dy0) <= tol && nbFlatLen(tp2) > 4 * tol) { tp2[m - 2] = tp2[0]; tp2[m - 1] = tp2[1]; target.cl = true; joined++; }
        }
        return { stroke: target === st ? st : null, joined: joined };
    }
    function nbFlatLen(p) { var L = 0; for (var i = 2; i + 1 < p.length; i += 2) L += Math.sqrt((p[i] - p[i - 2]) * (p[i] - p[i - 2]) + (p[i + 1] - p[i - 1]) * (p[i + 1] - p[i - 1])); return L; }
    function nbStrokeLen(path) {   // approximate length of an AE-style path, for timing "animate on"
        var L = 0, V = path.v;
        for (var k = 0; k + 1 < V.length; k++) {
            var b = [V[k], v2add(V[k], path.o[k]), v2add(V[k + 1], path.i[k + 1]), V[k + 1]];
            L += (v2dist(b[0], b[3]) + v2dist(b[0], b[1]) + v2dist(b[1], b[2]) + v2dist(b[2], b[3])) / 2;
        }
        if (path.closed && V.length) L += v2dist(V[V.length - 1], V[0]);
        return L;
    }

    // ── notes: checklists and time links
    function nbChecklist(line) {   // "[ ] buy milk" / "[x] done" / "- [ ] item" → { done, text, pre } or null
        var m = /^(\s*(?:[-*•]\s*)?)\[( |x|X)\]\s?(.*)$/.exec(line);
        return m ? { done: m[2] !== " ", text: m[3], pre: m[1] } : null;
    }
    function nbToggleLine(line) {
        var c = nbChecklist(line);
        return c ? c.pre + (c.done ? "[ ] " : "[x] ") + c.text : line;
    }
    // Timecodes in a line: 0:00:12:05 (h:m:s:f), 00:12:05 (m:s:f), 1:30 (m:s), 12.5s. Returns [{s, text, at}].
    function nbFindTimes(line, fps) {
        var out = [], re = /(^|[^\d:;.])(\d{1,2}(?:[:;]\d{1,2}){1,3}|\d+(?:\.\d+)?s)(?![\d:;])/g, m;
        fps = fps || 25;
        while ((m = re.exec(line)) !== null) {
            var t = nbParseTime(m[2], fps);
            if (t !== null) out.push({ s: t, text: m[2], at: m.index + m[1].length });
        }
        return out;
    }
    function nbParseTime(s, fps) {
        fps = fps || 25;
        var sec = /^(\d+(?:\.\d+)?)s$/.exec(s);
        if (sec) return parseFloat(sec[1]);
        var parts = s.split(/[:;]/), n = [];
        for (var i = 0; i < parts.length; i++) n.push(parseInt(parts[i], 10));
        if (n.length === 4) { if (n[2] > 59 || n[1] > 59 || n[3] >= Math.ceil(fps)) return null; return n[0] * 3600 + n[1] * 60 + n[2] + n[3] / fps; }
        if (n.length === 3) { if (n[1] > 59 || n[2] >= Math.ceil(fps)) return null; return n[0] * 60 + n[1] + n[2] / fps; }
        if (n.length === 2) { if (n[1] > 59) return null; return n[0] * 60 + n[1]; }
        return null;
    }
    function nbTimecode(t, fps) {   // seconds → 0:00:00:00, as After Effects shows it
        fps = fps || 25;
        var f = Math.round(t * fps), r = Math.round(fps), ff = f % r, s = Math.floor(f / r);
        function two(x) { return (x < 10 ? "0" : "") + x; }
        return Math.floor(s / 3600) + ":" + two(Math.floor(s / 60) % 60) + ":" + two(s % 60) + ":" + two(ff);
    }

    // ── notes list: search, scope, pins
    function nbMatches(note, q) {
        if (!q) return true;
        q = q.toLowerCase();
        return (note.name || "").toLowerCase().indexOf(q) >= 0 || (note.text || "").toLowerCase().indexOf(q) >= 0;
    }
    function nbInScope(note, filter, ctx) {   // filter: "all" | "project" | "comp"; ctx: { proj, compId }
        if (filter === "all" || !filter) return true;
        if (!note.scope) return false;
        if (filter === "project") return !!ctx.proj && note.scope.proj === ctx.proj;
        return !!ctx.proj && note.scope.proj === ctx.proj && note.scope.compId === ctx.compId;
    }
    // Which notes to list, in order: pinned first, then as created.
    function nbVisible(notes, q, filter, ctx) {
        var pinned = [], rest = [];
        for (var i = 0; i < notes.length; i++) {
            if (!nbMatches(notes[i], q) || !nbInScope(notes[i], filter, ctx)) continue;
            (notes[i].pin ? pinned : rest).push(i);
        }
        return pinned.concat(rest);
    }

    // ── keeping two panels (or two copies of After Effects' panels) in step
    // Every note carries when its text (tT), sketch (sT) and details (mT) last changed; deleted notes
    // leave a tombstone. Merging two copies keeps the newest of each part, so typing in one panel and
    // drawing in another never undoes either.
    function nbClone(o) {
        if (o === null || typeof o !== "object") return o;
        if (o instanceof Array) { var a = []; for (var i = 0; i < o.length; i++) a.push(nbClone(o[i])); return a; }
        var c = {}; for (var k in o) if (o.hasOwnProperty(k) && k.charAt(0) !== "_") c[k] = nbClone(o[k]); return c;
    }
    function nbMerge(mine, disk) {
        if (!disk || !disk.notes) return mine;
        var out = nbClone(mine), byId = {}, i, k;
        var dead = {};
        var tombs = (mine.deleted || []).concat(disk.deleted || []);
        for (i = 0; i < tombs.length; i++) if (!dead[tombs[i].id] || dead[tombs[i].id] < tombs[i].at) dead[tombs[i].id] = tombs[i].at;
        for (i = 0; i < out.notes.length; i++) byId[out.notes[i].id] = out.notes[i];
        for (i = 0; i < disk.notes.length; i++) {
            var d = disk.notes[i], m = byId[d.id];
            if (!m) { m = nbClone(d); out.notes.push(m); byId[d.id] = m; continue; }
            if ((d.tT || 0) > (m.tT || 0)) { m.text = d.text; m.tT = d.tT; }
            if ((d.sT || 0) > (m.sT || 0)) { m.strokes = nbClone(d.strokes); m.sT = d.sT; m.asp = d.asp; }
            if ((d.mT || 0) > (m.mT || 0)) { m.name = d.name; m.pin = d.pin; m.scope = nbClone(d.scope); m.trace = nbClone(d.trace); m.mT = d.mT; if (d.asp) m.asp = d.asp; }
        }
        var kept = [];
        for (i = 0; i < out.notes.length; i++) {
            var n = out.notes[i], last = Math.max(n.tT || 0, n.sT || 0, n.mT || 0, n.cT || 0);
            if (!(dead[n.id] && dead[n.id] >= last)) kept.push(n);
        }
        out.notes = kept;
        out.deleted = [];
        for (k in dead) if (dead.hasOwnProperty(k)) out.deleted.push({ id: k, at: dead[k] });
        if ((disk.pT || 0) > (mine.pT || 0)) { out.prefs = nbClone(disk.prefs); out.pT = disk.pT; }
        if ((disk.cT || 0) > (mine.cT || 0)) { out.current = disk.current; out.cT = disk.cT; }
        out.ui = nbClone(disk.ui || {}); if (mine.ui) for (k in mine.ui) if (mine.ui.hasOwnProperty(k) && (!out.ui[k] || (mine.ui[k].t || 0) >= (out.ui[k].t || 0))) out.ui[k] = nbClone(mine.ui[k]);
        if (!out.notes.length) out.notes.push(mine.notes[0] ? nbClone(mine.notes[0]) : { id: "n1", name: "Note 1", text: "", strokes: [] });
        return out;
    }

    // Older Notable data (2.x) → Notaeble 3: ids, timestamps, frame units, widths as a share of the frame.
    function nbMigrate(d, now) {
        if (!d || !d.notes) return null;
        if (d.v === 3) return d;
        var out = { v: 3, notes: [], deleted: [], current: null, cT: now, pT: now, ui: {},
            prefs: { pen: d.pen || [0.647, 0.482, 1], brush: d.brush || 2, guide: d.guide !== false, sm: 40, taper: false, tool: "pen", erase: "part",
                     match: true, safe: false, theme: "auto", filter: "all",
                     send: { layers: "one", target: "shape", place: "centre", animate: false, dur: 1.5 } } };
        for (var i = 0; i < d.notes.length; i++) {
            var o = d.notes[i], n = { id: "n" + now.toString(36) + i, name: o.name || ("Note " + (i + 1)), text: o.text || "", strokes: [], pin: false, scope: null, tT: now, sT: now, mT: now };
            var maxY = 0.5625;
            for (var s = 0; s < (o.strokes || []).length; s++) {
                var st = o.strokes[s], p = st.p || [];
                for (var j = 1; j < p.length; j += 2) if (p[j] + 0.02 > maxY) maxY = p[j] + 0.02;
                n.strokes.push({ id: n.id + "s" + s, k: "pen", c: st.c || [1, 1, 1], w: (st.w || 2) / 300, sm: 25, tp: false, p: p.slice(0) });
            }
            n.asp = Math.min(1.5, maxY);
            out.notes.push(n);
            if (i === (d.current || 0)) out.current = n.id;
        }
        if (!out.notes.length) return null;
        if (!out.current) out.current = out.notes[0].id;
        if (d.noteH) out.ui.all = { layout: "auto", split: 0.42, t: now };
        return out;
    }

    // ── storage text. ExtendScript's toSource() leaves line breaks raw inside strings, which eval then refuses,
    //    so Notaeble writes its own source text and mends files written with toSource (Notable 2, early copies).
    function nbQuote(str) {
        var out = '"', i, c, h;
        for (i = 0; i < str.length; i++) {
            c = str.charAt(i);
            if (c === '"') out += '\\"';
            else if (c === "\\") out += "\\\\";
            else if (c === "\n") out += "\\n";
            else if (c === "\r") out += "\\r";
            else if (c === "\t") out += "\\t";
            else {
                h = str.charCodeAt(i);
                if (h < 32 || h === 0x2028 || h === 0x2029 || h === 0x7f) { h = h.toString(16); while (h.length < 4) h = "0" + h; out += "\\u" + h; }
                else out += c;
            }
        }
        return out + '"';
    }
    function nbSerialize(v) {
        var t = typeof v, i, parts, k;
        if (v === null || v === undefined) return "null";
        if (t === "number") return isFinite(v) ? String(v) : "0";
        if (t === "boolean") return v ? "true" : "false";
        if (t === "string") return nbQuote(v);
        if (t === "function") return "null";
        if (v instanceof Array) {
            parts = [];
            for (i = 0; i < v.length; i++) parts.push(nbSerialize(v[i]));
            return "[" + parts.join(",") + "]";
        }
        parts = [];
        for (k in v) {
            if (!v.hasOwnProperty(k) || typeof v[k] === "function" || v[k] === undefined) continue;
            parts.push(nbQuote(k) + ":" + nbSerialize(v[k]));
        }
        return "{" + parts.join(",") + "}";
    }
    function nbSource(v) { return "(" + nbSerialize(v) + ")"; }
    function nbRepairSource(src) {
        if (!src) return src;
        var out = "", q = null, esc = false, i, c;
        for (i = 0; i < src.length; i++) {
            c = src.charAt(i);
            if (q) {
                if (esc) { esc = false; out += c; continue; }
                if (c === "\\") { esc = true; out += c; continue; }
                if (c === q) { q = null; out += c; continue; }
                if (c === "\n") { out += "\\n"; continue; }
                if (c === "\r") { out += "\\r"; continue; }
                if (c === "\u2028") { out += "\\u2028"; continue; }
                if (c === "\u2029") { out += "\\u2029"; continue; }
                out += c;
            } else {
                if (c === '"' || c === "'") q = c;
                out += c;
            }
        }
        if (out.charCodeAt(0) === 0xfeff) out = out.substr(1);
        return out;
    }
    // @@NB_CORE_END
