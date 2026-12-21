/**
 * Seed idempotente: exercícios com ficha biomecânica + banco de evidências.
 * Rodar: node scripts/seed.mjs
 */
import { createClient } from "@libsql/client";
import path from "node:path";
import fs from "node:fs";

/**
 * Seed local (padrão) ou remoto (Turso):
 *   local:  node scripts/seed.mjs
 *   remoto: LIBSQL_URL=libsql://<db>.turso.io LIBSQL_AUTH_TOKEN=<token> node scripts/seed.mjs
 */
const remoteUrl = process.env.LIBSQL_URL?.trim();
if (!remoteUrl) {
  const DATA_DIR = path.join(process.cwd(), "data");
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
const localPath = process.env.HYPERTROPHY_DB_PATH ?? path.join(process.cwd(), "data", "hypertrophy.db");
const db = remoteUrl
  ? createClient({ url: remoteUrl, authToken: process.env.LIBSQL_AUTH_TOKEN?.trim() })
  : createClient({ url: `file:${localPath}` });
if (!remoteUrl) await db.execute("PRAGMA journal_mode = WAL").catch(() => {});
await db.execute("PRAGMA foreign_keys = ON").catch(() => {});

await db.batch([
  `CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY, name_pt TEXT NOT NULL, name_en TEXT NOT NULL,
  muscle_primary TEXT NOT NULL, muscle_secondary TEXT NOT NULL DEFAULT '[]',
  muscle_stabilizer TEXT NOT NULL DEFAULT '[]',
  equipment TEXT NOT NULL, movement_pattern TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('iniciante','intermediario','avancado')),
  compound INTEGER NOT NULL DEFAULT 0, rep_range TEXT NOT NULL DEFAULT '6-12',
  rest_sec INTEGER NOT NULL DEFAULT 120, rir TEXT NOT NULL DEFAULT '1-3',
  cues TEXT NOT NULL DEFAULT '', common_errors TEXT NOT NULL DEFAULT '',
  biomech TEXT NOT NULL DEFAULT '{}', evidence_note TEXT NOT NULL DEFAULT ''
)`,
  `CREATE TABLE IF NOT EXISTS evidence (
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, authors TEXT NOT NULL,
  year INTEGER, doi TEXT, pmid TEXT, url TEXT, study_type TEXT NOT NULL,
  population TEXT NOT NULL DEFAULT '', conclusion TEXT NOT NULL DEFAULT '',
  confidence TEXT NOT NULL DEFAULT 'moderada', language TEXT NOT NULL DEFAULT 'en'
)`,
]);

const ex = (o) => o;
const EXERCISES = [
  ex({ id: "agachamento_livre", name_pt: "Agachamento livre", name_en: "Back Squat", muscle_primary: "quadriceps", muscle_secondary: ["gluteos", "posterior", "eretores", "adutores"], muscle_stabilizer: ["core"], equipment: "barra", movement_pattern: "dominante_joelho", level: "iniciante", compound: 1, rep_range: "6–10", rest_sec: 180, rir: "1–3",
    cues: "Pés na largura dos ombros, barra no trapézio (alto) ou deltoides posteriores (baixo), descer controlando com joelhos alinhados aos pés, tronco ereto.",
    common_errors: "Joelhos colapsando para dentro (valgo dinâmico); lombar perdendo posição neutra no fundo; amplitude reduzida por medo.",
    biomech: { plano: "sagital", rom: "completa (quadril abaixo do nível do joelho, se mobilidade permitir)", estabilidade: "moderada — carga axial sobre a coluna", comprimento: "quadríceps em comprimento longo na descida; glúteos sob estiramento", curva: "ascendente", torque: "pico no fundo do movimento" },
    evidence_note: "Composto multiarticular de alta demanda sistêmica; pilar de força. Evidência forte para força e hipertrofia de membros inferiores." }),
  ex({ id: "leg_press", name_pt: "Leg press 45°", name_en: "45° Leg Press", muscle_primary: "quadriceps", muscle_secondary: ["gluteos", "posterior"], muscle_stabilizer: ["core"], equipment: "maquina", movement_pattern: "dominante_joelho", level: "iniciante", compound: 1, rep_range: "8–12", rest_sec: 150, rir: "1–3",
    cues: "Pés no meio da plataforma, amplitude completa sem tirar o quadril do banco, joelhos apontando para os pés.",
    common_errors: "Amplitude curta; joelhos em valgo; tirar o quadril do apoio para ajudar a carga.",
    biomech: { plano: "sagital", rom: "ampla e controlada pelo usuário", estabilidade: "muito alta — trilho guiado, sem carga axial na coluna", comprimento: "quadríceps em comprimento longo com flexão profunda do joelho", curva: "ascendente" },
    evidence_note: "Alternativa estável ao agachamento quando a coluna ou o equilíbrio são limitantes." }),
  ex({ id: "cadeira_extensora", name_pt: "Cadeira extensora", name_en: "Leg Extension", muscle_primary: "quadriceps", muscle_secondary: [], muscle_stabilizer: [], equipment: "maquina", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "10–15", rest_sec: 90, rir: "1–3",
    cues: "Alinhar o eixo da máquina ao joelho, extensão controlada, sem arremessar a carga.",
    common_errors: "Arremessar a carga; amplitude excessivamente curta; sentar descamado do apoio.",
    biomech: { plano: "sagital", rom: "completa de flexão a extensão", estabilidade: "muito alta — isolamento em máquina", comprimento: "reto femoral em posição encurtada; vastos em comprimento favorável com joelho fletido", curva: "descendente (pico de torque no início da extensão)" },
    evidence_note: "Isolamento eficiente do quadríceps com carga articular de joelho tolerada pela maioria; evitar com condropatia sintomática sem avaliação." }),
  ex({ id: "agachamento_bulgaro", name_pt: "Agachamento búlgaro", name_en: "Bulgarian Split Squat", muscle_primary: "quadriceps", muscle_secondary: ["gluteos", "posterior", "adutores"], muscle_stabilizer: ["core"], equipment: "halteres", movement_pattern: "dominante_joelho", level: "intermediario", compound: 1, rep_range: "8–12 (cada perna)", rest_sec: 120, rir: "1–3",
    cues: "Pé de trás elevado, tronco levemente inclinado à frente para ênfase quadricipital (ou ereto para glúteos), joelho da frente alinhado ao pé.",
    common_errors: "Passada curta demais (joelho à frente do pé); oscilação lateral; amplitude truncada.",
    biomech: { plano: "sagital", rom: "profunda, quadril e joelho em grande amplitude", estabilidade: "moderada — unilateral, exige controle", comprimento: "quadríceps e glúteos em comprimento longo — posição alongada favorecida pela literatura recente", curva: "ascendente" },
    evidence_note: "Treino unilateral em comprimento longo; útil para assimetrias e hipertrofia com carga externa moderada." }),
  ex({ id: "terra_romeno", name_pt: "Terra romeno", name_en: "Romanian Deadlift", muscle_primary: "posterior", muscle_secondary: ["gluteos", "eretores"], muscle_stabilizer: ["core"], equipment: "barra", movement_pattern: "dominante_quadril", level: "iniciante", compound: 1, rep_range: "6–10", rest_sec: 180, rir: "1–3",
    cues: "Quadril para trás, coluna neutra, barra rente à coxa, descer até sentir estiramento dos isquiotibiais sem arredondar a lombar.",
    common_errors: "Lombar em flexão (arredondamento); descer abaixo da capacidade de manter neutra; joelhos estendendo demais.",
    biomech: { plano: "sagital", rom: "do meio da coxa ao estiramento completo do isquiotibial", estabilidade: "moderada — carga axial moderada", comprimento: "isquiotibiais em comprimento longo (quadril fletido) — posição de maior vantagem hipertrófica", curva: "ascendente" },
    evidence_note: "Exercício de escolha para isquiotibiais em comprimento longo; forte suporte à ênfase alongada no treinamento de posteriores." }),
  ex({ id: "cadeira_flexora", name_pt: "Cadeira flexora", name_en: "Leg Curl", muscle_primary: "posterior", muscle_secondary: ["panturrilhas"], muscle_stabilizer: [], equipment: "maquina", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "10–15", rest_sec: 90, rir: "1–3",
    cues: "Flexionar controlando, sem tirar o quadril do banco, desacelerar a fase excêntrica.",
    common_errors: "Quadril descolando do apoio; carga puxada com impulso; amplitude curta.",
    biomech: { plano: "sagital", rom: "completa de extensão a flexão do joelho", estabilidade: "muito alta — máquina", comprimento: "isquiotibiais em posição encurtada (quadril estendido) — complementar com terra romeno", curva: "ascendente na flexão" },
    evidence_note: "Isolamento com quadril estendido: complementa exercícios de quadril flexionado (RDL) para cobertura completa do comprimento muscular." }),
  ex({ id: "levantamento_terra", name_pt: "Levantamento terra", name_en: "Conventional Deadlift", muscle_primary: "posterior", muscle_secondary: ["gluteos", "quadriceps", "eretores", "costas", "trapezio"], muscle_stabilizer: ["core", "antebracos"], equipment: "barra", movement_pattern: "dominante_quadril", level: "avancado", compound: 1, rep_range: "3–6", rest_sec: 240, rir: "1–3",
    cues: "Barra rente às pernas, peito alto, coluna neutra, empurrar o chão com as pernas e estender o quadril no final.",
    common_errors: "Lombar arredondada sob carga; barra distante do corpo; hiperextensão lombar no topo.",
    biomech: { plano: "sagital", rom: "do chão à extensão completa", estabilidade: "moderada — alta demanda técnica", comprimento: "cadeia posterior completa sob carga em comprimento alongado", curva: "ascendente" },
    evidence_note: "Altíssima demanda sistêmica e técnica — excelente custo-benefício para força, com fadiga elevada (usar com parcimônia em hipertrofia de volume)." }),
  ex({ id: "hip_thrust", name_pt: "Hip thrust com barra", name_en: "Barbell Hip Thrust", muscle_primary: "gluteos", muscle_secondary: ["posterior", "quadriceps", "adutores"], muscle_stabilizer: ["core"], equipment: "barra", movement_pattern: "dominante_quadril", level: "iniciante", compound: 1, rep_range: "6–12", rest_sec: 150, rir: "1–3",
    cues: "Escápulas no banco, barra sobre a pelve (com acolchoado), empurrar o chão com os calcanhares, extensão completa do quadril sem hiperestender a lombar.",
    common_errors: "Lombar hiperestendendo no topo (glúteo perde tensão); amplitude curta; pés mal posiciados.",
    biomech: { plano: "sagital", rom: "completa de flexão a extensão de quadril", estabilidade: "alta — apoio escapular e dos pés", comprimento: "glúteo máximo próximo do comprimento médio sob alta tensão no topo", curva: "sino (pico na extensão média)" },
    evidence_note: "Alta ativação de glúteo máximo documentada; ideal quando o objetivo inclui desenvolvimento glúteo específico." }),
  ex({ id: "afundo", name_pt: "Afundo caminhando", name_en: "Walking Lunge", muscle_primary: "quadriceps", muscle_secondary: ["gluteos", "adutores", "posterior"], muscle_stabilizer: ["core"], equipment: "halteres", movement_pattern: "dominante_joelho", level: "iniciante", compound: 1, rep_range: "8–12 (cada perna)", rest_sec: 120, rir: "1–3",
    cues: "Passada longa, tronco ereto, joelho da frente sobre o pé, tocar suavemente o joelho de trás no solo.",
    common_errors: "Passada curta; tronco inclinando em excesso; joelho caindo para dentro.",
    biomech: { plano: "sagital", rom: "profunda, unilateral", estabilidade: "moderada — locomoção unilateral", comprimento: "quadríceps e glúteos em comprimento longo", curva: "ascendente" },
    evidence_note: "Unilateral acessível com halteres; combina quadríceps e glúteos com custo sistêmico moderado." }),
  ex({ id: "supino_reto_barra", name_pt: "Supino reto com barra", name_en: "Barbell Bench Press", muscle_primary: "peito", muscle_secondary: ["delts_ant", "triceps"], muscle_stabilizer: ["core"], equipment: "barra", movement_pattern: "empurrar_horizontal", level: "iniciante", compound: 1, rep_range: "6–10", rest_sec: 180, rir: "1–3",
    cues: "Escápulas retraídas e deprimidas, pés firmes no chão, barra descendo ao meio/inferior do peito, cotovelos ~45° do tronco.",
    common_errors: "Cotovelos abertos a 90° (stress em ombro); barra descendo ao pescoço; quadril descolando do banco.",
    biomech: { plano: "transverso (membros) / frontal", rom: "completa — do bloqueio à barra tocando o peito", estabilidade: "alta — banco; trajetória guiada pelas mãos", comprimento: "peitoral em comprimento longo na descida (ombro em extensão/abdução horizontal)", curva: "sino" },
    evidence_note: "Composto de referência para empurrar horizontal; alta carga absoluta e excelente progressão de carga." }),
  ex({ id: "supino_inclinado_halter", name_pt: "Supino inclinado com halteres", name_en: "Incline Dumbbell Press", muscle_primary: "peito", muscle_secondary: ["delts_ant", "triceps"], muscle_stabilizer: ["core"], equipment: "halteres", movement_pattern: "empurrar_horizontal", level: "iniciante", compound: 1, rep_range: "8–12", rest_sec: 150, rir: "1–3",
    cues: "Banco a 30–45°, halteres descendo ao nível do peito superior, amplitude sem dor no ombro, subida em arco natural.",
    common_errors: "Inclinação alta demais (vira desenvolvimento); amplitude exagerada com dor anterior no ombro; halteres colidindo no topo por ego.",
    biomech: { plano: "transverso", rom: "ampla, individualizável (±5–10 cm mais que a barra)", estabilidade: "moderada — halter exige estabilização individual", comprimento: "porção clavicular do peitoral em comprimento longo", curva: "sino" },
    evidence_note: "Ênfase na porção clavicular (superior) do peitoral; halteres permitem maior amplitude individual que a barra." }),
  ex({ id: "peck_deck", name_pt: "Crucifixo na máquina (Pec Deck)", name_en: "Pec Deck Fly", muscle_primary: "peito", muscle_secondary: ["delts_ant"], muscle_stabilizer: [], equipment: "maquina", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "10–15", rest_sec: 90, rir: "1–3",
    cues: "Ajustar o eixo ao nível do ombro, abraçar o movimento com os cotovelos, controlar a fase de abertura.",
    common_errors: "Amplitude exagerada na abertura; bater os cotovelos à frente; usar impulso do tronco.",
    biomech: { plano: "transverso", rom: "amplitude de adução horizontal controlada", estabilidade: "muito alta — máquina guiada", comprimento: "porção esternal em comprimento médio; abertura profunda aumenta o alongamento com segurança", curva: "sino" },
    evidence_note: "Isolamento com baixíssima exigência técnica — boa opção de volume adicional sem demanda sistêmica." }),
  ex({ id: "crossover_polia", name_pt: "Crossover na polia alta", name_en: "High-to-Low Cable Fly", muscle_primary: "peito", muscle_secondary: ["delts_ant"], muscle_stabilizer: ["core"], equipment: "polia", movement_pattern: "isolamento", level: "intermediario", compound: 0, rep_range: "10–15", rest_sec: 90, rir: "1–3",
    cues: "Tronco levemente inclinado à frente, braços quase estendidos, mãos cruzando abaixo do nível do umbigo, controlar a volta.",
    common_errors: "Flexionar muito os cotovelos (vira supino); amplitude insuficiente; puxar com impulso do tronco.",
    biomech: { plano: "transverso / frontal", rom: "ampla e contínua", estabilidade: "alta — base estável; polia elimina oscilação", comprimento: "peitoral sob tensão constante, inclusive em encurtamento (pico de torque não cai no fim da adução)", curva: "sino" },
    evidence_note: "Tensão contínua ao longo de toda a amplitude — uma das melhores curvas para trabalho concêntrico até a adução completa." }),
  ex({ id: "barra_fixa", name_pt: "Barra fixa pronada", name_en: "Pull-up", muscle_primary: "costas", muscle_secondary: ["biceps", "trapezio", "antebracos"], muscle_stabilizer: ["core"], equipment: "peso_corporal", movement_pattern: "puxar_vertical", level: "intermediario", compound: 1, rep_range: "5–10", rest_sec: 180, rir: "1–3",
    cues: "Pegada um pouco mais larga que os ombros, deprimir as escápulas, puxar o peito à barra, descer com controle total.",
    common_errors: "Meio-arco (amplitude parcial); balanço do quadril (kipping) quando o objetivo é hipertrofia; pescoço projetado à frente.",
    biomech: { plano: "frontal", rom: "completa — do pendurado à queixo acima da barra", estabilidade: "moderada — cadeia suspensa, exige core", comprimento: "grande dorsal em comprimento longo no fundo", curva: "ascendente desfavorável no início (vantagem mecânica no topo)" },
    evidence_note: "Puxar vertical com sobrecarga relativa alta; excelente para força e largura dorsal quando tecnicamente dominado." }),
  ex({ id: "puxada_polia", name_pt: "Puxada frente na polia", name_en: "Lat Pulldown", muscle_primary: "costas", muscle_secondary: ["biceps"], muscle_stabilizer: ["core"], equipment: "polia", movement_pattern: "puxar_vertical", level: "iniciante", compound: 1, rep_range: "8–12", rest_sec: 150, rir: "1–3",
    cues: "Pegada aberta, tronco levemente inclinado para trás, puxar a barra à parte superior do peito, cotovelos para baixo e para trás.",
    common_errors: "Puxar atrás da nuca; arremessar o tronco para trás; amplitude parcial.",
    biomech: { plano: "frontal", rom: "ampla e controlada", estabilidade: "alta — sentado e guiado", comprimento: "grande dorsal alongado no topo", curva: "sino" },
    evidence_note: "Alternativa escalável à barra fixa — mesma musculatura com carga ajustável e estabilidade alta." }),
  ex({ id: "remada_curvada", name_pt: "Remada curvada com barra", name_en: "Bent-Over Barbell Row", muscle_primary: "costas", muscle_secondary: ["biceps", "delts_post", "eretores", "trapezio"], muscle_stabilizer: ["core"], equipment: "barra", movement_pattern: "puxar_horizontal", level: "intermediario", compound: 1, rep_range: "6–10", rest_sec: 180, rir: "1–3",
    cues: "Tronco a ~45° (ou torso paralelo para ênfase dorsal), coluna neutra, puxar a barra ao umbigo/abdômen inferior, cotovelos ~45°.",
    common_errors: "Arredondar a lombar; usar impulso do quadril; puxar com os bíceps em vez das costas (pensar em cotovelos, não em mãos).",
    biomech: { plano: "sagital", rom: "completa — do braço estendido ao tronco", estabilidade: "moderada — posição hinged exige controle lombar", comprimento: "grande dorsal e trapézio médio sob carga em comprimento alongado", curva: "sino" },
    evidence_note: "Composto clássico para espessura dorsal e retração escapular; exige proficiência no padrão hinge." }),
  ex({ id: "remada_unilateral_halter", name_pt: "Remada unilateral com halter", name_en: "Single-Arm Dumbbell Row", muscle_primary: "costas", muscle_secondary: ["biceps", "delts_post"], muscle_stabilizer: ["core"], equipment: "halteres", movement_pattern: "puxar_horizontal", level: "iniciante", compound: 1, rep_range: "8–12", rest_sec: 120, rir: "1–3",
    cues: "Apoiar um joelho e uma mão no banco, coluna neutra, puxar o halter ao quadril com o cotovelo rente ao corpo.",
    common_errors: "Girar o tronco para ajudar; amplitude parcial; ombro colapsando à frente no fundo.",
    biomech: { plano: "sagital", rom: "ampla e unilateral", estabilidade: "alta — apoio no banco", comprimento: "grande dorsal alongado no fundo, bom pico de contração", curva: "sino" },
    evidence_note: "Unilateral com apoio — corrige assimetrias e reduz demanda lombar em relação à remada curvada bilateral." }),
  ex({ id: "remada_polia_sentada", name_pt: "Remada baixa na polia", name_en: "Seated Cable Row", muscle_primary: "costas", muscle_secondary: ["biceps", "delts_post", "trapezio"], muscle_stabilizer: ["core"], equipment: "polia", movement_pattern: "puxar_horizontal", level: "iniciante", compound: 1, rep_range: "8–12", rest_sec: 120, rir: "1–3",
    cues: "Tronco ereto, pés firmes, puxar a barra ao abdômen, escápulas retraindo ao final, sem jogar o tronco para trás.",
    common_errors: "Inclinação excessiva do tronco; ombros encolhendo; amplitude parcial.",
    biomech: { plano: "sagital", rom: "contínua e guiada", estabilidade: "alta — sentado, polia guiada", comprimento: "dorsal sob tensão constante, inclusive perto do encurtamento", curva: "sino (tensão constante)" },
    evidence_note: "Estímulo de costas com tensão contínua e baixa demanda técnica — ideal para volume." }),
  ex({ id: "desenvolvimento_halter", name_pt: "Desenvolvimento com halteres", name_en: "Seated Dumbbell Shoulder Press", muscle_primary: "delts_ant", muscle_secondary: ["delts_lat", "triceps", "peito"], muscle_stabilizer: ["core"], equipment: "halteres", movement_pattern: "empurrar_vertical", level: "iniciante", compound: 1, rep_range: "6–12", rest_sec: 150, rir: "1–3",
    cues: "Banco ~80–90°, halteres à altura das orelhas, cotovelos ligeiramente à frente do plano frontal, subir sem travar violentamente.",
    common_errors: "Arquear a lombar; amplitude parcial; halteres colidindo acima da cabeça.",
    biomech: { plano: "frontal", rom: "completa — do nível das orelhas à extensão", estabilidade: "moderada — halter livre, exige controle escapular", comprimento: "deltoide anterior e medial em grande amplitude; porção lateral em comprimento favorável", curva: "sino" },
    evidence_note: "Principal composto vertical de empurrar; deltoide anterior e medial em grande amplitude." }),
  ex({ id: "elevacao_lateral", name_pt: "Elevação lateral com halteres", name_en: "Dumbbell Lateral Raise", muscle_primary: "delts_lat", muscle_secondary: [], muscle_stabilizer: ["trapezio", "core"], equipment: "halteres", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "10–20", rest_sec: 75, rir: "1–3",
    cues: "Cotovelos levemente flexionados, subir até a linha dos ombros, levantar pela lateral (como derramando um copo), descer devagar.",
    common_errors: "Usar impulso do tronco; subir acima da linha do ombro com encolhimento; fase excêntrica descontrolada.",
    biomech: { plano: "frontal", rom: "de 0° a ~80–90° de abdução", estabilidade: "alta — sentado ou em pé parado", comprimento: "deltoide lateral em comprimento médio; pico de torque no início (curva descendente)", curva: "descendente" },
    evidence_note: "Exercício mais eficiente para deltoide lateral — volume alto tolerável com baixo custo sistêmico." }),
  ex({ id: "face_pull", name_pt: "Face pull na polia", name_en: "Face Pull", muscle_primary: "delts_post", muscle_secondary: ["trapezio"], muscle_stabilizer: ["core"], equipment: "polia", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "12–20", rest_sec: 60, rir: "2–4",
    cues: "Corda ao nível do rosto/olhos, puxar abrindo as extremidades para os lados da cabeça, rotadores externos trabalhando, escápulas retraindo suavemente.",
    common_errors: "Puxar alto demais (trapézio superior domina); usar impulso; amplitude curta.",
    biomech: { plano: "horizontal/transverso", rom: "moderada e direcionada", estabilidade: "alta", comprimento: "deltoide posterior e trapézio médio em comprimento encurtado-médio sob tensão", curva: "sino" },
    evidence_note: "Deltoide posterior e isolamento de rotadores externos — aliado de saúde do ombro e estética posterior." }),
  ex({ id: "encolhimento", name_pt: "Encolhimento com barra", name_en: "Barbell Shrug", muscle_primary: "trapezio", muscle_secondary: [], muscle_stabilizer: ["eretores", "antebracos"], equipment: "barra", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "8–15", rest_sec: 90, rir: "1–3",
    cues: "Elevar os ombros na vertical (sem rolar), segurar 1s no topo, controlar a descida completa.",
    common_errors: "Rolar os ombros (desnecessário e arriscado); fase excêntrica rápida demais; tronco inclinando.",
    biomech: { plano: "frontal", rom: "moderada (elevação escapular)", estabilidade: "alta", comprimento: "trapézio superior em pico de contração no topo", curva: "ascendente" },
    evidence_note: "Isolamento direto de trapézio superior — complementar, não substituto, de remadas e face pulls." }),
  ex({ id: "rosca_barra", name_pt: "Rosca direta com barra", name_en: "Barbell Curl", muscle_primary: "biceps", muscle_secondary: ["antebracos"], muscle_stabilizer: ["core"], equipment: "barra", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "6–12", rest_sec: 90, rir: "1–3",
    cues: "Cotovelos rente ao tronco, supinação mantida, subir sem jogar o corpo para trás, descer em 2–3s.",
    common_errors: "Balanço do tronco (roubo); cotovelos à frente; meio-arco excêntrico.",
    biomech: { plano: "sagital", rom: "completa de extensão a flexão de cotovelo", estabilidade: "alta em pé parado", comprimento: "bíceps braquial sob carga em grande amplitude; pico no meio", curva: "sino" },
    evidence_note: "Exercício-base de bíceps com carga absoluta alta e excelente progressão." }),
  ex({ id: "rosca_alternada", name_pt: "Rosca alternada com halteres", name_en: "Alternating Dumbbell Curl", muscle_primary: "biceps", muscle_secondary: ["antebracos"], muscle_stabilizer: ["core"], equipment: "halteres", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "8–12", rest_sec: 75, rir: "1–3",
    cues: "Alternar os lados, supinar à subida (mínimo–máximo de rotação natural), controlar cada fase.",
    common_errors: "Girar o ombro inteiro; meio-arco; carga excessiva com impulso.",
    biomech: { plano: "sagital", rom: "completa com supinação ativa", estabilidade: "alta", comprimento: "grande amplitude, ênfase em supinação (porção longa)", curva: "sino" },
    evidence_note: "Supinação ativa diferencia do trabalho com barra; corrige assimetrias de pico entre os lados." }),
  ex({ id: "rosca_martelo", name_pt: "Rosca martelo", name_en: "Hammer Curl", muscle_primary: "biceps", muscle_secondary: ["antebracos"], muscle_stabilizer: ["core"], equipment: "halteres", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "8–15", rest_sec: 75, rir: "1–3",
    cues: "Pegada neutra o tempo todo, cotovelos fixos, subir como uma marretada, controlar a descida.",
    common_errors: "Abrir os cotovelos; girar o punho; impulso do tronco.",
    biomech: { plano: "sagital", rom: "completa com pegada neutra", estabilidade: "alta", comprimento: "ênfase em braquial e braquiorradial (espessura do braço)", curva: "sino" },
    evidence_note: "Braquial e braquiorradial sob pegada neutra — completa o desenvolvimento do braço além da porção longa do bíceps." }),
  ex({ id: "triceps_testa", name_pt: "Tríceps testa com barra EZ", name_en: "Skull Crusher", muscle_primary: "triceps", muscle_secondary: [], muscle_stabilizer: ["core"], equipment: "barra", movement_pattern: "isolamento", level: "intermediario", compound: 0, rep_range: "8–12", rest_sec: 90, rir: "1–3",
    cues: "Ombros em ~90° de flexão, descer a barra à testa/acima da cabeça, cotovelos abertos apenas o necessário, manter ombros parados.",
    common_errors: "Cotovelos abrindo demais; ombros estendendo e virando supino; amplitude forçada com dor de cotovelo — preferir halteres se doer.",
    biomech: { plano: "sagital", rom: "ampla — ombro flexionado alonga a cabeça longa", estabilidade: "moderada — banco", comprimento: "cabeça longa do tríceps em comprimento longo (ombro flexionado)", curva: "sino" },
    evidence_note: "Cabeça longa do tríceps em comprimento longo — uma das melhores posições para hipertrofia da porção longa." }),
  ex({ id: "triceps_polia", name_pt: "Tríceps polia com corda", name_en: "Rope Pushdown", muscle_primary: "triceps", muscle_secondary: [], muscle_stabilizer: ["core"], equipment: "polia", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "10–15", rest_sec: 60, rir: "1–3",
    cues: "Cotovelos rente ao tronco, abrir as pontas da corda ao final, estender completamente, controlar a volta.",
    common_errors: "Cotovelos abrindo para frente; usar o peso do corpo por cima; amplitude parcial no final.",
    biomech: { plano: "sagital", rom: "completa de flexão a extensão", estabilidade: "muito alta — polia", comprimento: "tríceps medial/lateral em comprimento médio; tensão constante", curva: "sino (tensão constante)" },
    evidence_note: "Tensão contínua e isolamento seguro; ideal para volume final de tríceps." }),
  ex({ id: "paralelas", name_pt: "Paralelas (dips)", name_en: "Dips", muscle_primary: "peito", muscle_secondary: ["triceps", "delts_ant"], muscle_stabilizer: ["core"], equipment: "peso_corporal", movement_pattern: "empurrar_vertical", level: "avancado", compound: 1, rep_range: "6–12", rest_sec: 150, rir: "1–3",
    cues: "Tronco levemente inclinado à frente (ênfase peito) ou ereto (ênfase tríceps), descer até ombros abaixo dos cotovelos sem dor, subir sem travar os ombros.",
    common_errors: "Amplitude exagerada com dor no ombro; impulso de pernas; meio-arco.",
    biomech: { plano: "sagital", rom: "profunda, controlável", estabilidade: "moderada — cadeia suspensa", comprimento: "peitoral e tríceps em grande amplitude, bom alongamento no fundo", curva: "ascendente" },
    evidence_note: "Composto de peso corporal de alta demanda relativa — excelente quando tolerado; evitar com dor anterior no ombro." }),
  ex({ id: "extensao_lombar", name_pt: "Extensão lombar no banco romano", name_en: "45° Back Extension", muscle_primary: "eretores", muscle_secondary: ["gluteos", "posterior"], muscle_stabilizer: ["core"], equipment: "banco", movement_pattern: "dominante_quadril", level: "iniciante", compound: 0, rep_range: "10–15", rest_sec: 90, rir: "2–4",
    cues: "Quadril no apoio, coluna neutra, descer controlando até sentir o estiramento, subir até o tronco ficar alinhado — sem hiperestender.",
    common_errors: "Hiperextensão lombar no topo; descer rápido demais; usar impulso.",
    biomech: { plano: "sagital", rom: "moderada e controlada", estabilidade: "alta", comprimento: "eretores e isquiotibiais em comprimento alongado na descida", curva: "ascendente" },
    evidence_note: "Reforço específico de cadeia posterior e tolerância lombar com baixo custo de carga externa." }),
  ex({ id: "panturrilha_em_pe", name_pt: "Panturrilha em pé na máquina", name_en: "Standing Calf Raise", muscle_primary: "panturrilhas", muscle_secondary: [], muscle_stabilizer: ["core"], equipment: "maquina", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "8–15", rest_sec: 75, rir: "1–3",
    cues: "Amplitude completa com pausa embaixo (alongamento) e contração de 1s no topo, joelhos estendidos.",
    common_errors: "Meio-arco elástico; sem pausa; tronco inclinando para ajudar.",
    biomech: { plano: "sagital", rom: "completa, com foco excêntrico no alongamento", estabilidade: "muito alta", comprimento: "gastrocnêmio em comprimento longo com joelho estendido", curva: "ascendente" },
    evidence_note: "Gastrocnêmio treinado com joelho estendido; amplitude completa supera meia-amplitude para hipertrofia." }),
  ex({ id: "panturrilha_sentada", name_pt: "Panturrilha sentada", name_en: "Seated Calf Raise", muscle_primary: "panturrilhas", muscle_secondary: [], muscle_stabilizer: [], equipment: "maquina", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "10–20", rest_sec: 60, rir: "1–3",
    cues: "Joelhos a 90°, almofada sobre as coxas, amplitude completa com pausa no alongamento.",
    common_errors: "Amplitude elástica sem pausa; bounce no alongamento; sobrecarga excessiva com meio-arco.",
    biomech: { plano: "sagital", rom: "completa", estabilidade: "muito alta", comprimento: "sóleo isolado (joelho fletido encurta o gastrocnêmio)", curva: "ascendente" },
    evidence_note: "Sóleo isolado com o joelho flexionado — complemento indispensável à panturrilha em pé." }),
  ex({ id: "prancha", name_pt: "Prancha", name_en: "Plank", muscle_primary: "core", muscle_secondary: [], muscle_stabilizer: ["eretores"], equipment: "peso_corporal", movement_pattern: "core", level: "iniciante", compound: 0, rep_range: "30–60 s", rest_sec: 60, rir: "—",
    cues: "Antebraços no chão, corpo alinhado da cabeça aos calcanhares, glúteos e abdômen contraídos, respiração calma.",
    common_errors: "Quadril caindo ou subindo demais; prender a respiração; pescoço relaxado.",
    biomech: { plano: "sagital/core isometric", rom: "isométrica — sem movimento visível", estabilidade: "n/a — exercício de estabilidade por definição", comprimento: "core em contração isométrica submáxima", curva: "n/a (isométrico)" },
    evidence_note: "Resistência isométrica de core — base de estabilidade para todos os compostos; não substitui exercícios dinâmicos de flexão." }),
  ex({ id: "elevacao_pernas", name_pt: "Elevação de pernas suspenso", name_en: "Hanging Leg Raise", muscle_primary: "core", muscle_secondary: ["antebracos"], muscle_stabilizer: ["core"], equipment: "peso_corporal", movement_pattern: "core", level: "intermediario", compound: 0, rep_range: "8–15", rest_sec: 75, rir: "1–3",
    cues: "Pendurado, pelve levemente posteriorizada, elevar as pernas até a horizontal (ou joelhos ao peito), controlar a descida.",
    common_errors: "Balanço do corpo; quadril em anteriorização (perde trabalho de reto abdominal); excêntrica livre.",
    biomech: { plano: "sagital", rom: "ampla para o reto abdominal", estabilidade: "moderada — suspensão", comprimento: "reto abdominal alongado no fundo, curto no topo", curva: "ascendente" },
    evidence_note: "Flexão de quadril com reto abdominal sob carga progressiva — superior a abdominais parciais para sobrecarga do core anterior." }),
  ex({ id: "pullover_polia", name_pt: "Pullover na polia (retas)", name_en: "Straight-Arm Pulldown", muscle_primary: "costas", muscle_secondary: ["peito"], muscle_stabilizer: ["core"], equipment: "polia", movement_pattern: "isolamento", level: "iniciante", compound: 0, rep_range: "10–15", rest_sec: 90, rir: "1–3",
    cues: "Braços quase estendidos, puxar a barra em arco à frente das coxas, tronco levemente inclinado, cotovelos fixos.",
    common_errors: "Flexionar os cotovelos (vira puxada de bíceps); inclinar o tronco excessivamente; amplitude parcial.",
    biomech: { plano: "sagital", rom: "ampla, dorsal alongada no topo", estabilidade: "alta", comprimento: "grande dorsal em comprimento longo no topo — bom alongamento sob tensão", curva: "sino" },
    evidence_note: "Isolamento de grande dorsal com latíssimo em comprimento longo; alternativa de baixo custo articular." }),
];

const exStatements = EXERCISES.map((e) => ({
  sql: `INSERT OR REPLACE INTO exercises
  (id,name_pt,name_en,muscle_primary,muscle_secondary,muscle_stabilizer,equipment,movement_pattern,level,compound,rep_range,rest_sec,rir,cues,common_errors,biomech,evidence_note)
  VALUES (@id,@name_pt,@name_en,@muscle_primary,@muscle_secondary,@muscle_stabilizer,@equipment,@movement_pattern,@level,@compound,@rep_range,@rest_sec,@rir,@cues,@common_errors,@biomech,@evidence_note)`,
  args: {
    ...e,
    muscle_secondary: JSON.stringify(e.muscle_secondary),
    muscle_stabilizer: JSON.stringify(e.muscle_stabilizer),
    biomech: JSON.stringify(e.biomech),
  },
}));
await db.batch(exStatements, "write");

const EVIDENCE = [
  { title: "Effects of Resistance Training Frequency on Measures of Muscle Hypertrophy: A Systematic Review and Meta-Analysis",
    authors: "Schoenfeld BJ, Ogborn D, Krieger JW", year: 2016, doi: "10.1007/s40279-016-0543-8", pmid: null,
    url: "https://doi.org/10.1007/s40279-016-0543-8", study_type: "meta-analise",
    population: "Adultos treinados e destreinados; RT supervisionado",
    conclusion: "Frequência de ~2×/semana por grupamento tende a ser superior a 1×/semana; frequências ainda mais altas não mostram benefício adicional consistente para hipertrofia.",
    confidence: "alta", language: "en" },
  { title: "Dose-response relationship between weekly resistance training volume and increases in muscle mass: a systematic review and meta-analysis",
    authors: "Schoenfeld BJ, Ogborn D, Krieger JW", year: 2017, doi: "10.1080/02640414.2016.1210197", pmid: null,
    url: "https://doi.org/10.1080/02640414.2016.1210197", study_type: "meta-analise",
    population: "Adultos; diversos níveis de treinamento",
    conclusion: "Relação dose-resposta: maior volume semanal associado a maiores ganhos de massa muscular, embora a resposta seja heterogênea e individual.",
    confidence: "alta", language: "en" },
  { title: "A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults",
    authors: "Morton RW, Murphy KT, McKellar SR, et al.", year: 2018, doi: "10.1136/bjsports-2017-097608", pmid: null,
    url: "https://doi.org/10.1136/bjsports-2017-097608", study_type: "meta-analise",
    population: "Adultos saudáveis submetidos a treino resistido",
    conclusion: "Suplementação proteica aumenta massa e força; o plateau de benefício ocorre em torno de ~1,6 g/kg/dia de proteína total, com ampla variabilidade individual.",
    confidence: "alta", language: "en" },
  { title: "Position of the Academy of Nutrition and Dietetics, Dietitians of Canada, and the American College of Sports Medicine: Nutrition and Athletic Performance",
    authors: "Thomas DT, Erdman KA, Burke LM", year: 2016, doi: "10.1249/MSS.0000000000000852", pmid: null,
    url: "https://doi.org/10.1249/MSS.0000000000000852", study_type: "posicionamento",
    population: "Atletas e praticantes de exercício",
    conclusion: "Diretrizes de calorias, macronutrientes, hidratação e timing alimentar baseadas em evidência para desempenho e adaptação.",
    confidence: "alta", language: "en" },
  { title: "Single vs. multiple sets of resistance exercise: a meta-regression",
    authors: "Krieger JW", year: 2009, doi: null, pmid: null,
    url: "https://pubmed.ncbi.nlm.nih.gov/?term=Single+vs+multiple+sets+of+resistance+exercise+meta-regression+Krieger", study_type: "meta-analise",
    population: "Adultos; programas de treino resistido",
    conclusion: "Múltiplas séries produzem ganhos superiores a série única por exercício; a magnitude cresce com o volume — referência para a lógica de volume do motor. (Link de busca verificável no PubMed.)",
    confidence: "alta", language: "en" },
  { title: "Lengthened-position training and muscle hypertrophy — ensaios controlados recentes (busca ao vivo no PubMed)",
    authors: "Diversos autores (Maeo, Schoenfeld e colaboradores)", year: 2023, doi: null, pmid: null,
    url: "https://pubmed.ncbi.nlm.nih.gov/?term=lengthened+position+muscle+hypertrophy+resistance+training", study_type: "rct",
    population: "Adultos treinados",
    conclusion: "Evidência recente indica que treinar o músculo em comprimento alongado tende a produzir hipertrofia igual ou superior. Consulte a busca ao vivo — a base é atualizada dinamicamente no módulo Inteligência Científica.",
    confidence: "moderada", language: "en" },
];

await db.execute("DELETE FROM evidence");
await db.batch(
  EVIDENCE.map((e) => ({
    sql: `INSERT INTO evidence (title,authors,year,doi,pmid,url,study_type,population,conclusion,confidence,language)
  VALUES (@title,@authors,@year,@doi,@pmid,@url,@study_type,@population,@conclusion,@confidence,@language)`,
    args: e,
  })),
  "write"
);

const exCount = await db.execute("SELECT COUNT(*) n FROM exercises");
const evCount = await db.execute("SELECT COUNT(*) n FROM evidence");
console.log(`Seed concluído: ${exCount.rows[0].n} exercícios, ${evCount.rows[0].n} evidências.`);
await db.close();
