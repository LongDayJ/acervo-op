/** Partes comuns às cenas de tela cheia: funções do shader e acabamento. */

export const COMUM = /* glsl */ `
precision highp float;
uniform vec2 R;          // tela, em pixels
uniform vec2 C;          // centro do símbolo
uniform float S;         // meia largura da textura do símbolo, em pixels
uniform float T;
uniform float F;
uniform sampler2D forma;     // recorte do símbolo
uniform sampler2D distancia; // r: distância até o traço; g: quanto falta, para cima, até ele; b: a mesma de r, ampliada
uniform sampler2D sigilos;   // folha de símbolos do elemento: 8 x 4 letras; em Intenção, essas em cima e 4 x 2 Estigmas embaixo

#define CLIMAX 0.36
#define TAU 6.2831853

float sorte(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
mat2 gira(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(sorte(i), sorte(i + vec2(1, 0)), u.x), mix(sorte(i + vec2(0, 1)), sorte(i + vec2(1, 1)), u.x), u.y);
}
float nuvem(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * ruido(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; }
  return v / 0.9375;
}
float tinta(vec2 p) {
  vec2 b = step(abs(p), vec2(1.0));
  return texture2D(forma, p * 0.5 + 0.5).r * b.x * b.y;
}
// Negativa dentro do traço.
float borda(vec2 p) {
  vec2 q = clamp(p, -0.98, 0.98);
  return (texture2D(distancia, q * 0.5 + 0.5).r - 0.5) * 2.0 + length(p - q);
}
// Igual a \`borda\`, com precisão para tirar relevo dela.
float bordaFina(vec2 p) {
  float larga = borda(p), fina = (texture2D(distancia, clamp(p, -0.98, 0.98) * 0.5 + 0.5).b - 0.5) * 0.2;
  return mix(fina, larga, smoothstep(0.07, 0.09, abs(larga)));
}
float acima(vec2 p) { vec2 q = clamp(p, -0.98, 0.98); return texture2D(distancia, q * 0.5 + 0.5).g * 2.0 + q.y - p.y; }
float sino(float x, float meio, float largura) { float d = (x - meio) / largura; return exp(-d * d); }
// Partículas: uma por casa da grade.
float poeira(vec2 p, float escala, vec2 rumo, float tamanho) {
  vec2 q = p * escala + rumo * T, i = floor(q);
  float s = sorte(i);
  vec2 c = vec2(0.5) + 0.32 * vec2(sin(T * (0.5 + s) + s * 40.0), cos(T * (0.4 + s) + s * 90.0));
  return smoothstep(tamanho, 0.0, length(fract(q) - c)) * step(0.55, s) * (0.5 + 0.5 * sin(T * 3.0 * s + s * 60.0));
}
`

export const VERTICE = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }'

/** A cena entra e sai comida por ruído, com a beira acesa na cor do elemento, sobre a ficha. */
export const FINAL = /* glsl */ `
void main() {
  vec2 p = (gl_FragCoord.xy - C) / S;
  vec3 cor = max(cena(p), 0.0);
  vec2 tela = gl_FragCoord.xy / R - 0.5;
  cor *= 1.0 - 0.75 * dot(tela, tela) * 1.6;
  cor = (cor * (2.51 * cor + 0.03)) / (cor * (2.43 * cor + 0.59) + 0.14);
  cor = pow(clamp(cor, 0.0, 1.0), vec3(0.4545));
  cor += (sorte(gl_FragCoord.xy + fract(T) * 91.0) - 0.5) * 0.028;

  float n = nuvem(p * 2.2 + 31.0);
  float entra = smoothstep(0.0, 0.07, F) * 1.3 - 0.15, sai = smoothstep(0.88, 1.0, F) * 1.3 - 0.15;
  float coberto = smoothstep(n - 0.05, n + 0.05, entra) * (1.0 - smoothstep(n - 0.05, n + 0.05, sai));
  float beira = sino(n, sai, 0.06) * step(0.88, F);
  cor += BRASA * beira * 0.8;
  gl_FragColor = vec4(clamp(cor, 0.0, 1.0) * coberto, coberto);
}
`

/* Matéria de cada elemento, usada na cena de afinidade e vista pelo triângulo do Transcender. */

export const LIQUIDO = /* glsl */ `
#define BRASA vec3(1.0, 0.1, 0.05)
// Poucas oitavas, e a última fraca: líquido grosso não tem ruga fina.
float massa(vec2 p) {
  vec2 q = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1;
  return ruido(p) * 0.66 + ruido(q) * 0.27 + ruido(mat2(1.6, 1.2, -1.2, 1.6) * q + 1.7) * 0.07;
}
`

export const LODO = /* glsl */ `
#define BRASA vec3(0.75, 0.73, 0.68)
float lodo(vec2 p, float tempo, float cheio) {
  float r = length(p) + 0.0001, l = log(r);
  vec2 w = vec2(nuvem(p * 1.4 + tempo * 0.11), nuvem(p * 1.4 - tempo * 0.13 + 7.0)) - 0.5;
  float a = atan(p.y, p.x) + w.x * 1.5;
  float braco = sin(a * 3.0 + l * 5.5 + tempo + w.y * 3.0);
  float fino = sin(a * 7.0 + l * 11.0 + tempo * 1.7 + w.x * 8.0);
  // Gira com o braço: a massa parece escorrer para o centro, não só rodar.
  float massa = nuvem(gira(-l * 1.4 - tempo * 0.3) * p * (2.2 / pow(r, 0.55)) + w * 1.6);
  return braco * 0.5 + fino * 0.13 + massa * 1.1 - 1.0 + cheio;
}
`

export const ESCRITA = /* glsl */ `
#define BRASA vec3(1.0, 0.72, 0.2)
float letra(vec2 casa, vec2 f, float troca) {
  float s = floor(sorte(casa + floor(troca)) * 32.0);
  f = clamp((f - 0.5) * 1.15 + 0.5, 0.02, 0.98);
  return texture2D(sigilos, (vec2(mod(s, 8.0), floor(s / 8.0)) + f) / vec2(8.0, 4.0)).r;
}
// Um cilindro de escrita visto por dentro: anéis em log(r), cada um para um lado.
float escrita(vec2 p, float lados, float viagem, float giro, float some) {
  float r = length(p) + 0.0001;
  float z = log(r) * lados / TAU - viagem;
  float anel = floor(z), lado = mod(anel, 2.0) * 2.0 - 1.0;
  float a = atan(p.y, p.x) / TAU * lados + giro * lado * (0.6 + sorte(vec2(anel, 3.0)));
  vec2 casa = vec2(mod(floor(a), lados), anel);
  float s = sorte(casa + 11.0);
  float v = letra(casa, vec2(fract(a), fract(z)), T * (0.4 + 2.0 * s) * (1.0 - some) + s * 9.0);
  return v * (0.35 + 0.65 * s) * step(some, s * 0.98 + 0.02);
}
`

export const NEON = /* glsl */ `
#define BRASA vec3(0.85, 0.3, 1.0)
// "Uma galáxia inteira se transfigurando (...) como supernovas implodindo em constante transformação."
vec3 neon(float x) {
  vec3 rosa = vec3(1.0, 0.1, 0.62), roxo = vec3(0.36, 0.12, 1.0), verde = vec3(0.08, 1.0, 0.55), azul = vec3(0.1, 0.55, 1.0);
  x = fract(x) * 4.0;
  vec3 c = mix(rosa, roxo, smoothstep(0.0, 1.0, x));
  c = mix(c, azul, smoothstep(1.0, 2.0, x));
  c = mix(c, verde, smoothstep(2.3, 2.9, x) * 0.75);
  return mix(c, rosa, smoothstep(2.9, 3.5, x));
}
float arco(vec2 p, float semente, float passo) {
  float x = p.x * 2.2 + semente * 17.0, t = floor(T * 14.0 + semente * 5.0);
  float y = (ruido(vec2(x, t)) - 0.5) * 0.5 + (ruido(vec2(x * 3.3, t + 9.0)) - 0.5) * 0.22 + (ruido(vec2(x * 9.0, t)) - 0.5) * 0.07;
  return 0.007 * passo / (abs(p.y + y * smoothstep(0.0, 0.5, abs(p.x))) + 0.003);
}
`
