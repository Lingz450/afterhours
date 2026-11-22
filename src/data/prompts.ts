export type ClassicGameId = "truth" | "never" | "likely" | "rather";
export type ConnectionGameId =
  | "lies"
  | "knowme"
  | "together"
  | "bothsides"
  | "takes"
  | "meld"
  | "whosaid"
  | "rank";
export type GameId = ClassicGameId | ConnectionGameId;
export type Mode = GameId | "mix";
/** The party games, which share one round screen. */
export const partyGameIds: GameId[] = ["takes", "meld", "whosaid", "rank"];
export type Heat = "chill" | "bold" | "afterdark";
export type Kind = "truth" | "dare" | "never" | "likely" | "rather";
import limits from "./room-limits.json" with { type: "json" };
import { extraPrompts } from "./extra-prompts";
import { adultPrompts } from "./adult-prompts";
import { nightPrompts } from "./night-prompts";
import { morePrompts } from "./more-prompts";
import { naijaPrompts } from "./naija-prompts";
import { suppliedCouplesPrompts } from "./supplied-couples-prompts";
export interface Prompt {
  id: string;
  kind: Kind;
  heat: Heat;
  text: string;
  options?: [string, string];
  custom?: boolean;
  deep?: boolean;
  adult?: boolean;
  spicy?: boolean;
}

// Two is the least a game needs; anyone with the invite link can join up to the
// cap. Both Sides compares exactly two people, so it stays at two.
const groupPlayers = {
  players: `${limits.min}–${limits.max}`,
  min: limits.min,
  max: limits.max,
};
const twoPlayers = { players: "2", min: 2, max: 2 };
// Who Said It? needs two other lines to guess between, so it starts at three.
const threeUp = { players: `3–${limits.max}`, min: 3, max: limits.max };

export const games = [
  {
    id: "truth" as const,
    name: "Truth or Dare",
    short: "Truth\nor dare.",
    tagline: "Spill it. Or prove it.",
    description: "A little honesty. A little audacity.",
    color: "#f48b6d",
    ...groupPlayers,
    tag: "THE CLASSIC",
    group: "all",
  },
  {
    id: "never" as const,
    name: "Never Have I Ever",
    short: "Never have\nI ever.",
    tagline: "Oh, so you have?",
    description: "Turns out, everyone has a story.",
    color: "#c0aff2",
    ...groupPlayers,
    tag: "STORY TIME",
    group: "all",
  },
  {
    id: "likely" as const,
    name: "Most Likely To",
    short: "Most\nlikely to.",
    tagline: "Names will be named.",
    description: "You already know who it is.",
    color: "#d4e895",
    ...groupPlayers,
    tag: "THE GROUP CHAT",
    group: "crew",
  },
  {
    id: "rather" as const,
    name: "Would You Rather",
    short: "Would you\nrather?",
    tagline: "Pick your problem.",
    description: "Two choices. Absolutely no easy way out.",
    color: "#f0adc2",
    ...groupPlayers,
    tag: "PICK A SIDE",
    group: "all",
  },
  {
    id: "lies" as const,
    name: "Two Truths and a Lie",
    short: "Two truths.\nOne lie.",
    tagline: "Three stories. One doesn't add up.",
    description: "Write two true things and one lie. See if they can spot it.",
    color: "#e9bb79",
    ...groupPlayers,
    tag: "CALL MY BLUFF",
    group: "all",
  },
  {
    id: "knowme" as const,
    name: "How Well Do You Know Me?",
    short: "Know me\nthat well?",
    tagline: "Think you know my answer?",
    description: "One of you answers. The other guesses. Reveal together.",
    color: "#91c9d1",
    ...groupPlayers,
    tag: "READ MY MIND",
    group: "all",
  },
  {
    id: "together" as const,
    name: "We Belong Together",
    short: "We belong\ntogether.",
    tagline: "Find your rhythm. Talk it through.",
    description:
      "Choose privately, reveal your matches, then go a little deeper.",
    color: "#d8ac9d",
    ...groupPlayers,
    tag: "OUR KIND OF CONNECTION",
    group: "two",
  },
  {
    id: "bothsides" as const,
    name: "Both Sides",
    short: "Both\nsides.",
    tagline: "See how you see each other.",
    description:
      "Answer for yourself, then for your partner. Reveal where your views line up.",
    color: "#a7c8a0",
    ...twoPlayers,
    tag: "THE VIEW FROM HERE",
    group: "two",
  },
  {
    id: "takes" as const,
    name: "Hot Takes",
    short: "Hot\ntakes.",
    tagline: "Agree? Disagree? Say it.",
    description:
      "A bold opinion. Everyone picks how far they agree, then the room sees the split.",
    color: "#ff7a5c",
    ...groupPlayers,
    tag: "TAKE A SIDE",
    group: "all",
  },
  {
    id: "meld" as const,
    name: "Mind Meld",
    short: "Mind\nmeld.",
    tagline: "One word. Same wavelength?",
    description:
      "Everyone secretly types one word. Matching words score. Near misses are half the fun.",
    color: "#9aa8ff",
    ...groupPlayers,
    tag: "THINK ALIKE",
    group: "all",
  },
  {
    id: "whosaid" as const,
    name: "Who Said It?",
    short: "Who\nsaid it?",
    tagline: "Guess the writer.",
    description:
      "Everyone writes a line. The lines are shuffled, and you guess who wrote which.",
    color: "#dc9be4",
    ...threeUp,
    tag: "KNOW YOUR PEOPLE",
    group: "all",
  },
  {
    id: "rank" as const,
    name: "Rank It",
    short: "Rank\nit.",
    tagline: "Put them in order.",
    description:
      "Four things to rank in secret. See the room's order and who ranked most like you.",
    color: "#8fd9bd",
    ...groupPlayers,
    tag: "SETTLE IT",
    group: "all",
  },
];

export const heatLabels: Record<Heat, string> = {
  chill: "Chill",
  bold: "Bold",
  afterdark: "After dark",
};
export const heatDescriptions: Record<Heat, string> = {
  chill: "Easy laughs. A good place to start.",
  bold: "A few confessions. A little less filter.",
  afterdark: "Dating, chemistry, and things left unsaid. Everyone gets a pass.",
};

const content: Record<Heat, Record<Kind, string[]>> = {
  chill: {
    truth: [
      "What's the smallest inconvenience that can ruin your entire mood?",
      "What did you confidently believe for way too long?",
      "Which song are you defending even if the whole room boos?",
      "What's your most unnecessary recent purchase?",
      "What's the weirdest thing you have done to avoid small talk?",
      "What's a completely useless skill you're weirdly proud of?",
      "Which TV or film character would you date?",
      "What's the pettiest reason you have stopped liking someone?",
      "What's your most convincing excuse for leaving a party early?",
      "What's something you pretend to understand but really don't?",
      "What's your worst habit as a housemate?",
      "Which person here would you trust to plan your entire weekend?",
      "What's the most embarrassing thing your phone autocorrect has sent?",
      "What's a food opinion you know will start an argument?",
      "What's the biggest lie your social media tells about you?",
      "Which app should probably be taken off your phone?",
      "What's the strangest compliment you've ever received?",
      "What's your most dramatic reaction to a very minor problem?",
      "What are you still trying to get used to in adult life?",
      "What would your friends put on a warning label about you?",
      "What's the last thing you searched that needs some context?",
      "Which childhood rule did you immediately break as an adult?",
      "What's the most ridiculous hill you're willing to die on?",
      "What's something the other player would be surprised you're good at?",
    ],
    dare: [
      "Give a 20-second acceptance speech for an award you definitely don't deserve.",
      "Pitch the nearest object like it's the next billion-dollar idea.",
      "Invent a new handshake with a willing player. Name it.",
      "Do a dramatic movie-trailer voice for the next ordinary thing someone says.",
      "Make up a two-line theme song for the other player.",
      "Explain your job as if you're talking to someone from the year 1600.",
      "Describe your last shopping trip like a wildlife show.",
      "Describe your most-used emoji without naming it. The other player gets one guess.",
      "Give the other player a ridiculous but oddly accurate job title.",
      "Speak in questions until your next turn.",
      "Deliver a heartfelt apology to an object you recently mistreated.",
      "Do your best impression of someone trying to look busy at work.",
      "Let the other player choose a word you must casually use three times before your next turn.",
      "Make a luxury perfume advert for the nearest snack.",
      "Explain a dance move you just invented as if teaching it on the radio.",
      "Describe the person on your right as a weather forecast.",
      "Give a TED talk about why your favourite snack matters.",
      "Describe your most dramatic entrance like a sports commentator.",
      "Sing your next sentence as if you're in a musical.",
      "Create an overly serious slogan for this friend group.",
      "Talk like a sports commentator for the next 20 seconds.",
      "Try to make someone laugh using only your eyebrows.",
      "Give your best impression of your phone at one percent battery.",
      "Tell a very boring story like it's breaking news.",
    ],
    never: [
      "Never have I ever rehearsed a conversation and still messed it up.",
      "Never have I ever waved back at someone who was not waving at me.",
      "Never have I ever pretended to know a song and invented the lyrics.",
      "Never have I ever left a party without saying goodbye.",
      "Never have I ever spent more time picking a film than watching it.",
      "Never have I ever looked for my phone while holding it.",
      "Never have I ever practised an argument in the shower.",
      "Never have I ever gone somewhere just for the food.",
      "Never have I ever pretended my camera was broken on a call.",
      "Never have I ever laughed at a joke I didn't understand.",
      "Never have I ever cancelled plans and felt immediate relief.",
      "Never have I ever read a message in the notification to avoid opening it.",
      "Never have I ever stalked a restaurant menu before being invited.",
      "Never have I ever sent a screenshot to the person in the screenshot.",
      "Never have I ever worn an outfit just for a photo.",
      "Never have I ever started a hobby by buying all the equipment.",
      "Never have I ever said “on my way” while still getting dressed.",
      "Never have I ever pretended not to see someone in public.",
      "Never have I ever kept watching a terrible show just to complain about it.",
      "Never have I ever eaten something clearly labelled for someone else.",
      "Never have I ever forgotten someone’s name immediately after hearing it.",
      "Never have I ever talked to a pet in a completely different voice.",
      "Never have I ever had an online shopping parcel arrive as a surprise to myself.",
      "Never have I ever said “we should do this again” and meant absolutely nothing.",
    ],
    likely: [
      "Who is most likely to become best friends with a stranger in the queue?",
      "Who is most likely to turn a five-minute story into a three-part series?",
      "Who is most likely to accidentally start a group-chat argument?",
      "Who is most likely to pack for a weekend like they're moving countries?",
      "Who is most likely to get lost with the navigation on?",
      "Who is most likely to adopt a hobby and make it their entire personality?",
      "Who is most likely to organise a trip and then be the last to arrive?",
      "Who is most likely to have a secret talent nobody saw coming?",
      "Who is most likely to survive on charm and absolutely no preparation?",
      "Who is most likely to have a spreadsheet for something completely unnecessary?",
      "Who is most likely to become a regular somewhere after going once?",
      "Who is most likely to win an argument they know they're wrong about?",
      "Who is most likely to cry at an advert?",
      "Who is most likely to disappear at a party and come back with food?",
      "Who is most likely to send a voice note that needs chapters?",
      "Who is most likely to accidentally go viral?",
      "Who is most likely to convince everyone a terrible idea is a great idea?",
      "Who is most likely to befriend the person interviewing them?",
      "Who is most likely to have an emergency snack at all times?",
      "Who is most likely to arrive overdressed and stand by it?",
      "Who is most likely to forget the plan they made?",
      "Who is most likely to keep a completely useless souvenir for ten years?",
      "Who is most likely to turn a casual game into a competitive sport?",
      "Who is most likely to know the gossip before everyone else?",
    ],
    rather: [
      "Your group chat becomes a book|Your camera roll becomes a museum exhibition",
      "Always arrive an hour early|Always arrive twenty minutes late",
      "Free flights forever, middle seats only|Free hotels forever, no room service",
      "Your thoughts get subtitles|A soundtrack announces your mood",
      "Dinner with your future self|One hour with your younger self",
      "Be famous for something embarrassing|Be brilliant at something nobody sees",
      "Only voice notes for a year|Only texts with no punctuation for a year",
      "Find your dream home in the wrong city|Find your dream job with a terrible commute",
      "Always know when someone is lying|Always know what someone really means",
      "Every photo is slightly blurry|Every voice note starts with ten seconds of silence",
      "Host every party|Clean up after every party",
      "Never queue again|Never get stuck in traffic again",
      "Win every argument but lose your voice after|Lose every argument but always get the last word",
      "Every meal is your favourite meal|Every meal is something you've never tried",
      "Live in a city that never sleeps|Live somewhere with no phone signal",
      "Know how every film ends|Forget every film so you can watch it again",
      "Be wildly overdressed everywhere|Wear the exact same outfit every day",
      "Have your dream wardrobe|Have your dream kitchen",
      "Your laugh sounds like a car alarm|You clap whenever you sneeze",
      "Lose your saved passwords|Lose every playlist you have made",
      "Remember every name|Never forget where you put anything",
      "An extra day off every week|Two extra hours every evening",
      "Speak every language|Play every instrument",
      "A last-minute trip with no plan|A well-planned trip with no surprises",
    ],
  },
  bold: {
    truth: [
      "What's a red flag you once convinced yourself was charming?",
      "What's the most calculated thing you have done to get someone’s attention?",
      "What compliment do you still think about?",
      "What opinion would you change if your crush disagreed with you?",
      "What's one thing you wish people would ask you about?",
      "Have you ever been the problem in the story you were telling?",
      "What's something you said you were over, but were absolutely not over?",
      "How have you changed since your old friends last saw you?",
      "What's the longest you have waited before replying on purpose?",
      "What's an apology you owe but have not given yet?",
    ],
    dare: [
      "Give the other player a real compliment, if they're happy to hear it.",
      "Describe your dating life as a one-star restaurant review.",
      "Let the other player write a six-word dating bio for you. Read it out. No posting.",
      "Demonstrate your go-to move when you spot someone attractive across a room.",
      "Try to persuade the other player to agree with your most controversial, harmless opinion.",
      "Give a toast to your most questionable decision this year.",
      "Describe your flirting style using a made-up character. The other player gets one guess.",
      "Give your past self a 20-second intervention.",
      "Say one kind thing you have thought about someone here but never said.",
      "Describe your ideal date as an overdramatic film pitch.",
    ],
    never: [
      "Never have I ever posted a story for exactly one person to see.",
      "Never have I ever kept a conversation going just for the attention.",
      "Never have I ever checked who viewed my story more than once.",
      "Never have I ever had a crush on someone in my friend group.",
      "Never have I ever gone on a date just because I was bored.",
      "Never have I ever said I was fine when I was quietly writing a speech.",
      "Never have I ever liked someone more because they were unavailable.",
      "Never have I ever rewritten a message at least five times.",
      "Never have I ever pretended to be busy to look more interesting.",
      "Never have I ever missed someone I didn't want to date again.",
    ],
    likely: [
      "Who is most likely to fall in love on a three-day holiday?",
      "Who is most likely to give perfect dating advice and ignore it themselves?",
      "Who is most likely to have a secret admirer and not notice?",
      "Who is most likely to reply to a message three business days later?",
      "Who is most likely to romanticise a very brief encounter?",
      "Who is most likely to talk their way out of an awkward date?",
      "Who is most likely to say “I am done dating” and meet someone tomorrow?",
      "Who is most likely to turn a situationship into a character-building experience?",
      "Who is most likely to remember a tiny detail you mentioned months ago?",
      "Who is most likely to be someone’s “one that got away”?",
    ],
    rather: [
      "Your ex writes your dating bio|Your parents pick your profile photos",
      "Read your last awkward message out loud|Explain your most embarrassing saved photo",
      "A perfect first date, no second date|A terrible first date, incredible relationship",
      "Know what every ex really thinks of you|Know what every friend thought when they first met you",
      "Date someone with your exact personality|Date your complete opposite",
      "Receive an honest rejection immediately|Get polite replies for a month",
      "Your worst date becomes a podcast|Your worst haircut becomes a meme",
      "A surprise party with everyone you know|A quiet weekend with your three favourite people",
      "Say exactly how you feel every time|Never know if someone feels the same way",
      "Be remembered as mysterious|Be remembered as impossible to forget",
    ],
  },
  afterdark: {
    truth: [
      "What tiny, completely ordinary thing do you find unexpectedly attractive?",
      "What's a dating rule you confidently announced and then immediately broke?",
      "What's the difference between your type on paper and your type in real life?",
      "What's the most obvious hint you've ever completely missed?",
      "When was the last time chemistry made you forget common sense?",
      "What's something you wish people understood about dating you?",
      "What's a romantic gesture you would never admit you want?",
      "What's the most dangerous sentence an ex could text you?",
    ],
    dare: [
      "Read “your delivery has arrived” like it's the most romantic line ever written.",
      "Describe your ideal romantic evening using only five words.",
      "Make up the most overconfident opening line you would never actually use.",
      "Make up a romantic film title about the other player, if they're happy with it.",
      "Pretend you're entering a party in slow motion.",
      "Recreate the moment you realise a date is going surprisingly well.",
      "Act out a polite but savage breakup. Don't use real names.",
      "Make your best case for why someone should ask you on a second date.",
    ],
    never: [
      "Never have I ever kissed someone and immediately wanted to tell the group chat.",
      "Never have I ever had chemistry with someone I knew was a terrible idea.",
      "Never have I ever saved a message because it made me feel something.",
      "Never have I ever gone back to someone after announcing I was done.",
      "Never have I ever imagined a whole relationship after one conversation.",
      "Never have I ever got dressed up while insisting it was “nothing serious”.",
      "Never have I ever stayed up until sunrise talking to someone I liked.",
      "Never have I ever had a first kiss that deserved a second take.",
    ],
    likely: [
      "Who is most likely to have a film-worthy first kiss story?",
      "Who is most likely to accidentally flirt when they're just being friendly?",
      "Who is most likely to make someone forget their carefully rehearsed opening line?",
      "Who is most likely to book a romantic trip before defining the relationship?",
      "Who is most likely to turn a casual coffee into a six-hour date?",
      "Who is most likely to be secretly sentimental?",
      "Who is most likely to write a message that makes someone blush?",
      "Who is most likely to believe in “right person, wrong time”?",
    ],
    rather: [
      "Unbelievable chemistry, terrible timing|Perfect timing, chemistry that grows slowly",
      "A long-distance romance that feels real|Someone nearby who never quite lets you in",
      "A handwritten love letter|A playlist with an explanation for every song",
      "Be the one who says it first|Wait and wonder if they ever will",
      "A first kiss in the rain|A first kiss nobody saw coming",
      "Fall for your best friend|Fall for someone you initially couldn't stand",
      "One unforgettable evening|A hundred quietly lovely mornings",
      "Know how your love story ends|Relive your favourite moment without knowing what follows",
    ],
  },
};

export const prompts: Prompt[] = [
  ...(Object.entries(content) as [Heat, Record<Kind, string[]>][]).flatMap(
    ([heat, kinds]) =>
      (Object.entries(kinds) as [Kind, string[]][]).flatMap(([kind, texts]) =>
        texts.map((text, i) => ({
          id: `${heat}-${kind}-${i}`,
          kind,
          heat,
          text: kind === "rather" ? "Would you rather…" : text,
          ...(kind === "rather"
            ? { options: text.split("|") as [string, string] }
            : {}),
        })),
      ),
  ),
  ...extraPrompts,
  ...adultPrompts,
  ...nightPrompts,
  ...morePrompts,
  ...naijaPrompts,
  ...suppliedCouplesPrompts,
];

export const heatRank: Record<Heat, number> = {
  chill: 0,
  bold: 1,
  afterdark: 2,
};
export const promptText = (p: Prompt) =>
  p.options ? p.options.join(" / ") : p.text;
