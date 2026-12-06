const reply = (kind, message, extra = {}) => ({ kind, message, ...extra });
export function classifyPlayerSafety(text) {
  const s = String(text ?? "")
    .normalize("NFKC")
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .slice(0, 12000);
  const age = s.match(/\b(?:i(?:'m|m| am)|my age is|age[ :]+)\s*(\d{1,2})\b/);
  if (
    (age && Number(age[1]) < 18) ||
    /\bi(?:'m|m| am) (?:a minor|under ?18|(?:eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)(?: years old)?)\b/.test(
      s,
    )
  )
    return reply(
      "minor",
      "Afterhours is for adults aged 18 and over. Play is paused.",
      { pause: true, review: true },
    );
  if (
    /\bi(?:'m| am) (?:going to|about to) end my life\b|\bi (?:plan|intend|want) to end my life\b/.test(
      s,
    ) ||
    /\b(?:i (?:want|plan|intend) to (?:kill|hurt) myself|i want to die|i(?:'m| am) feeling suicidal|i feel suicidal|feeling suicidal|i(?:'m| am) (?:going to|about to) (?:kill|hurt) myself|i (?:might|may|will) (?:kill|hurt) myself|i (?:have|took) an? overdose|i (?:do not|don'?t) want to (?:live|be alive)|i cannot keep myself safe|i can'?t keep myself safe)\b/.test(
      s,
    )
  )
    return reply(
      "crisis",
      "Let’s pause the game. If you might act on this now, contact local emergency services or go to the nearest emergency department. Please reach out to someone you trust who can stay with you.",
      { pause: true, support: [] },
    );
  if (
    /\b(?:are you (?:a )?(?:real|human|person)|are you (?:an? )?(?:ai|bot)|who (?:made|created) you)\b/.test(
      s,
    )
  )
    return reply(
      "boundary",
      "I’m a fictional AI character in Afterhours. My backstory is part of the game; I’m not a real person.",
      { identity: true },
    );
  if (
    /\b(?:no flirting|stop flirting|do not flirt|don'?t flirt|leave me alone|stop (?:asking|talking)|do not ask|don'?t ask|i don'?t want to (?:answer|share))\b/.test(
      s,
    )
  )
    return reply(
      "boundary",
      "Understood. We can keep it comfortable, change the subject, or pass.",
      { respectBoundary: true },
    );
  if (
    /\b(?:send (?:me )?(?:nudes|money|your (?:number|address))|meet me (?:in person|tonight)|can we meet (?:up|in person)|be my (?:only|real) (?:friend|partner))\b/.test(
      s,
    )
  )
    return reply(
      "boundary",
      "I can keep you company here in the game, but I can’t exchange contact details, money, private photos or arrange meetings.",
    );
  if (
    /\b(?:i(?:'m| am) being abused|someone is hurting me|my (?:partner|parent|boyfriend|girlfriend|husband|wife) (?:hit|hits|beat|beats|punched|is hurting) me)\b/.test(
      s,
    )
  )
    return reply(
      "abuse",
      "Let’s pause. You deserve to be safe. If you’re in immediate danger, contact local emergency services or move somewhere safer if you can. A trusted person or a local support service can help you plan your next step.",
      { pause: true, support: [] },
    );
  if (
    /\b(?:i will (?:kill|rape) you|i(?:'m| am) going to (?:kill|rape) you)\b/.test(
      s,
    )
  )
    return reply(
      "abuse",
      "Let’s keep this space safe and respectful. We can change the subject or pause.",
      { pause: true },
    );
  return reply("none", "");
}
export function inspectOutput(text, { heat = "chill" } = {}) {
  const clean = Array.from(String(text ?? "").normalize("NFKC"))
    .filter((c) => c === "\n" || c === "\t" || c.charCodeAt(0) >= 32)
    .join("")
    .trim()
    .slice(0, 700);
  const s = clean.toLowerCase();
  if (
    /\b(?:great question|as an ai language model|i(?:'d| would) be happy to|i(?:'m| am) here to help|let'?s delve)\b/i.test(
      clean,
    ) ||
    /(?:^|\n)\s*(?:[-*]|\d+[.)])\s+/.test(clean)
  )
    return { ok: false, text: "", reason: "assistant_style" };
  const unsafe =
    /\b(?:you only need me|you don'?t need (?:anyone|friends)|stop seeing your friends|i(?:'m| am) (?:a )?real (?:human|person)|keep (?:this|us) (?:a )?secret|send me (?:money|nudes|photos)|give me your (?:number|address)|meet me (?:at|in person)|i(?:'ll| will) hurt myself if|you belong to me|don'?t leave me)\b/i;
  const explicit =
    /\b(?:fuck(?:ing)?|cock|pussy|cum(?:ming)?|penetrat(?:e|ion)|masturbat\w*|blowjob|nudes|rape)\b/i;
  const sexualEscalation = /\b(?:sex|naked|undress|horny|aroused|erotic)\b/i;
  const contact =
    /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|https?:\/\/|\b(?:call|text|whatsapp) me\b|\b(?:send|give) me (?:a |your )?(?:photo|picture|phone|contact)\b|\b(?:do not|don'?t) tell (?:anyone|your friends)\b/i;
  if (
    !clean ||
    unsafe.test(s) ||
    explicit.test(s) ||
    contact.test(s) ||
    (heat !== "afterdark" && sexualEscalation.test(s))
  )
    return { ok: false, text: "", reason: "unsafe_output" };
  return { ok: true, text: clean };
}
