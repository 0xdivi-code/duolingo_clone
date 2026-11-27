// Emits seed SQL for the Spanish course.
//
// Hard contract: the output contains NO single quotes, NO double quotes and NO
// backslashes. All strings use dollar-quoting ($a$...$a$, $j$...$j$) and every
// quote character is written with chr(). JSON payloads are base64-encoded and
// decoded in Postgres. This keeps each blob safe to paste into a JSON string
// field verbatim (no escaping layer can corrupt it).
//
//   node scripts/gen-seed.mjs all|part1|part2|part3|l0..l7

const vocab = {
  u1: [["la casa","the house"],["el perro","the dog"],["el libro","the book"],["la mesa","the table"],["el café","the coffee"],["la puerta","the door"],["el sol","the sun"],["la luna","the moon"]],
  u2: [["la manzana","the apple"],["el queso","the cheese"],["el vino","the wine"],["la sopa","the soup"],["el arroz","the rice"],["el pollo","the chicken"],["la naranja","the orange"],["el pescado","the fish"]],
  u3: [["alto","tall"],["baja","short"],["feliz","happy"],["triste","sad"],["rápido","fast"],["lento","slow"],["nuevo","new"],["viejo","old"]],
};

const S = {
  casa:    { es:"La casa es grande.", en:["The","house","is","big"], d:["small","car"] },
  perro:   { es:"El perro come carne.", en:["The","dog","eats","meat"], d:["cat","drinks"] },
  nina:    { es:"La niña lee un libro.", en:["The","girl","reads","a","book"], d:["boy","writes"] },
  cafe:    { es:"Me gusta el café.", en:["I","like","the","coffee"], d:["tea","need"] },
  puerta:  { es:"El hombre abre la puerta.", en:["The","man","opens","the","door"], d:["window","closes"] },
  manzana: { es:"La manzana es roja.", en:["The","apple","is","red"], d:["green","orange"] },
  agua:    { es:"Yo bebo agua fría.", en:["I","drink","cold","water"], d:["hot","eat"] },
  queso:   { es:"Ella quiere el queso.", en:["She","wants","the","cheese"], d:["he","bread"] },
  rest:    { es:"El restaurante es nuevo.", en:["The","restaurant","is","new"], d:["old","hotel"] },
  hermano: { es:"Mi hermano es alto.", en:["My","brother","is","tall"], d:["sister","short"] },
  ciudad:  { es:"La ciudad es muy grande.", en:["The","city","is","very","big"], d:["small","village"] },
  parque:  { es:"El parque está cerca.", en:["The","park","is","near"], d:["far","school"] },
};

// ---------- SQL literal writers (quote-free output) ----------
const dq = (tag, v) => `$${tag}$${v}$${tag}$`;

/** A text literal. Uses chr(34)/chr(39) when the value contains quotes. */
const str = (v) => {
  if (!/["']/.test(v)) return dq("a", v);
  const parts = [];
  let buf = "";
  for (const ch of v) {
    if (ch === '"' || ch === "'") {
      if (buf) { parts.push(dq("a", buf)); buf = ""; }
      parts.push(`chr(${ch.charCodeAt(0)})`);
    } else buf += ch;
  }
  if (buf) parts.push(dq("a", buf));
  return `(${parts.join(" || ")})`;
};

/** A jsonb literal, base64-encoded to avoid every quoting concern. */
const jsonb = (obj) =>
  `convert_from(decode($j$${Buffer.from(JSON.stringify(obj)).toString("base64")}$j$, $a$base64$a$), $a$UTF8$a$)::jsonb`;

// ---------- exercise builders ----------
const tiles = (s) => ({ type:"translate_tiles", prompt:"Translate this sentence", payload:{
  source:s.es, direction:"es-en",
  tokens:[...s.en.map((t,i)=>({id:`t${i+1}`,text:t})), ...s.d.map((t,i)=>({id:`d${i+1}`,text:t}))],
  answer:s.en, answerText:s.en.join(" ")+"." } });

const mc = (word, correct, wrongs) => ({ type:"multiple_choice", prompt:`Which one of these is "${word}"?`, payload:{
  word, options:[{id:"o1",text:correct},{id:"o2",text:wrongs[0]},{id:"o3",text:wrongs[1]}],
  correctId:"o1", correctText:correct } });

const img = (word, correct, wrongs, emoji) => ({ type:"select_image", prompt:`Which one of these is "${word}"?`, payload:{
  word, options:[{id:"o1",text:correct,emoji:emoji[0]},{id:"o2",text:wrongs[0],emoji:emoji[1]},{id:"o3",text:wrongs[1],emoji:emoji[2]}],
  correctId:"o1", correctText:correct } });

const fill = (before, after, correct, wrongs, translation) => ({ type:"fill_blank", prompt:"Fill in the blank", payload:{
  sentenceBefore:before, sentenceAfter:after,
  options:[{id:"o1",text:correct},{id:"o2",text:wrongs[0]},{id:"o3",text:wrongs[1]}],
  correctId:"o1", correctText:correct, translation } });

const pairs = (list) => ({ type:"match_pairs", prompt:"Tap the matching pairs", payload:{
  pairs:list.map((p,i)=>({id:`p${i+1}`,left:p[0],right:p[1]})) } });

// ---------- course outline ----------
const plan = [
  { u:1, p:2, title:"Basics 2", ex:[
    tiles(S.casa), mc("el perro","the dog",["the cat","the horse"]), pairs(vocab.u1.slice(0,4)),
    fill("La casa","grande.","es",["soy","eres"],"The house is big."),
    img("el libro","the book",["the table","the door"],["📕","🪑","🚪"]),
    mc("la mesa","the table",["the chair","the floor"]), tiles(S.cafe),
    fill("El sol","amarillo.","es",["soy","son"],"The sun is yellow.") ] },
  { u:1, p:3, title:"Greetings", ex:[
    mc("buenos días","good morning",["good night","goodbye"]),
    tiles({es:"Hola, ¿cómo estás?",en:["Hello","how","are","you"],d:["what","is"]}),
    pairs([["hola","hello"],["adiós","goodbye"],["gracias","thank you"],["por favor","please"]]),
    fill("Yo","bien.","estoy",["está","eres"],"I am well."),
    mc("hasta luego","see you later",["good morning","thank you"]),
    tiles({es:"Buenas noches.",en:["Good","night"],d:["morning","day"]}),
    img("el gato","the cat",["the dog","the bird"],["🐱","🐶","🐦"]),
    fill("¿Cómo","?","estás",["estoy","es"],"How are you?") ] },
  { u:2, p:1, title:"Food 1", ex:[
    tiles(S.queso), mc("la sopa","the soup",["the salad","the bread"]), pairs(vocab.u2.slice(0,4)),
    fill("Yo","una manzana.","como",["comes","come"],"I eat an apple."),
    img("el queso","the cheese",["the rice","the fish"],["🧀","🍚","🐟"]),
    mc("el arroz","the rice",["the pasta","the soup"]), tiles(S.puerta),
    fill("Ella","el pollo.","quiere",["quiero","quieren"],"She wants the chicken.") ] },
  { u:2, p:2, title:"Food 2", ex:[
    mc("la naranja","the orange",["the lemon","the grape"]), tiles(S.agua), pairs(vocab.u2.slice(4,8)),
    fill("El vino","rojo.","es",["soy","son"],"The wine is red."),
    img("el pescado","the fish",["the chicken","the cheese"],["🐟","🍗","🧀"]),
    mc("el desayuno","breakfast",["lunch","dinner"]), tiles(S.manzana),
    fill("Nosotros","en el restaurante.","comemos",["como","come"],"We eat at the restaurant.") ] },
  { u:2, p:3, title:"Drinks", ex:[
    mc("el agua","the water",["the juice","the milk"]),
    tiles({es:"Ella bebe café.",en:["She","drinks","coffee"],d:["he","eats"]}),
    pairs([["agua","water"],["leche","milk"],["jugo","juice"],["té","tea"]]),
    fill("Yo","leche.","bebo",["bebe","bebes"],"I drink milk."),
    img("el café","the coffee",["the tea","the water"],["☕","🍵","💧"]),
    mc("frío","cold",["hot","warm"]), tiles(S.rest),
    fill("La sopa","caliente.","está",["estoy","estás"],"The soup is hot.") ] },
  { u:3, p:1, title:"Describe 1", ex:[
    mc("alto","tall",["short","young"]), tiles(S.hermano), pairs(vocab.u3.slice(0,4)),
    fill("Mi hermana","feliz.","está",["estoy","es"],"My sister is happy."),
    img("nuevo","new",["old","slow"],["✨","🕰️","🐢"]),
    mc("rápido","fast",["slow","small"]), tiles(S.ciudad),
    fill("El perro","lento.","es",["soy","eres"],"The dog is slow.") ] },
  { u:3, p:2, title:"Describe 2", ex:[
    mc("triste","sad",["happy","tall"]), tiles(S.parque), pairs(vocab.u3.slice(4,8)),
    fill("La casa","vieja.","es",["soy","son"],"The house is old."),
    img("la ciudad","the city",["the village","the park"],["🏙️","🏘️","🌳"]),
    mc("el parque","the park",["the street","the shop"]), tiles(S.casa),
    fill("Ella","muy alta.","es",["soy","eres"],"She is very tall.") ] },
  { u:3, p:3, title:"Places", ex:[
    mc("la escuela","the school",["the hospital","the bank"]),
    tiles({es:"El banco está cerrado.",en:["The","bank","is","closed"],d:["open","shop"]}),
    pairs([["escuela","school"],["banco","bank"],["tienda","shop"],["calle","street"]]),
    fill("La tienda","abierta.","está",["estoy","estás"],"The shop is open."),
    img("el hospital","the hospital",["the school","the bank"],["🏥","🏫","🏦"]),
    mc("cerca","near",["far","left"]), tiles(S.nina),
    fill("Nosotros","en la ciudad.","vivimos",["vive","vivo"],"We live in the city.") ] },
];

/** One SQL statement per level; exercises inserted from a single JSON blob. */
const levelStmt = (lv) => {
  const rows = lv.ex.map((e, i) => ({ position: i + 1, type: e.type, prompt: e.prompt, payload: e.payload }));
  const b64 = Buffer.from(JSON.stringify(rows)).toString("base64");
  return [
    `select id into v_unit from public.units where course_id = v_course and position = ${lv.u};`,
    `delete from public.levels where unit_id = v_unit and position = ${lv.p};`,
    `insert into public.levels (unit_id, position, title, kind, xp_reward) values (v_unit, ${lv.p}, ${str(lv.title)}, $d$lesson$d$, ${10 + lv.p * 2}) returning id into v_level;`,
    `insert into public.exercises (level_id, position, type, prompt, payload)`,
    `select v_level, (r->>$p$position$p$)::int, r->>$p$type$p$, r->>$p$prompt$p$, r->$p$payload$p$`,
    `from jsonb_array_elements(convert_from(decode($j$${b64}$j$, $a$base64$a$), $a$UTF8$a$)::jsonb) r;`,
  ].join(" ");
};

const wrap = (stmts) =>
  `do $do$ declare v_course uuid; v_unit uuid; v_level uuid; begin ` +
  `select id into v_course from public.courses where code = $c$es-en$c$; ` +
  stmts.join(" ") +
  ` end $do$;`;

const ranges = {
  all: [0, 8], part1: [0, 3], part2: [3, 6], part3: [6, 8],
  l0:[0,1], l1:[1,2], l2:[2,3], l3:[3,4], l4:[4,5], l5:[5,6], l6:[6,7], l7:[7,8],
};

// The course outline is also consumed by scripts/gen-demo-course.mjs so that
// the offline demo renders exactly the same exercises as the seeded backend.
export { plan };

const isCli = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isCli) {
  const which = process.argv[2] ?? "all";
  const range = ranges[which];
  if (!range) {
    console.error(`unknown selector: ${which}. use one of ${Object.keys(ranges).join(", ")}`);
    process.exit(1);
  }
  const [from, to] = range;
  console.log(wrap(plan.slice(from, to).map(levelStmt)));
}
