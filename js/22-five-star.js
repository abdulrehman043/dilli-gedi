'use strict';

// =====================================================================
// 18. FIVE-STAR POLICE: bikes, roadblocks, and the bribe at the roadside
// =====================================================================
const dynCirclesRB = dynCircles;
const roadblocks = [];
(function () {
  const bg = new THREE.BoxGeometry(2.2, 1.0, 0.07), bm = new THREE.MeshLambertMaterial({ map: TEX.barricade });
  for (let k = 0; k < 2; k++) {
    const g = new THREE.Group();
    for (const x of [-5.3, -2.7, 5.5]) {
      const b = new THREE.Mesh(bg, bm); b.position.set(x, 0.98, 0); b.castShadow = SHADOWS; g.add(b);
      for (const e of [-0.95, 0.95]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.5, 0.7), new THREE.MeshLambertMaterial({ color: 0x3a3f46 })); leg.position.set(x + e, 0.75, 0); g.add(leg); }
    }
    const car = new THREE.Mesh(vehGeo('police', 0xf2f2ee), matVeh); car.position.set(1.5, 0, 0); car.castShadow = SHADOWS; g.add(car);
    const lr = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.42), matCopR); lr.position.set(1.22, 1.73, 0.36); g.add(lr);
    const lb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.42), matCopB); lb.position.set(1.22, 1.73, -0.36); g.add(lb);
    g.visible = false; scene.add(g);
    roadblocks.push({ grp: g, active: false, x: 0, z: 0, r: 6, cool: 0, circles: [] });
  }
})();
function placeRoadblock(rb) {
  const e = ent(), evx = e.vx || 0, evz = e.vz || 0, es = hyp(evx, evz);
  let best = null, bs = 1e9;
  for (const n of nodes) {
    if (!n.grid || n.blocked || n.adj.length < 2) continue;
    const dx = n.x - e.x, dz = n.z - e.z, d = hyp(dx, dz);
    if (d < 90 || d > 190 || hyp(n.x, n.z) < 215) continue;
    if (es > 4 && (dx * evx + dz * evz) / (d * es) < 0.6) continue;
    let other = false;
    for (const o of roadblocks) if (o.active && hyp(o.x - n.x, o.z - n.z) < 60) other = true;
    if (other) continue;
    const sc = Math.abs(d - 130) + Math.random() * 30;
    if (sc < bs) { bs = sc; best = n; }
  }
  if (!best) return false;
  // put it on the arm of the junction that faces the player
  let nb = null, nd = 1e9;
  for (const id of best.adj) { const m = nodes[id]; const d = hyp(m.x - e.x, m.z - e.z); if (d < nd && m.grid) { nd = d; nb = m; } }
  if (!nb) return false;
  const L = hyp(nb.x - best.x, nb.z - best.z) || 1, ux = (nb.x - best.x) / L, uz = (nb.z - best.z) / L;
  const px = best.x + ux * Math.min(18, L * 0.4), pz = best.z + uz * Math.min(18, L * 0.4), a = Math.atan2(uz, ux) + PI / 2;
  rb.x = px; rb.z = pz; rb.active = true;
  rb.grp.position.set(px, Y_ENT, pz); rb.grp.rotation.y = -a; rb.grp.visible = true;
  rb.circles.length = 0;
  for (let lx = -6.2; lx <= 6.5; lx += 1.25) { const c = { x: px + Math.cos(a) * lx, z: pz + Math.sin(a) * lx, r: 0.8 }; rb.circles.push(c); dynCircles.push(c); }
  return true;
}
function clearRoadblock(rb) {
  rb.active = false; rb.grp.visible = false;
  for (const c of rb.circles) { const i = dynCircles.indexOf(c); if (i >= 0) dynCircles.splice(i, 1); }
  rb.circles.length = 0;
}
function updateRoadblocks(dt) {
  const e = ent();
  for (let k = 0; k < roadblocks.length; k++) {
    const rb = roadblocks[k], want = wanted >= 4 + k;
    rb.cool -= dt;
    if (rb.active) { if (!want || hyp(rb.x - e.x, rb.z - e.z) > 330) { clearRoadblock(rb); rb.cool = 6; } }
    else if (want && rb.cool <= 0) { rb.cool = placeRoadblock(rb) ? 0 : 3; }
  }
}
// the roadside negotiation
let bustGrace = 0, hagglesLeft = 2;
function settleBust(msgT, msgS, cls) { wanted = 0; clearT = 0; bustT = 0; closeDialog(); toast(msgT, msgS, cls || 'ok', 3.6); }
function impound() {
  const v = pl.vehicle;
  if (v) {
    detachWheels(v);
    v.driven = false; v.kind = 'parked'; v.vx = 0; v.vz = 0; v.speed = 0;
    pl.vehicle = null; pl.fig.grp.visible = true; pl.shadow.visible = !sun.castShadow;
    if (pl.sit) { pl.sit.visible = false; pl.sit = null; }
    if (v.home && !v.stolen) { v.x = v.home.x; v.z = v.home.z; v.h = v.home.h; v.hp = 100; syncVeh(v); } else removeVehicle(v);
  }
  if (M) endMission(false, '', '', 0, true);
  pl.x = PSTN.x; pl.z = PSTN.z; pl.h = PSTN.h; pl.speed = 0;
  camSnap = true;
  settleBust('Vehicle impounded', v ? 'You could not pay. They kept the vehicle; you walk from the thana.' : 'You could not pay. A night at the thana, then out on foot.', 'bad');
}
function busted() {
  bustT = 0;
  const fine0 = 150 * wanted, honest = Math.random() < 0.15, ask0 = Math.round(fine0 * (0.34 + 0.07 * wanted) / 10) * 10;
  const B = { fine: fine0, ask: ask0, honest, haggles: 0, noBribe: false };
  const who = honest ? 'Inspector' : 'Constable';
  const main = (text) => {
    const btns = [{ label: 'Pay the challan: ₹' + B.fine, fn: () => { if (money >= B.fine) { money -= B.fine; settleBust('Challan paid', 'You paid ₹' + B.fine + '. Stars cleared.', 'ok'); Snd.blip('ok'); } else impound(); } }];
    if (!B.noBribe) btns.push({ label: 'Offer chai-paani', fn: offer });
    btns.push({ label: 'Run for it', fn: () => { closeDialog(); bustGrace = 4; addWanted(1); hintFlash('You bolted. One more star.'); } });
    dialog = { title: 'Pakde gaye!', text, buttons: btns };
    renderDialog();
  };
  const offer = () => {
    dialog = {
      title: 'Chai-paani', text: who + ': "Haan bolo, kitna?"  (You have ₹' + money + '.)',
      amount: { value: clamp(Math.round(B.ask * 0.8 / 10) * 10, 10, Math.max(10, money)), min: 10, max: Math.max(10, Math.min(money, B.fine)), step: B.fine >= 450 ? 50 : 10 },
      buttons: [
        { label: 'Offer it', fn: () => {
          const amt = dialog.amount.value;
          if (B.honest) { B.fine += 100; B.noBribe = true; main('Inspector: "Rishwat? Imaandaar afsar hoon main. Chalaan ₹' + B.fine + ', aur yeh rishwat ka jurmana alag."'); Snd.blip('fail'); }
          else if (amt >= B.ask * 0.95) { money -= amt; settleBust('Chai-paani accepted', 'Constable: "Theek hai, nikal." It cost ₹' + amt + ' instead of ₹' + B.fine + '.', 'ok'); Snd.blip('ok'); }
          else if (amt >= B.ask * 0.5) {
            B.haggles++;
            if (B.haggles >= 2) B.ask = Math.round(B.ask * 0.85 / 10) * 10;
            dialog.text = 'Constable: "Itne mein kya hoga? ' + (B.haggles >= 2 ? '₹' + B.ask + ' final, isse kam nahi."' : 'Thoda aur badhao."') + '  (You have ₹' + money + '.)';
            dlg.text.textContent = dialog.text; Snd.blip('alert');
          } else { B.fine *= 2; B.noBribe = true; main('Constable: "Mazaak kar rahe ho? Ab chalaan double: ₹' + B.fine + '."'); Snd.blip('fail'); }
        } },
        { label: 'Back', fn: () => main(who + ': "Chalaan ₹' + B.fine + ' ka hai."') }
      ]
    };
    renderDialog();
  };
  openDialog({ title: '', text: '', buttons: [] });
  main(who + ': "Gaadi side mein lagao. Chalaan katega: ₹' + B.fine + '."');
  Snd.blip('fail');
}
