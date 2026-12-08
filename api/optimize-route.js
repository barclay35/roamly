// ============================================================================
// Roamly v35.8 — Private Server-Side Route Optimizer (Vercel Serverless Function)
// Endpoint: POST /api/optimize-route
// Keeps proprietary multi-stop geographic optimization off client DevTools!
// File: api/optimize-route.js
// ============================================================================

const haversineMiles = (a, b) => {
    if (!a || !b) return 0;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 3958.8;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const sLat = Math.sin(dLat / 2);
    const sLng = Math.sin(dLng / 2);
    const h =
      sLat * sLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sLng * sLng;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  };
  
  const permutations = (arr) => {
    if (arr.length <= 1) return [arr];
    const out = [];
    for (let i = 0; i < arr.length; i += 1) {
      const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
      permutations(rest).forEach((p) => out.push([arr[i], ...p]));
    }
    return out;
  };
  
  export default function handler(req, res) {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }
  
    try {
      const { startCoord, endCoord, points = [], roadFactor = 1.28 } = req.body || {};
      if (!Array.isArray(points) || points.length <= 1) {
        return res.status(200).json({ orderedIds: points.map((p) => p.id), savedMiles: 0 });
      }
  
      const measure = (seq) => {
        let total = 0;
        let prev = startCoord || seq[0].coords;
        seq.forEach((p) => {
          total += haversineMiles(prev, p.coords) * roadFactor;
          prev = p.coords;
        });
        if (endCoord) total += haversineMiles(prev, endCoord) * roadFactor;
        return total;
      };
  
      const beforeMiles = measure(points);
      let bestSeq = points;
      let bestMiles = beforeMiles;
  
      if (points.length <= 7) {
        permutations(points).forEach((candidate) => {
          const dist = measure(candidate);
          if (dist < bestMiles) {
            bestMiles = dist;
            bestSeq = candidate;
          }
        });
      } else {
        const remaining = [...points];
        const built = [];
        let cur = startCoord || remaining[0].coords;
        while (remaining.length) {
          let bestIdx = 0;
          let minD = Infinity;
          remaining.forEach((p, idx) => {
            const d = haversineMiles(cur, p.coords);
            if (d < minD) {
              minD = d;
              bestIdx = idx;
            }
          });
          const [picked] = remaining.splice(bestIdx, 1);
          built.push(picked);
          cur = picked.coords;
        }
        bestSeq = built;
        bestMiles = measure(built);
      }
  
      return res.status(200).json({
        orderedIds: bestSeq.map((p) => p.id),
        beforeMiles: Math.round(beforeMiles),
        afterMiles: Math.round(bestMiles),
        savedMiles: Math.max(0, Math.round(beforeMiles - bestMiles)),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Optimization error' });
    }
  }
  