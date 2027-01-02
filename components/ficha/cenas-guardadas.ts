/**
 * Cenas aprovadas que saíram de uso, guardadas inteiras. Para voltar com uma, importe aqui e troque em
 * `DE_AFINIDADE`, em cenas-dos-elementos.ts.
 */

import { NEON } from './base-das-cenas'

/** Primeira cena de Energia: plasma que implode e explode em prisma. */
export const ENERGIA = NEON + /* glsl */ `
vec3 cena(vec2 p) {
  float ida = min(F / CLIMAX, 1.0), passou = max(F - CLIMAX, 0.0), depois = smoothstep(CLIMAX, CLIMAX + 0.1, F);
  float r = length(p);
  // Implode antes de explodir.
  float puxa = ida * ida * ida * ida * (1.0 - depois);
  vec2 q = p * (1.0 + 3.2 * puxa / (r + 0.3));

  // Duas correntes girando para lados opostos, se deformando uma na outra.
  vec2 a = gira(T * 0.5 + 1.9 / (r + 0.45) * (0.4 + ida)) * q, b = gira(-T * 0.38 - 1.2 / (r + 0.6)) * q;
  vec2 w = vec2(nuvem(a * 1.2 + T * 0.25), nuvem(b * 1.2 - T * 0.3 + 4.0));
  float massa = nuvem(a * 0.9 + w * 3.0), filete = 1.0 - abs(2.0 * nuvem(b * 1.5 + w * 2.6) - 1.0);
  vec3 cor = neon(massa * 1.5 + w.x * 0.9 + T * 0.1) * pow(massa, 4.2) * 1.9;
  cor += neon(w.y * 2.0 - T * 0.16 + 0.4) * pow(filete, 10.0) * 0.5;
  cor *= (0.2 + 0.95 * smoothstep(0.0, 0.3, F)) * mix(1.0, 0.2, smoothstep(CLIMAX + 0.04, 0.6, F));
  cor += vec3(0.018, 0.006, 0.04);

  // Estrelas que riscam para o centro e, depois, para fora.
  float cheias = 46.0, gomo = floor((atan(p.y, p.x) / TAU + 0.5) * cheias), s = sorte(vec2(gomo, 2.0));
  float ang = (gomo + 0.5) / cheias * TAU - 3.14159, lado = dot(p, vec2(-sin(ang), cos(ang)));
  float rumo = mix(fract(s * 7.0 - ida * ida * 2.6), fract(s * 7.0 + passou * 3.4), step(CLIMAX, F)) * 3.4;
  cor += neon(s * 3.0) * exp(-abs(lado) * 130.0) * smoothstep(0.55, 0.0, abs(r - rumo)) * 1.6 * (0.2 + 0.7 * ida) * (1.0 - smoothstep(0.45, 0.7, F) * 0.85);

  // Raios do centro para as bordas, trocando de lugar.
  float fase = floor(T * 4.5), forca = smoothstep(0.1, CLIMAX, F) * (1.0 - smoothstep(CLIMAX + 0.05, 0.5, F)) + 0.3 * depois;
  for (int i = 0; i < 3; i++) {
    float k = float(i), v = sorte(vec2(fase, k));
    vec2 u = gira(v * TAU) * p;
    cor += mix(neon(v * 2.0), vec3(1.0), 0.45) * min(arco(u, k + v, 1.0), 1.6) * smoothstep(-0.1, 0.25, u.x) * forca * step(0.35, v);
  }

  // A supernova: cada cor chega num tempo, como num prisma.
  vec3 onda = vec3(sino(r, passou * 11.0, 0.05 + passou * 0.6), sino(r, passou * 9.8, 0.05 + passou * 0.6), sino(r, passou * 8.6, 0.05 + passou * 0.6));
  cor += onda * vec3(0.9, 0.4, 1.0) * 1.1 * step(CLIMAX, F) * exp(-passou * 9.0);
  cor += vec3(0.9, 0.75, 1.0) * sino(F, CLIMAX, 0.03) * exp(-r * 2.2) * 1.3;

  // O símbolo nunca fica quieto: fatias fora do lugar e um canal de cor para cada lado.
  float nasce = smoothstep(CLIMAX + 0.01, CLIMAX + 0.08, F);
  float tique = floor(T * 11.0), falha = step(0.8, sorte(vec2(tique, 5.0))) + (1.0 - smoothstep(CLIMAX, 0.6, F)) * 1.2;
  float fatia = sorte(vec2(floor(p.y * 11.0), tique)) - 0.5;
  vec2 d = p + vec2(fatia * 0.17 * falha * step(0.2, abs(fatia)), 0.0);
  float cor3 = 0.012 + 0.035 * falha;
  vec3 canais = vec3(tinta(d + vec2(cor3, 0.0)), tinta(d), tinta(d - vec2(cor3, 0.0)));
  cor *= 1.0 - 0.88 * nasce * exp(-max(borda(p), 0.0) * 6.0);
  cor = mix(cor, vec3(1.0, 0.9, 1.0) * 1.15, canais * nasce);
  float dist = borda(d);
  cor += neon(0.12 + p.x * 0.32 + T * 0.22) * (0.03 / (abs(dist) + 0.028)) * 0.4 * nasce;
  // Eletricidade rastejando pelo contorno.
  float contorno = abs(dist - 0.05 - 0.1 * (ruido(p * 7.0 + vec2(0.0, floor(T * 16.0))) - 0.35));
  cor += vec3(0.75, 0.9, 1.0) * clamp(0.0035 / (contorno + 0.002) - 0.08, 0.0, 1.0) * nasce * smoothstep(0.4, 0.6, ruido(p * 2.5 + floor(T * 8.0)));
  return cor;
}
`
