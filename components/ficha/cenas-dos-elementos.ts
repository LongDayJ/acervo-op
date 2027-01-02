/**
 * Cenas de quando a afinidade desperta, uma por elemento, seguindo as descrições do Outro Lado no Livro
 * Básico (p. 100 a 107). Todas têm o mesmo compasso: tensão, clímax em CLIMAX e calmaria.
 *
 * `p` tem a origem no símbolo e vale 1 na borda da textura dele; `F` é o andamento (0 a 1) e `T`, os segundos.
 */

import { ESCRITA, LIQUIDO, LODO, NEON } from './base-das-cenas'

const SANGUE = LIQUIDO + /* glsl */ `
// "Como um oceano vermelho infinito (...) onde as ondas se quebram umas contra as outras, como se tentassem se devorar."
float batida(float t) { float x = fract(t); return exp(-pow((x - 0.12) * 14.0, 2.0)) + 0.65 * exp(-pow((x - 0.34) * 12.0, 2.0)); }

float altura(vec2 p, float nivel, float nasce) {
  float t = T * 0.55;
  vec2 q = p * 1.25;
  vec2 w = vec2(massa(q * 1.1 + vec2(0.0, t)), massa(q * 1.1 + vec2(5.2, 1.3 - t * 0.8)));
  float onda = massa(q * 1.25 + 1.9 * w + vec2(t * 0.5, 0.0));
  float crista = ruido(q * 2.6 + w * 2.2 + vec2(-t, t * 0.6));
  // Distância redonda até as beiras: um máximo entre x e y faria quina no líquido.
  vec2 tela = ((p * S + C) / R - 0.5) * 2.0;
  float margem = length(tela * vec2(0.72, 0.95));
  float mar = onda * 1.25 + crista * 0.22 + margem * 1.05 - nivel;

  // O símbolo é feito do mesmo líquido e escorre, coluna por coluna.
  float coluna = floor(p.x * 7.0), sc = sorte(vec2(coluna, 8.0)), eixo = (coluna + 0.42 + 0.16 * sorte(vec2(coluna, 2.0))) / 7.0;
  float desce = step(0.4, sc) * (0.06 + 0.8 * sc * sc * sc) * smoothstep(0.42 + 0.14 * sc, 1.05, F), ate = acima(vec2(eixo, p.y));
  float grosso = 0.008 + 0.01 * sc + 0.014 * smoothstep(desce - 0.13, desce, ate);
  float gota = length(vec2(p.x - eixo, max(ate - desce, 0.0))) - grosso * smoothstep(0.0, 0.05, desce);
  float traco = bordaFina(p), u = clamp(0.5 + 0.5 * (gota - traco) / 0.025, 0.0, 1.0);
  float d = mix(gota, traco, u) - 0.025 * u * (1.0 - u);
  // Beira arredondada e miolo ondulando: poça, e não peça moldada.
  float m = 0.012 - d;
  float s = (m < 0.0 ? m * 9.0 : 0.41 * (1.0 - exp(-m * 22.0)) + (onda - 0.5) * 0.9 * smoothstep(0.0, 0.05, m)) - (1.0 - nasce) * 2.2;
  // União macia: o mar puxa o símbolo quando encosta nele.
  float k = 0.28, h = clamp(0.5 + 0.5 * (mar - s) / k, 0.0, 1.0);
  return mix(s, mar, h) + k * h * (1.0 - h);
}

// Veias: crescem das beiras para o centro e, depois do clímax, do símbolo para fora.
vec3 veias(vec2 p, float b) {
  vec2 w = vec2(ruido(p * 1.7 + 3.0), ruido(p * 1.7 + 9.0)) - 0.5;
  float grossa = abs(2.0 * ruido(p * 1.5 + w * 1.4) - 1.0), fina = abs(2.0 * ruido(p * 3.7 + w * 2.6 + 5.0) - 1.0);
  vec2 tela = ((p * S + C) / R - 0.5) * 2.0;
  float longe = length(tela) + 0.35 * (ruido(p * 2.3) - 0.5), perto = max(borda(p), 0.0) + 0.3 * (ruido(p * 2.3) - 0.5);
  float cresce = smoothstep(0.0, 0.25, longe - mix(1.5, 0.1, smoothstep(0.0, 0.24, F)));
  float brota = smoothstep(0.0, 0.2, mix(-0.2, 1.5, smoothstep(0.5, 0.86, F)) - perto);
  float quanto = F < CLIMAX ? cresce : brota;
  float inchada = 0.06 + 0.06 * b;
  float v = smoothstep(inchada, 0.0, grossa) + 0.55 * smoothstep(inchada * 1.3, 0.0, fina) * smoothstep(0.55, 0.1, grossa);
  // O pulso corre pela veia.
  float corre = 0.5 + 0.5 * sin((F < CLIMAX ? longe : -perto) * 9.0 + T * 9.0);
  return vec3(0.42, 0.012, 0.014) * v * quanto * (0.3 + 0.5 * corre + 0.9 * b);
}

vec3 cena(vec2 p) {
  float subida = smoothstep(0.04, CLIMAX, F), recuo = smoothstep(CLIMAX + 0.02, 0.62, F);
  float nivel = mix(mix(2.15, -0.15, subida * subida), 1.72, recuo);
  // O coração acelera até o clímax, quase para, e dispara de novo com o símbolo vivo.
  float b = batida(F < CLIMAX ? T * 0.9 + 3.2 * subida * subida : 4.0 + (F - CLIMAX) * (5.0 + 9.0 * (F - CLIMAX)));
  p /= 1.0 + 0.075 * b * smoothstep(0.48, 0.58, F);
  float nasce = smoothstep(CLIMAX - 0.04, 0.5, F);

  float e = 0.016;
  float h = altura(p, nivel, nasce);
  vec2 g = vec2(altura(p + vec2(e, 0), nivel, nasce) - h, altura(p + vec2(0, e), nivel, nasce) - h) / e;

  // Fora do líquido: escuro, com o pulso atrás.
  float r = length(p);
  vec3 cor = vec3(0.016, 0.001, 0.002) + vec3(0.13, 0.004, 0.004) * exp(-r * 1.7) * (0.15 + 0.95 * b);
  cor += vec3(0.05, 0.002, 0.002) * nuvem(p * 1.3 - T * 0.12) * nuvem(p * 2.1 + T * 0.1);
  cor += veias(p, b);
  cor *= 1.0 - 0.6 * smoothstep(-0.5, 0.0, h);

  float dentro = smoothstep(0.0, 0.035, h);
  vec3 n = normalize(vec3(-g * 0.5 * exp(-max(h, 0.0) * 0.3), 1.0));
  vec3 luz = normalize(vec3(-0.45, 0.75, 0.62));
  float claro = max(dot(n, luz), 0.0);
  float brilho = pow(max(dot(n, normalize(luz + vec3(0, 0, 1))), 0.0), 130.0);
  float contra = pow(max(dot(n, normalize(vec3(0.7, -0.5, 0.35))), 0.0), 9.0);
  vec3 liquido = mix(vec3(0.02, 0.0, 0.001), vec3(0.34, 0.004, 0.006), claro * claro * claro);
  liquido += vec3(0.22, 0.006, 0.004) * contra + vec3(1.0, 0.6, 0.52) * brilho * 0.75;
  liquido *= 1.0 + 0.3 * b;
  // No traço o sangue é mais vivo, para o símbolo se ler sobre o mar.
  float traco = smoothstep(0.06, -0.01, borda(p)) * nasce;
  liquido += vec3(0.55, 0.014, 0.012) * traco * (0.25 + 0.75 * claro);
  cor = mix(cor, liquido, dentro);
  return cor + vec3(0.22, 0.008, 0.006) * sino(F, CLIMAX, 0.03);
}
`

const MORTE = LODO + /* glsl */ `
// Espiral do tempo e Lodo: "aceleradas e logo em seguida desacelerando".
float rumoDoTempo() {
  float ida = min(F / CLIMAX, 1.0), passou = max(F - CLIMAX, 0.0);
  // Corre, trava, volta atrás e dispara.
  float corre = 3.4 * smoothstep(0.0, 0.34, ida), volta = -2.6 * smoothstep(0.46, 0.68, ida), dispara = 15.0 * pow(smoothstep(0.66, 1.0, ida), 2.0);
  return corre + volta + dispara - 1.9 * (1.0 - exp(-passou * 5.0)) - passou * 2.0;
}
// O símbolo dentro do símbolo, caindo sem chegar ao fundo.
float infinito(vec2 p, float queda) {
  float soma = 0.0;
  for (int i = 0; i < 6; i++) {
    float k = float(i) - fract(queda), escala = exp(k * 0.78 - 1.5);
    soma += tinta(gira(k * 0.55 + 0.4) * p * escala) * smoothstep(0.0, 0.9, k) * smoothstep(5.0, 3.4, k) * (0.2 + 0.12 * k);
  }
  return soma;
}

vec3 cena(vec2 p) {
  float tempo = rumoDoTempo();
  float ida = smoothstep(0.02, CLIMAX - 0.02, F), depois = smoothstep(CLIMAX, CLIMAX + 0.14, F);
  // Perto do clímax tudo é puxado para um ponto só.
  float queda = ida * ida * ida * (1.0 - depois);
  vec2 q = p * (1.0 + 2.6 * queda / (length(p) + 0.35));
  float r = length(p), cheio = mix(-0.25, 1.15, ida);
  cheio = mix(cheio, 0.42, depois);

  float e = 0.014;
  float h = lodo(q, tempo, cheio);
  vec2 g = vec2(lodo(q + vec2(e, 0), tempo, cheio) - h, lodo(q + vec2(0, e), tempo, cheio) - h) / e;

  // Cinza e osso, sendo engolidos.
  float pedra = nuvem(q * 3.0 + 2.0) * 0.6 + nuvem(q * 11.0) * 0.4;
  vec3 cor = vec3(0.5, 0.48, 0.44) * (0.22 + 0.85 * pedra) * mix(0.75, 0.035, max(smoothstep(0.12, 0.34, F), depois));
  cor *= 1.0 - 0.75 * smoothstep(-0.45, 0.02, h);

  vec3 n = normalize(vec3(-g * 0.3, 1.0));
  float brilho = pow(max(dot(n, normalize(vec3(-0.35, 0.65, 0.9))), 0.0), 38.0);
  float contra = pow(1.0 - n.z, 2.0);
  vec3 preto = vec3(0.006, 0.006, 0.008) + vec3(0.5, 0.52, 0.56) * brilho + vec3(0.07, 0.072, 0.08) * contra;
  preto *= mix(1.0, 0.42, depois);
  cor = mix(cor, preto, smoothstep(0.0, 0.05, h));

  // O fim: um instante de nada, com a borda do buraco acesa.
  float buraco = 0.9 * sino(F, CLIMAX, 0.05) * 2.4;
  cor *= smoothstep(buraco - 0.5, buraco + 0.35, r + 0.001 + (1.0 - sino(F, CLIMAX, 0.06)));
  cor += vec3(0.7, 0.68, 0.63) * sino(r + 0.25 * (nuvem(p * 3.0) - 0.5), max(F - CLIMAX, 0.0) * 11.0, 0.03 + max(F - CLIMAX, 0.0) * 0.7) * step(CLIMAX, F) * exp(-max(F - CLIMAX, 0.0) * 13.0);

  // Antes de existir, ele já se repete: aparece quando o tempo volta e, maior, logo depois do fim.
  float repete = sino(F / CLIMAX, 0.58, 0.13) * 0.5 + smoothstep(CLIMAX + 0.02, CLIMAX + 0.08, F) * (1.0 - smoothstep(0.52, 0.68, F));
  cor += vec3(0.66, 0.65, 0.63) * infinito(p, F < CLIMAX ? -F * 7.0 : (F - CLIMAX) * 15.0) * repete;

  // O símbolo se abre pela espiral, com ecos de quando ainda não existia.
  float abre = smoothstep(0.46, 0.68, F) * 1.75;
  float volta = r + fract((atan(p.y, p.x) + r * 5.0) / TAU) * 0.42 + 0.08 * nuvem(p * 6.0);
  float visivel = smoothstep(volta, volta + 0.12, abre);
  float ecos = 0.0;
  for (int i = 1; i < 5; i++) {
    float k = float(i);
    ecos += tinta(gira(0.16 * k * (1.25 - abre * 0.55)) * p * (1.0 - 0.075 * k)) * 0.075 / k;
  }
  cor += vec3(0.6, 0.6, 0.62) * ecos * visivel * (1.0 - smoothstep(0.6, 0.95, F) * 0.5);
  float osso = 0.78 + 0.35 * nuvem(p * 9.0) - 0.16 * nuvem(p * 30.0);
  // Envelhece: racha, amarela e perde pedaços.
  float idade = smoothstep(0.66, 0.9, F);
  float racha = abs(2.0 * nuvem(p * 7.0 + 4.0) - 1.0), gasto = smoothstep(0.3, 0.24, nuvem(p * 11.0 + 20.0) + 0.34 * (1.0 - idade));
  osso *= 1.0 - 0.85 * smoothstep(0.1 * idade, 0.0, racha) * step(0.001, idade);
  vec3 cordoosso = mix(vec3(0.66, 0.65, 0.62), vec3(0.4, 0.34, 0.24), idade);
  cor = mix(cor, cordoosso * osso, tinta(p) * visivel * (1.0 - gasto));
  cor += vec3(0.03) * exp(-max(borda(p), 0.0) * 9.0) * visivel;

  // Cinzas caindo devagar, como se o ar tivesse parado.
  float cinza = poeira(p, 5.0, vec2(0.12, 0.35), 0.06) + 0.7 * poeira(p + 3.0, 9.0, vec2(-0.1, 0.55), 0.08);
  return cor + vec3(0.5, 0.49, 0.47) * cinza * depois;
}
`

const CONHECIMENTO = ESCRITA + /* glsl */ `
// "Não era um ruído. Eram vozes": a multidão de sigilos acelera, entra em ordem e passa a inexistir.

vec3 cena(vec2 p) {
  float ida = min(F / CLIMAX, 1.0), depois = smoothstep(CLIMAX, CLIMAX + 0.02, F);
  float r = length(p);
  float viagem = 15.0 * ida * ida * ida + 0.5 * ida + (1.0 - exp(-max(F - CLIMAX, 0.0) * 14.0)) * 1.2;
  float giro = T * 0.35 * (1.0 - depois) + F * 0.9;
  // Inexistir: do clímax em diante as letras somem uma a uma, até o vazio.
  float some = smoothstep(CLIMAX, 0.57, F), vazio = smoothstep(0.46, 0.57, F) * (1.0 - smoothstep(0.6, 0.74, F));

  vec3 ouro = vec3(1.0, 0.68, 0.2), branco = vec3(1.0, 0.93, 0.74);
  float raios = nuvem(vec2(p / (r + 0.001)) * 2.6 + T * 0.16) * nuvem(vec2(p / (r + 0.001)) * 6.0 - T * 0.1);
  vec3 cor = vec3(0.02, 0.011, 0.002) + ouro * (0.02 + 0.26 * raios) * exp(-r * 1.1) * (0.35 + 0.8 * smoothstep(0.1, 0.5, F)) * (1.0 - 0.95 * vazio) * (1.0 - 0.6 * depois);

  // O centro fica vazio: é para lá que tudo olha.
  float centro = smoothstep(0.1, 0.75, r);
  float perto = escrita(p, 16.0, viagem, giro, some * 1.02);
  float meio = escrita(gira(0.3) * p, 26.0, viagem * 1.35, giro * 1.6, some * 1.02);
  float longe = escrita(gira(1.1) * p, 44.0, viagem * 1.8, giro * 2.2, some * 1.02);
  float multidao = smoothstep(0.0, 0.16, F);
  cor += ouro * perto * centro * 0.85 * multidao;
  cor += ouro * vec3(1.0, 0.85, 0.6) * meio * smoothstep(0.05, 0.5, r) * 0.45 * smoothstep(0.06, 0.24, F);
  cor += vec3(0.8, 0.5, 0.15) * longe * 0.28 * smoothstep(0.12, 0.3, F);
  // No auge, as letras queimam de tão lidas.
  cor += branco * (perto + meio * 0.5) * centro * 1.5 * sino(F, CLIMAX - 0.01, 0.05);

  // Depois, silêncio e ordem: três anéis certos em volta do símbolo.
  float ordem = smoothstep(0.64, 0.84, F), z = (r - 1.02) / 0.2, k = floor(z);
  if (k >= 0.0 && k < 3.0) {
    float lados = 34.0 + k * 7.0, a = atan(p.y, p.x) / TAU * lados + (mod(k, 2.0) * 2.0 - 1.0) * T * 0.35;
    float chega = smoothstep(0.0, 0.3, ordem * 1.6 - k * 0.3);
    cor += ouro * letra(vec2(mod(floor(a), lados), k + 50.0), vec2(fract(a), fract(z)), 0.0) * chega * (0.5 - 0.13 * k);
  }

  // O símbolo é escrito do centro para fora; a ponta da escrita brilha.
  float escrito = smoothstep(0.54, 0.72, F) * 1.35, aqui = r + 0.12 * nuvem(p * 5.0);
  float visivel = smoothstep(aqui, aqui + 0.03, escrito), ponta = sino(aqui, escrito, 0.07) * smoothstep(0.0, 0.08, escrito) * (1.0 - smoothstep(0.7, 0.75, F));
  float t = tinta(p);
  float veio = 0.72 + 0.5 * ruido(p * 7.0 + T * 0.5);
  cor *= 1.0 - 0.6 * visivel * exp(-max(borda(p), 0.0) * 5.0);
  cor = mix(cor, mix(ouro, branco, 0.3) * veio, t * visivel);
  cor += branco * t * ponta * 2.2 + ouro * 0.045 * exp(-max(borda(p), 0.0) * 9.0) * visivel;
  cor += branco * 0.6 * sino(F, CLIMAX, 0.022) * exp(-r * 0.9);

  float po = poeira(p, 4.0, vec2(0.1, -0.22), 0.05) + poeira(p + 5.0, 8.0, vec2(-0.15, -0.3), 0.06);
  return cor + ouro * po * 0.8 * smoothstep(0.62, 0.76, F);
}
`


/** Plasma sem controle: a realidade rasga, as explosões se atropelam e o símbolo não para quieto. */
const ENERGIA = NEON + /* glsl */ `
// Dobras de espaço que viram filamentos de galáxia.
vec3 galaxia(vec2 p, float giro) {
  vec3 soma = vec3(0.0);
  vec2 c = vec2(0.74 + 0.09 * sin(T * 0.9), 0.62 + 0.08 * cos(T * 1.3));
  float antes = 0.0;
  for (int i = 0; i < 7; i++) {
    p = gira(giro) * (abs(p) / clamp(dot(p, p), 0.06, 6.0) - c);
    float l = length(p), brilho = exp(-3.2 * abs(l - antes));
    soma += neon(float(i) * 0.17 + l * 0.2 + T * 0.13) * brilho;
    antes = l;
  }
  return soma / 7.0;
}
// Explosões fora de hora, cada uma num canto: o anel sai separado em cores.
vec3 estouro(vec2 p, float k, float forca) {
  float ritmo = T * (0.75 + 0.2 * k) + k * 0.37, vez = floor(ritmo), x = fract(ritmo);
  vec2 onde = (vec2(sorte(vec2(vez, k)), sorte(vec2(k, vez + 7.0))) - 0.5) * 2.0 * R / S * 0.5;
  float d = length(p - onde) + 0.12 * (ruido((p - onde) * 5.0 + vez) - 0.5), largo = 0.03 + 0.16 * x;
  vec3 anel = vec3(sino(d, x * 1.5, largo), sino(d, x * 1.38, largo), sino(d, x * 1.25, largo));
  vec3 miolo = neon(sorte(vec2(vez, k + 3.0))) * 0.05 / (d * d + 0.03) * exp(-x * 7.0);
  return (anel * mix(vec3(1.0), neon(vez * 0.31 + k * 0.2), 0.6) * exp(-x * 3.5) + miolo) * forca;
}

vec3 cena(vec2 p) {
  float ida = min(F / CLIMAX, 1.0), passou = max(F - CLIMAX, 0.0), depois = smoothstep(CLIMAX, CLIMAX + 0.1, F);
  // Surtos: depois do clímax a cena acalma, e desanda de novo duas vezes.
  float surto = max(sino(F, 0.66, 0.035), sino(F, 0.82, 0.03));
  float caos = max(smoothstep(0.02, CLIMAX, F) * (1.0 - 0.72 * smoothstep(CLIMAX + 0.05, 0.56, F)), surto);

  // Rasgos: faixas de altura variada saem do lugar, aos trancos.
  float tique = floor(T * 12.0), faixa = floor(p.y * (3.0 + 9.0 * sorte(vec2(tique, 1.0))) + tique);
  float puxao = sorte(vec2(faixa, tique)) - 0.5;
  vec2 centro = p;
  p.x += puxao * 0.75 * caos * step(0.3, abs(puxao));
  p += 0.035 * caos * (vec2(sorte(vec2(tique, 3.0)), sorte(vec2(tique, 4.0))) - 0.5);
  float r = length(p), rc = length(centro);

  // Implode antes de explodir.
  float puxa = ida * ida * ida * ida * (1.0 - depois);
  vec2 q = p * (1.0 + 3.6 * puxa / (r + 0.25));

  // Correntes em sentidos opostos que trocam de rumo no meio do caminho.
  float vai = T * 0.9 + 1.5 * sin(T * 1.7), volta = -T * 0.7 + 1.2 * sin(T * 2.3 + 1.0);
  vec2 a = gira(vai + 2.6 / (r + 0.4) * (0.4 + ida)) * q, b = gira(volta - 1.8 / (r + 0.5)) * q;
  vec2 w = vec2(nuvem(a * 1.3 + T * 0.5), nuvem(b * 1.3 - T * 0.6 + 4.0));
  float massa = nuvem(a * 0.9 + w * 3.4);
  vec3 plasma = neon(massa * 2.2 + w.x * 1.2 + T * 0.3) * pow(massa, 3.6) * 1.7;
  vec3 fios = galaxia(a * 0.42 + (w - 0.5) * 0.35, 0.5 + 0.25 * sin(T * 0.8) + 0.5 * puxa);
  float fundo = (0.3 + 0.9 * smoothstep(0.0, 0.25, F)) * mix(1.0, 0.28 + 0.3 * surto, smoothstep(CLIMAX + 0.06, 0.58, F));
  vec3 cor = vec3(0.015, 0.005, 0.035) + (plasma + fios * fios * 3.4) * fundo;

  // Fagulhas que riscam para dentro e, depois, para fora.
  float cheias = 64.0, gomo = floor((atan(p.y, p.x) / TAU + 0.5) * cheias), s = sorte(vec2(gomo, 2.0));
  float ang = (gomo + 0.5) / cheias * TAU - 3.14159, lado = dot(p, vec2(-sin(ang), cos(ang)));
  float rumo = mix(fract(s * 7.0 - ida * ida * 4.0), fract(s * 7.0 + passou * 5.0), step(CLIMAX, F)) * 3.6;
  cor += neon(s * 3.0 + T * 0.4) * exp(-abs(lado) * 120.0) * smoothstep(0.5, 0.0, abs(r - rumo)) * 1.7 * caos;

  for (int i = 0; i < 4; i++) cor += estouro(p, float(i), (0.25 + 0.75 * caos) * smoothstep(0.03, 0.14, F) * (1.0 - 0.45 * depois));

  // Raios que nascem de qualquer lugar.
  float fase = floor(T * 7.0);
  for (int i = 0; i < 4; i++) {
    float k = float(i), v = sorte(vec2(fase, k)), v2 = sorte(vec2(k + 5.0, fase));
    vec2 de = (vec2(v2, sorte(vec2(fase, k + 11.0))) - 0.5) * 1.6 * step(1.5, k);
    vec2 u = gira(v * TAU) * (p - de);
    cor += mix(neon(v * 2.0 + v2), vec3(1.0), 0.5) * min(arco(u, k + v, 1.1), 1.6) * smoothstep(-0.1, 0.25, u.x) * (0.18 * depois + caos) * step(0.4, v2);
  }

  // A supernova maior.
  vec3 onda = vec3(sino(rc, passou * 11.0, 0.05 + passou * 0.6), sino(rc, passou * 9.8, 0.05 + passou * 0.6), sino(rc, passou * 8.6, 0.05 + passou * 0.6));
  cor += onda * vec3(0.9, 0.4, 1.0) * 1.2 * step(CLIMAX, F) * exp(-passou * 9.0);
  cor += vec3(0.9, 0.75, 1.0) * sino(F, CLIMAX, 0.03) * exp(-rc * 2.0) * 1.3;

  // O símbolo chega em três cópias de cor que giram soltas até se acharem; a cada surto, se desmancham de novo.
  float nasce = smoothstep(CLIMAX + 0.01, CLIMAX + 0.07, F);
  float solto = max((1.0 - smoothstep(CLIMAX, 0.58, F)) * 1.1, surto * 0.55);
  vec2 d = centro;
  float fatia = sorte(vec2(floor(centro.y * 11.0), tique)) - 0.5;
  d.x += fatia * 0.3 * min(solto, 1.0) * step(0.15, abs(fatia));
  vec2 treme = vec2(sin(T * 31.0), cos(T * 27.0)) * 0.006;
  vec2 d1 = gira(solto * 0.9) * d * (1.0 + 0.35 * solto) + treme + vec2(0.012, 0.0);
  vec2 d2 = gira(-solto * 0.7) * d * (1.0 - 0.25 * solto);
  vec2 d3 = gira(solto * 0.35) * d * (1.0 + 0.12 * solto) - treme - vec2(0.012, 0.0);
  vec3 canais = vec3(tinta(d1), tinta(d2), tinta(d3)) * nasce;
  cor *= 1.0 - 0.9 * nasce * exp(-max(borda(centro), 0.0) * 5.0);
  // Juntas, as três cores dão branco.
  vec3 copias = vec3(1.0, 0.16, 0.62) * canais.r + vec3(0.42, 0.3, 1.0) * canais.g + vec3(0.1, 0.78, 1.0) * canais.b;
  cor = mix(cor, copias, max(canais.r, max(canais.g, canais.b)));
  cor += (neon(0.1 + T * 0.5) * 0.03 / (abs(borda(d1)) + 0.03) + neon(0.6 + T * 0.4) * 0.03 / (abs(borda(d3)) + 0.03)) * 0.24 * nasce;
  // Eletricidade rastejando pelo contorno, em duas camadas.
  for (int i = 0; i < 2; i++) {
    float k = float(i), contorno = abs(borda(d) - 0.05 - 0.06 * k - 0.16 * (ruido(p * (7.0 + 4.0 * k) + vec2(k * 9.0, floor(T * 18.0))) - 0.35));
    cor += mix(vec3(0.75, 0.9, 1.0), neon(T * 0.6 + k * 0.5), 0.4) * clamp(0.0038 / (contorno + 0.002) - 0.08, 0.0, 1.0) * nasce * smoothstep(0.35, 0.55, ruido(p * 2.5 + floor(T * 9.0) + k * 5.0));
  }
  return cor;
}
`

export const DE_AFINIDADE: Record<string, string> = { Sangue: SANGUE, Morte: MORTE, Conhecimento: CONHECIMENTO, Energia: ENERGIA }
