/**
 * Cena de um poder comum: o ritual Transcender é escrito traço a traço e, quando se fecha, o triângulo
 * abre para o elemento do poder ("Abra sua percepção a uma infinidade superior").
 *
 * `forma` aqui vem de simbolo-de-transcender.ts: r é o traço, g a hora em que é escrito, b só os sigilos.
 */

import { ESCRITA, LIQUIDO, LODO, NEON } from './base-das-cenas'

/** O que se vê pelo triângulo. */
const MUNDOS: Record<string, string> = {
  Sangue: LIQUIDO + /* glsl */ `
float onda(vec2 p) {
  float t = T * 0.5;
  vec2 q = p * 1.3, w = vec2(massa(q + vec2(0.0, t)), massa(q + vec2(5.2, -t)));
  return massa(q * 1.2 + 1.9 * w + vec2(t * 0.5, 0.0)) * 1.3 + ruido(q * 2.6 + w * 2.2 - t) * 0.22;
}
vec3 mundo(vec2 p) {
  float e = 0.016, h = onda(p);
  vec3 n = normalize(vec3(-vec2(onda(p + vec2(e, 0)) - h, onda(p + vec2(0, e)) - h) / e * 0.5, 1.0));
  vec3 luz = normalize(vec3(-0.45, 0.75, 0.62));
  float claro = max(dot(n, luz), 0.0);
  return mix(vec3(0.02, 0.0, 0.001), vec3(0.4, 0.005, 0.007), claro * claro * claro)
    + vec3(1.0, 0.6, 0.52) * pow(max(dot(n, normalize(luz + vec3(0, 0, 1))), 0.0), 130.0) * 0.75;
}
`,
  Morte: LODO + /* glsl */ `
vec3 mundo(vec2 p) {
  float e = 0.014, tempo = T * 1.4, h = lodo(p, tempo, 0.55);
  vec3 n = normalize(vec3(-vec2(lodo(p + vec2(e, 0), tempo, 0.55) - h, lodo(p + vec2(0, e), tempo, 0.55) - h) / e * 0.3, 1.0));
  vec3 cor = vec3(0.3, 0.29, 0.26) * (0.2 + 0.8 * nuvem(p * 5.0)) * (1.0 - 0.75 * smoothstep(-0.45, 0.02, h));
  vec3 preto = vec3(0.006) + vec3(0.5, 0.52, 0.56) * pow(max(dot(n, normalize(vec3(-0.35, 0.65, 0.9))), 0.0), 38.0) + 0.07 * pow(1.0 - n.z, 2.0);
  return mix(cor, preto, smoothstep(0.0, 0.05, h));
}
`,
  Conhecimento: ESCRITA + /* glsl */ `
vec3 mundo(vec2 p) {
  float r = length(p), viagem = T * 0.9;
  vec3 ouro = vec3(1.0, 0.68, 0.2);
  vec2 d = p / (r + 0.001);
  vec3 cor = ouro * (0.03 + 0.4 * nuvem(d * 2.6 + T * 0.16) * nuvem(d * 6.0 - T * 0.1)) * exp(-r);
  cor += ouro * escrita(p, 18.0, viagem, T * 0.3, 0.0) * smoothstep(0.1, 0.7, r) * 0.8;
  return cor + ouro * escrita(gira(0.3) * p, 30.0, viagem * 1.4, T * 0.5, 0.0) * smoothstep(0.05, 0.5, r) * 0.45;
}
`,
  Energia: NEON + /* glsl */ `
vec3 mundo(vec2 p) {
  float r = length(p);
  vec2 a = gira(T * 0.5 + 1.9 / (r + 0.45)) * p, b = gira(-T * 0.38 - 1.2 / (r + 0.6)) * p;
  vec2 w = vec2(nuvem(a * 1.2 + T * 0.25), nuvem(b * 1.2 - T * 0.3 + 4.0));
  float corpo = nuvem(a * 0.9 + w * 3.0), filete = 1.0 - abs(2.0 * nuvem(b * 1.5 + w * 2.6) - 1.0);
  vec3 cor = neon(corpo * 1.5 + w.x * 0.9 + T * 0.1) * pow(corpo, 4.2) * 1.9 + neon(w.y * 2.0 - T * 0.16 + 0.4) * pow(filete, 10.0) * 0.5;
  float fase = floor(T * 4.5);
  for (int i = 0; i < 2; i++) {
    float v = sorte(vec2(fase, float(i)));
    vec2 u = gira(v * TAU) * p;
    cor += mix(neon(v * 2.0), vec3(1.0), 0.45) * min(arco(u, float(i) + v, 1.0), 1.6) * smoothstep(-0.1, 0.25, u.x) * step(0.35, v) * 0.7;
  }
  return cor;
}
`,
  // União de Sangue e Conhecimento: rasgos na Realidade, Estigmas que se espalham, alguns sigilos
  // de passagem e o badalar da Coroa de Espinhos.
  Intenção: /* glsl */ `
#define BRASA vec3(1.0, 0.26, 0.07)
// Um Estigma por casa, torto e fora do centro.
float estigma(vec2 p, float escala, float quantos) {
  vec2 q = p * escala, casa = floor(q);
  float s = sorte(casa + escala), nasce = smoothstep(s, s + 0.1, (T - 1.4) * 0.9);
  vec2 f = gira((sorte(casa + 3.0) - 0.5) * 1.1) * (fract(q) - 0.5 - (vec2(s, sorte(casa + 7.0)) - 0.5) * 0.2) * (1.25 + 0.5 * s) + 0.5;
  float qual = floor(sorte(casa + 11.0) * 8.0);
  vec2 dentro = step(abs(f - 0.5), vec2(0.5));
  return texture2D(sigilos, (vec2(mod(qual, 4.0), floor(qual / 4.0)) + clamp(f, 0.01, 0.99)) / 4.0).r * dentro.x * dentro.y * step(1.0 - quantos, sorte(casa + 9.0)) * nasce;
}
// Sigilos de Conhecimento em fila rala, cada linha no seu passo.
float passagem(vec2 p) {
  vec2 q = gira(0.3) * p * 4.0;
  float linha = floor(q.y), v = sorte(vec2(linha, 21.0));
  q.x += T * (0.7 + 1.1 * v) * (mod(linha, 2.0) * 2.0 - 1.0) + v * 30.0;
  vec2 casa = vec2(floor(q.x), linha);
  float qual = floor(sorte(casa + 4.0) * 32.0);
  return texture2D(sigilos, vec2(0.0, 0.5) + (vec2(mod(qual, 8.0), floor(qual / 8.0)) + clamp(fract(q), 0.02, 0.98)) / 8.0).r * step(0.88, sorte(casa + 13.0));
}
vec3 mundo(vec2 p) {
  float r = length(p), toque = fract(T * 0.85);
  // O sino bate e tudo treme em volta.
  float onda = exp(-abs(r - toque * 3.4) * 7.0) * (1.0 - toque);
  p += p / (r + 0.01) * onda * 0.06;
  float carne = nuvem(p * 1.5 + vec2(nuvem(p * 2.0 + T * 0.12), nuvem(p * 2.0 - T * 0.1)) * 1.6);
  vec3 cor = mix(vec3(0.035, 0.002, 0.003), vec3(0.2, 0.01, 0.008), carne * carne * 1.5);

  // Rasgos: por dentro, laranja vivo.
  float corte = abs(nuvem(gira(0.7) * p * vec2(0.9, 2.6) + vec2(T * 0.08, floor(T * 9.0) * 0.013)) - 0.5);
  cor += vec3(1.0, 0.36, 0.06) * smoothstep(0.02, 0.0, corte) * 0.9 + vec3(0.7, 0.05, 0.02) * smoothstep(0.1, 0.0, corte) * 0.35;

  float perto = estigma(gira(0.12) * p + 0.3, 1.25, 0.9), longe = estigma(gira(-0.2) * p + 5.0, 2.6, 0.5);
  cor = mix(cor, vec3(1.0, 0.45, 0.12) * (1.15 + 0.9 * onda), perto);
  cor += vec3(1.0, 0.34, 0.08) * longe * 0.22 + vec3(1.0, 0.74, 0.28) * passagem(p) * 0.8 * (1.0 - perto);
  return cor + vec3(1.0, 0.3, 0.1) * onda * 0.35;
}
`,
  // União de Energia e Conhecimento: os Sinais são o código do lugar, e a imagem chega com interferência.
  Transmissão: /* glsl */ `
#define BRASA vec3(0.2, 1.0, 0.42)
float sinal(vec2 f, float s) {
  float qual = floor(s * 32.0);
  return texture2D(sigilos, (vec2(mod(qual, 8.0), floor(qual / 8.0)) + clamp(f, 0.02, 0.98)) / vec2(8.0, 4.0)).r;
}
float sinais(vec2 p, float escala, float pressa) {
  vec2 q = p * escala;
  float coluna = floor(q.x), v = sorte(vec2(coluna, escala));
  q.y += T * pressa * (0.5 + v) + v * 20.0;
  vec2 casa = vec2(coluna, floor(q.y));
  float s = sorte(casa + floor(T * 2.0 + v * 7.0) * step(0.8, sorte(casa + 2.0)));
  // A cabeça da coluna brilha e o rastro se apaga.
  float rastro = pow(fract(q.y * 0.11 + v * 5.0), 2.5);
  return sinal(fract(q), s) * rastro * step(0.15, v);
}
vec3 mundo(vec2 p) {
  // Faixas de sinal ruim, que escorregam para o lado.
  float fase = floor(T * 11.0), banda = floor(p.y * 7.0 + T * 2.0);
  float falha = step(0.86, sorte(vec2(banda, fase)));
  p.x += (sorte(vec2(fase, banda)) - 0.5) * 0.5 * falha;
  float r = length(p);

  // Ácido ao fundo.
  vec2 w = vec2(nuvem(p * 1.1 + T * 0.18), nuvem(p * 1.1 - T * 0.15 + 4.0));
  float acido = nuvem(p * 1.2 + w * 2.4);
  vec3 cor = mix(vec3(0.001, 0.014, 0.009), vec3(0.015, 0.24, 0.1), acido * acido * 1.4);
  cor += vec3(0.25, 1.0, 0.3) * pow(1.0 - abs(2.0 * nuvem(p * 1.6 + w * 2.0) - 1.0), 12.0) * 0.35;

  cor += vec3(0.25, 1.0, 0.45) * sinais(p, 3.4, 1.7) * 1.3;
  cor += vec3(0.1, 0.75, 0.45) * sinais(p + 3.0, 6.5, 2.8) * 0.5;

  // A emissão sai do centro, em pulsos, como de uma antena.
  float pulso = fract(r * 1.5 - T * 0.9);
  cor += vec3(0.35, 1.0, 0.55) * smoothstep(0.9, 1.0, pulso) * smoothstep(1.0, 0.985, pulso) * exp(-r * 0.7) * 0.7;

  // Tela: linhas de varredura, chiado e a cor que não encaixa na falha.
  cor *= 0.78 + 0.22 * sin((p.y * S + C.y) * 1.6);
  cor += vec3(0.5, 1.0, 0.7) * sorte(floor(p * 90.0) + fase) * (0.025 + 0.16 * falha);
  return cor * (0.94 + 0.06 * sin(T * 47.0));
}
`,
}

/** Medo, e elemento sem matéria própria: "chama transparente prismática de todas as coisas". */
const NEVOA = /* glsl */ `
#define BRASA vec3(0.7, 0.8, 0.82)
float chama(vec2 p, float desvio) {
  vec2 q = vec2(p.x * (1.5 + 0.35 * p.y), p.y * 0.75 - T * 0.5);
  q += desvio + 1.1 * vec2(nuvem(q * 1.4 + T * 0.2), nuvem(q * 1.4 + 6.0 - T * 0.15));
  return pow(1.0 - abs(2.0 * nuvem(q * 1.5) - 1.0), 5.0) * exp(-abs(p.x) * 0.9);
}
vec3 mundo(vec2 p) {
  vec2 w = vec2(nuvem(p * 0.8 + T * 0.14), nuvem(p * 0.8 - T * 0.11 + 5.0));
  float nevoa = nuvem(p * 0.9 + 2.2 * w + vec2(T * 0.16, 0.0));
  return mix(vec3(0.02, 0.024, 0.026), vec3(0.3, 0.33, 0.34), nevoa * nevoa) + vec3(chama(p, 0.0), chama(p, 0.05), chama(p, 0.1)) * 0.6;
}
`

const RITUAL = /* glsl */ `
#define ABERTURA 0.45
vec3 tracos(vec2 p, float borrao) {
  vec2 b = step(abs(p), vec2(1.0));
  return texture2D(forma, p * 0.5 + 0.5, borrao).rgb * b.x * b.y;
}
// Distância até o triângulo de dentro do símbolo.
float triangulo(vec2 p) {
  return max(-0.265 - p.y, dot(vec2(abs(p.x + 0.018), p.y - 0.382), vec2(0.864, 0.503)));
}

vec3 cena(vec2 p) {
  float abre = smoothstep(ABERTURA - 0.02, 0.72, F), passou = max(F - ABERTURA, 0.0);
  // Chega mais perto enquanto escreve e leva um tranco quando abre.
  p *= 1.1 - 0.1 * smoothstep(0.0, ABERTURA, F) - 0.05 * exp(-passou * 16.0) * step(ABERTURA, F);
  float r = length(p);

  vec3 t = tracos(p, -0.7), largo = tracos(p, 3.5);
  float escrito = clamp((F - 0.05) / (ABERTURA - 0.08), 0.0, 1.0);
  escrito = mix(escrito, smoothstep(0.0, 1.0, escrito), 0.5) * 1.03;
  float feito = smoothstep(t.g - 0.004, t.g + 0.012, escrito), feitoLargo = smoothstep(largo.g - 0.02, largo.g + 0.04, escrito);

  // O outro lado: primeiro um vislumbre pelo triângulo, depois transborda.
  float d = triangulo(p) + 0.3 * (nuvem(p * 2.6 + T * 0.3) - 0.5) * smoothstep(0.0, 0.2, passou);
  float limite = abre * abre * 3.4, visto = smoothstep(0.05, -0.05, d - limite) * smoothstep(ABERTURA - 0.04, ABERTURA + 0.02, F);
  float vislumbre = smoothstep(0.0, -0.05, triangulo(p)) * 0.22 * smoothstep(0.5, 1.0, escrito);
  vec3 cor = BRASA * 0.012 * (0.5 + nuvem(p * 1.6 - T * 0.2)) + BRASA * 0.05 * exp(-r * 2.0) * escrito;
  cor += mundo(p) * max(visto * mix(1.15, 0.55, smoothstep(0.55, 0.75, F)), vislumbre);
  cor += BRASA * sino(d, limite, 0.03) * step(ABERTURA, F) * (1.0 - abre) * 1.2;
  cor += mix(BRASA, vec3(1.0), 0.3) * sino(F, ABERTURA, 0.025) * exp(-max(triangulo(p), 0.0) * 5.0) * 0.6;

  // Escrita: a ponta queima, o resto esfria até o triângulo abrir; aí tudo pega a cor do elemento.
  cor *= 1.0 - 0.72 * largo.r * feitoLargo;
  float ponta = exp(-max(escrito - t.g, 0.0) * 26.0) * (1.0 - smoothstep(ABERTURA - 0.03, ABERTURA + 0.03, F));
  vec3 giz = mix(vec3(0.5, 0.5, 0.48), mix(BRASA, vec3(1.0), 0.55) * 0.95, smoothstep(ABERTURA - 0.02, ABERTURA + 0.06, F));
  float pulso = 1.0 + 0.5 * exp(-passou * 9.0) * step(ABERTURA, F) + 0.25 * t.b * sin(T * 5.0 + r * 14.0) * abre;
  cor = mix(cor, giz * pulso, t.r * feito);
  cor += mix(BRASA, vec3(1.0), 0.5) * ponta * feito * t.r * 1.8;
  cor += BRASA * largo.r * feitoLargo * (0.1 + 0.3 * exp(-max(escrito - largo.g, 0.0) * 14.0) * (1.0 - abre) + 0.14 * abre);

  float po = poeira(p, 6.0, vec2(0.1, -0.5), 0.06) + poeira(p + 3.0, 11.0, vec2(-0.15, -0.8), 0.08);
  return cor + mix(BRASA, vec3(1.0), 0.4) * po * 0.7 * smoothstep(0.1, 0.5, F);
}
`

export const cenaDeTranscender = (elemento: string): string => (MUNDOS[elemento] ?? NEVOA) + RITUAL
