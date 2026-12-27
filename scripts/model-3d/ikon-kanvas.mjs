// Isi cabang ikon benda di kanvas "aplikasi" Matematika Teknik dan potongan kanvas lain yang memakai ALAT KANVAS.
// Nilai yang tampil dan geraknya tetap dari obj.compute(t) milik halaman; ikon bukan benda (rangkaian, diagram blok, populasi) tidak diganti.
const M=n=>`Engineering-Mathematics/Modul/Modul-${n}.html`;
const T=(teks,uk=12)=>`ctx.fillStyle = '#fff'; ctx.font = 'bold ${uk}px JetBrains Mono, monospace'; ctx.textAlign = 'center';\nctx.fillText(${teks}, cx, H - 16);\nctx.textAlign = 'left';`;
const S="const s = _akS(splitX), ya = cy - 12;";
const PARASUT=`${S}\n_akParasut(ctx, cx, ya, s, 5*Math.sin(t*1.3), val);`;
const GEDUNG=(k,tanah)=>`${S}\nconst sway = val * ${k};\n_akGedung(ctx, cx, ya, s*0.94, sway${tanah?`, 3*Math.sin(t*${tanah})`:""});`;
const GEMPA=k=>`const gx = q => [cx + q*s, ya + 116*s + Math.sin(q*0.2 + t*${k})*4*s];
ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; ctx.beginPath();
for (let q = -66; q <= 66; q += 3) ctx.lineTo(...gx(q));
ctx.stroke();`;
const BALOK="const s = Math.min(1.7, splitX/235), cx = splitX/2, cy = H/2, P = _akP(cx, cy, s, 14, 13);";
const KETUK="const naik = f < 0.4 ? 48*(1 - (f/0.4)*(f/0.4)) : 48*(1 - Math.exp(-(f - 0.4)*2.4));";
export const IKON={
[M(1)]:{
spring:`${S}\n_akMassaGantung(ctx, cx, ya + 24*s, s, val, false);`,
cool:`${S}\n_akTermometer(ctx, cx + 14*s, ya + 6*s, s, val);\n${T("`T = ${(val*100).toFixed(0)}°`")}`,
fall:`${S}\n_akParasut(ctx, cx, ya, s, 16*val, Math.abs(val));\n${T("`v = ${val.toFixed(2)}`")}`},
[M(2)]:{
cup:`${S}\n_akCangkir(ctx, cx - 6*s, ya + 12*s, s*1.15, val, t);\n${T("`T = ${(20 + 70*val).toFixed(0)}°C`",13)}`,
tank:`${S}\nconst T = _akTangki(ctx, cx, ya + 14*s, s, 0.8, [240, 150, 30], val, null);\n_akIsiTangki(ctx, T, 0.8, [255, 200, 90]);\n${T("`C = ${val.toFixed(2)} kg/L`",13)}`,
chute:`${PARASUT}\n${T("`v = ${(val*30).toFixed(1)} m/s`",13)}`},
[M(4)]:{
tank:`${S}\nconst T = _akTangki(ctx, cx, ya + 14*s, s, 0.8, [240, 150, 30], val, t*3);\n_akIsiTangki(ctx, T, 0.8, [255, 200, 90], -T.R*0.72);\n${T("`C = ${val.toFixed(2)} kg/L`",11)}`,
fall:`${PARASUT}\n${T("`v = ${(val*30).toFixed(1)} m/s`",11)}`},
[M(5)]:{
msd:`${S}\n_akMassaGantung(ctx, cx, ya + 24*s, s, val, true);`,
pend:`${S}\nconst angle = val * 0.6; // theta\n_akBandul(ctx, cx, ya, s, angle, 0.6);\n${T("`θ = ${(angle * 180 / Math.PI).toFixed(1)}°`",11)}`,
susp:`${S}\n_akSuspensi(ctx, cx, ya - 8*s, s, val);`,
bld:`${GEDUNG(25)}
for (let i = 0; i < 3; i++) _akPanah(ctx, [cx - 86*s, ya + (-62 + i*40)*s], [cx - 54*s, ya + (-62 + i*40)*s], '#aeb4bb', 1.8);
${T("`sway = ${sway.toFixed(1)} cm`",11)}`},
[M(6)]:{
pipe:`${S}
const R1 = 32*s, R2 = 72*s, xc = cx - 10*s, yc = ya + 8*s;
_akTabungPotong(ctx, xc, yc, s, 32, 72, ['#ff5a3c', '#f2a65a', '#8fa9c4', '#3b8fd6']);
for (let k = 0; k < 6; k++){ const a = Math.PI/6 + k*Math.PI/3, f = ((t*0.6 + k*0.17) % 1), r0 = R1 + 3*s + f*12*s, r1 = r0 + 22*s; _akPanah(ctx, [xc + r0*Math.cos(a), yc + r0*Math.sin(a)], [xc + r1*Math.cos(a), yc + r1*Math.sin(a)], '#fff', 1.8); }
ctx.fillStyle = '#fff'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center';
ctx.fillText('T₁', xc, yc + 4);
ctx.fillText('T₂', xc, yc + R2 + 18);
ctx.textAlign = 'left';`,
beam:`${S}
const P = _akP(cx, ya, s, 14, 13), d = 3*Math.sin(t);
_akJepit(ctx, P, 86); _akBalok(ctx, P, -78, 70, u => d*(1 - u)*(1 - u), u => 60*Math.pow(0.2 + 0.8*u, 2), 'kuning');
const q = P([-74, 0, 4 - d]); _akPanah(ctx, [q[0], q[1] - 44*s], [q[0], q[1] - 2*s], '#e0483e', 2.6);`,
cap:`${S}\n_akKoaksial(ctx, cx - 10*s, ya + 8*s, s, t);`,
organ:`${S}\n_akOrgan(ctx, cx, ya + 14*s, s, t*4);`,
tube:`${S}
const xc = cx - 10*s, yc = ya + 8*s;
_akTabungPotong(ctx, xc, yc, s, 38, 66, ['#ff5a3c', '#e0a08c', '#9aa2ab']);
for (let k = 0; k < 8; k++){ const a = k*Math.PI/4 + Math.PI/8, r1 = (35 + 2*Math.sin(t*2 + k))*s; _akPanah(ctx, [xc + 20*s*Math.cos(a), yc + 20*s*Math.sin(a)], [xc + r1*Math.cos(a), yc + r1*Math.sin(a)], '#ffc21f', 2); }
ctx.fillStyle = '#fff'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
ctx.fillText('P<sub>in</sub>', xc, yc + 4);
ctx.textAlign = 'left';`},
[M(7)]:{
simply:`${BALOK}
[-86, 86].forEach(x => _akTumpuan(ctx, P, x, -7));
_akBalok(ctx, P, -94, 94, u => { const x = (u*188 - 8)/172; return 24*amp*Math.sin(Math.PI*Math.max(-0.05, Math.min(1.05, x))); }, () => 14, 'kuning');`,
cantilever:`${BALOK}
_akJepit(ctx, P, -80); _akBalok(ctx, P, -80, 88, u => 30*amp*obj.shape(u), () => 13, 'kuning');
const q = P([85, 0, 7 - 30*amp*obj.shape(1)]); _akPanah(ctx, [q[0], q[1] - 40*s], [q[0], q[1] - 2*s], '#e0483e', 2.6);`,
plate:`const s = Math.min(1.35, splitX/215);\n_akPelat(ctx, splitX/2, H/2 + 4, s, amp);`,
buckling:`const s = Math.min(1.15, splitX/150);\n_akKolom(ctx, splitX/2, H/2 + 8, s, amp*24);`,
tapered:`${BALOK}
_akJepit(ctx, P, -80); _akBalok(ctx, P, -80, 88, u => 18*amp*obj.shape(u), u => 7 + 34*u*u, 'kuning');`},
[M(8)]:{
motor:`${S}\n_akMesinPegas(ctx, cx, ya, s, val, t*5);\n${T("`Δx = ${val.toFixed(2)}`",11)}`,
pend:`${S}
const angle = val * 0.5;
_akBandul(ctx, cx, ya, s, angle, 0.5);
const o = _akP(cx, ya, s, 14, 10)([0, -8, 88]), g = Math.sin(t*4)*0.4;
_lgAsli(ctx, () => { ctx.strokeStyle = '#e0483e'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(o[0], o[1], 24*s, Math.PI*0.2 + g, Math.PI*0.8 + g); ctx.stroke(); });`,
bld:`${GEDUNG(30,3)}\n${GEMPA(3)}`,
cable:`${S}\n_akKabel(ctx, cx, ya + 12*s, s, u => (28 + val*22)*4*u*(1 - u));`},
[M(9)]:{
beam:`const s = Math.min(1.5, splitX/215), P = _akP(cx, cy, s, 14, 13);
_akJepit(ctx, P, -76); _akBalok(ctx, P, -76, 86, u => 10*u*u*(3 - u)*Math.sin(t*1.5), () => 13, 'kuning');`},
[M(10)]:{
impulse:`${S}
const f = (t * 0.5) % 4;
${KETUK}
_akPalu(ctx, cx - 14*s, ya + 12*s, s, naik, f - 0.4);`,
switch:`${S}
const on = val > 0.05, P = _akP(cx - 34*s, ya, s, 24, 14);
_lgBenda(ctx, P, _lgPipa([[24, 8, 0], [70, 8, 0], [88, 8, 0], [88, 8, 6]], 2.4, 'gelap'));
_akSakelar(ctx, P, 0, 0, 56, 84, on);
_akLampu(ctx, cx + 52*s, ya - 20*s, 20*s, on);
ctx.fillStyle = '#fff'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
ctx.fillText(on ? 'ON' : 'OFF (t > 3)', cx, H - 22);
ctx.textAlign = 'left';`},
[M(11)]:{
hammer:`${S}
const f = (t * 0.5) % 4;
${KETUK}
_akPalu(ctx, cx - 14*s, ya + 12*s, s, naik, f - 0.4);`,
motor:`${S}
ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
ctx.beginPath(); ctx.arc(cx - 66*s, ya, 11*s, 0, Math.PI*2); ctx.stroke();
ctx.fillStyle = '#fff'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center';
ctx.fillText('+', cx - 66*s, ya + 4);
ctx.textAlign = 'left';
_akPanah(ctx, [cx - 92*s, ya], [cx - 78*s, ya], '#aeb4bb', 1.8);
_akPanah(ctx, [cx - 54*s, ya], [cx - 24*s, ya], '#aeb4bb', 1.8);
_akMotor(ctx, cx + 28*s, ya, s*0.92, t*4);`,
quake:`${GEDUNG(25,5)}\n${GEMPA(5)}`,
tank:`${S}
_akDuaTangki(ctx, cx, ya + 6*s, s, Math.max(0, val)*0.7, Math.max(0, val)*0.5);
ctx.fillStyle = '#fff'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center';
ctx.fillText('h₁', cx - 42*s, H - 20);
ctx.fillText('h₂', cx + 42*s, H - 20);
ctx.textAlign = 'left';`},
[M(12)]:{
pwm:`${S}
m12App.sudut = (m12App.sudut || 0) + 0.012*(val > 0.5 ? 4 : 2);
const P = _akP(cx - 60*s, ya + 4*s, s, -20, 14);
_akMotor(ctx, cx + 36*s, ya, s*0.92, m12App.sudut);
_lgBenda(ctx, P, _akKotak(-26, -8, -30, 52, 34, 60, 'gelap', 4)); _lgBenda(ctx, P, _akKotak(-20, -9.5, -8, 40, 1, 32, 'hitam', 2));
_akTeks(ctx, P, [0, -11, 15], 'PWM', '#ffd75e', 11); _akTeks(ctx, P, [0, -11, 1], '30%', '#fff', 11);
const q = P([16, -9, -20]); _akLampu(ctx, q[0], q[1], 4*s, val > 0.5);`,
multistep:`${S}
const P = _akP(cx, ya, s, 16, 12);
[0, 1, 2].forEach(idx => {
  const switchOn = (val > (idx === 0 ? 0 : (idx === 1 ? 0.5 : 0.85))), x = (idx - 1)*56, q = P([x, -6, -44]);
  _akSakelar(ctx, P, x, 0, 42, 60, switchOn);
  ctx.fillStyle = switchOn ? obj.color : '#94a3b8'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center';
  ctx.fillText('V' + (idx + 1), q[0], q[1] + 12);
});
ctx.textAlign = 'left';`,
thermostat:`${S}
const on = val > 0.5, P = _akP(cx, ya + 96*s, s, 0, 24);
_akTermometer(ctx, cx + 14*s, ya - 8*s, s*0.88, on ? 0.8 : 0.4);
_lgBenda(ctx, P, _akKotak(-52, -16, -8, 104, 32, 9, 'gelap', 3));
_lgAsli(ctx, () => { ctx.lineCap = 'round'; ctx.shadowColor = '#ff5a2a'; ctx.shadowBlur = on ? 16 : 0; ctx.strokeStyle = on ? '#ff6a35' : '#6d7178'; ctx.lineWidth = 4*s; ctx.beginPath(); for (let i = 0; i <= 60; i++){ const q = P([-42 + 84*i/60, 7*Math.sin(i*0.63), 4]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.stroke(); });
${T("on ? 'HEATING' : 'OFF'",11)}`,
encoder:`${S}\n_akEnkoder(ctx, cx, ya, s, t*2, val > 0.5);`},
[M(13)]:{
arm:`${S}\nconst angle = val * 0.8 * Math.PI/2;\n_akLengan(ctx, cx + 24*s, ya + 12*s, s, angle);\n${T("`θ = ${(angle * 180 / Math.PI).toFixed(0)}°`",11)}`,
servo:`${S}\n_akServo(ctx, cx, ya, s, val*Math.PI);`},
[M(14)]:{
pump:`${S}
const P = _akPompa(ctx, cx, ya + 4*s, s, t*4, 3*val);
const q = P([0, 50, 62]);
ctx.fillStyle = '#fff'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
ctx.fillText('ACC', q[0], q[1] - 4*s);
ctx.textAlign = 'left';`,
audio:`${S}
_akSpeaker(ctx, cx - 14*s, ya, s, 3*val);
for (let k = 0; k < 4; k++){ const r = 20 + ((t * 30 + k * 25) % 80), opacity = Math.max(0, 1 - r/100); ctx.strokeStyle = \`rgba(0, 224, 158, \${opacity * 0.6})\`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx + 12*s, ya + 20*s, r*s, -Math.PI*0.3, Math.PI*0.3); ctx.stroke(); }`,
eq:`${S}\n_akFader(ctx, cx, ya, s, obj.freqs.map(f => [Math.max(0, Math.min(1, f.A)), \`\${f.f}×\`]));`,
power:`${S}
const P = _akMenara(ctx, cx, ya + 6*s, s);
[[30, 64], [56, 54], [82, 44]].forEach(([z, x], j) => [-1, 1].forEach(d => { const a = P([d*x, 0, z - 17]); ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = 0; i <= 24; i++) ctx.lineTo(a[0] + d*i*1.1*s, a[1] + i*i*0.012*s + Math.sin(i*0.5 - t*10 + j)*1.6*s); ctx.stroke(); }));
${T("'60 Hz + harmonics'",10)}`},
};
export const SISKEN_LAMA=`x.strokeStyle='#8ea6c8';x.lineWidth=3;
x.beginPath();x.moveTo(dindingX,tengah-56);x.lineTo(dindingX,tengah+56);x.stroke();
x.strokeStyle='#5eead4';x.lineWidth=2;x.beginPath();x.moveTo(dindingX,tengah);
var seg=8;for(var i2=1;i2<seg;i2++){var sx=dindingX+(xm-34-dindingX)*i2/seg;x.lineTo(sx,tengah+((i2%2)?-13:13))}
x.lineTo(xm-34,tengah);x.stroke();
x.fillStyle='rgba(103,232,249,.8)';x.fillRect(xm-34,tengah-27,54,54);
x.fillStyle='#06202b';x.font='bold 18px JetBrains Mono';x.textAlign='center';x.fillText('m',xm-7,tengah+7);x.textAlign='left';`;
export const SISKEN_BARU=`var P=_akP(dindingX,tengah,1,14,14), X=(xm-34-dindingX)/Math.cos(14*Math.PI/180);
_lgBenda(x,P,_akKotak(-14,-30,-38,300,60,8,'gelap',3));_lgBenda(x,P,_akKotak(-14,-30,-30,14,60,94,'baja',2));
_akPegas(x,P,[0,0,0],[X,0,0],13,3.6,8);_lgBenda(x,P,_akKotak(X,-26,-29.6,55,52,56,'kuning',4));_akTeks(x,P,[X+27,-27,-2],'m','#1a1400',18);`;
export const GANTI={"Sistem-Kendali-Cerdas/Modul/Modul-5.html":[[SISKEN_LAMA,SISKEN_BARU]],
[M(11)]:[[`    const hammerY = hitNow ? cy - 5 : cy - 50 + Math.abs(cycleT - a) * 5;
    // Hammer
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 8, hammerY - 30, 16, 30);
    ctx.fillStyle = hitNow ? '#ff6bb3' : '#a855f7';
    ctx.fillRect(cx - 16, hammerY, 32, 14);
    // Ground/anvil
    ctx.fillStyle = 'rgba(148,163,184,.4)';
    ctx.fillRect(cx - 50, cy + 30, 100, 8);
    // Spike at hit moment
    if (hitNow){
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4;
      ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 30); ctx.lineTo(cx, cy + 30 - 70);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // Ringing waves emanating
    ctx.strokeStyle = '#ff6bb3'; ctx.lineWidth = 1.5;
    for (let k = 0; k < 4; k++){
      const r = (((cycleT - a) * 25 + k * 25) % 80);
      if (r > 5){
        const opacity = Math.max(0, 1 - r/80);
        ctx.strokeStyle = \`rgba(255, 107, 179, \${opacity * 0.6})\`;
        ctx.beginPath(); ctx.arc(cx, cy + 30, r, Math.PI, 0); ctx.stroke();
      }
    }`,`    const s = _akS(splitX);
    _akPalu(ctx, cx - 14*s, cy + 6*s, s, 48*(1 - Math.exp(-Math.abs(cycleT - a)*2.4)), cycleT - a);
    // Spike at hit moment
    if (hitNow) _akPanah(ctx, [cx - 62*s, cy - 58*s], [cx - 62*s, cy + 12*s], '#e0483e', 4);`]]};
