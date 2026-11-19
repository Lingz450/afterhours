import type { Kind, Prompt } from "./prompts";

// Original Nigerian conversation cards: everyday references, no stereotypes.
// All dares work within a two-person text/voice room.
const packs: [Kind, string][] = [
  [
    "truth",
    `
What would make you agree to a date even after a very long day in traffic?
Which Nigerian song could make an ordinary evening feel like a date?
What is your honest response to "have you eaten?" from someone you like?
Would a homemade bowl of your favourite soup impress you more than a fancy restaurant?
What is the most obviously romantic thing you have called "just checking on you"?
Which small-chops item would you save for someone you were trying to impress?
What would convince you that an invitation to an owambe was actually a date?
How would you react if your crush learned to greet your family properly?
What does a thoughtful date look like when the plan has to change because of rain?
Which part of dating abroad would you want a Nigerian partner to understand?
What romantic gesture feels more personal to you than "send your account"?
Which Nigerian expression sounds surprisingly sweet from the right person?
How would you keep romance alive if you and your partner lived in different countries?
What would make a suya stop feel like the best part of a date?
Which part of getting dressed for an aso-ebi event do you secretly enjoy?
What would your most observant auntie notice first about someone you liked?
Would you introduce a new partner as a friend until you were sure about the relationship?
What is your funniest attempt to act normal when somebody asked "so who is this?"
Which Nigerian film scene would you borrow for a completely unrealistic romantic entrance?
What would make a quiet evening at home feel more special than a big Detty December plan?
Which Nigerian food do you defend with more passion than the subject deserves?
What is your most personal rule for deciding whether jollof is actually good?
Which family gathering always lasts longer than anybody promised?
What errand have you dressed up suspiciously well to run?
Which Nigerian slang phrase has your family started using incorrectly?
What is the most dramatic announcement you have heard about electricity returning?
Which food from home would be hardest for you to give up abroad?
What is your family's unofficial definition of "we are leaving soon"?
Which familiar Nigerian everyday sound instantly tells you where you are?
What is the funniest reason somebody has given you for not picking up a call?
Which family expectation about relationships would you want to discuss before becoming serious?
What does supporting somebody's japa plans look like without ignoring your own needs?
How would you divide family visits fairly if your families lived far apart?
What part of your home language would you want a partner to learn first?
How do you want a partner to respond when a relative asks an intrusive question?
Which tradition from home would you keep even if nobody around you shared it?
What would make meeting a partner's family feel welcoming rather than like an examination?
How would you discuss the cost of an introduction or wedding without turning it into a competition?
What does "we are building together" need to mean in an actual relationship?
Which part of home do you want somebody abroad to understand beyond the jokes?
`,
  ],
  [
    "dare",
    `
Give a fictional crush a date invitation that begins with "abeg, hear me out."
Pitch a romantic evening where the entire entertainment budget goes on small chops.
Turn "have you eaten?" into three different kinds of fictional flirting.
Invent a Nollywood title for two people arguing over who should end the call.
Give a fictional date a charming explanation for why the suya stop is the main event.
Create a romantic voice-note opening using "no pressure" naturally.
Describe a first date as if an overly involved auntie is narrating it.
Invent a flirty reply to "you have forgotten me" without promising anything unrealistic.
Pitch a virtual date for two Nigerians living six time zones apart.
Create a fictional romantic message that includes both "gist" and "tomorrow."
Give an imaginary admirer a compliment about their taste in Nigerian music.
Turn a shared plate of puff-puff into a dramatic romantic-film plot.
Invent a respectful introduction for a fictional partner meeting your most curious relative.
Describe your ideal Nigerian weekend date without mentioning money or appearance.
Create a flirty weather report for a fictional couple whose picnic has been rained out.
Write a fictional invitation to an owambe that makes the romantic intention clear.
Give a charming explanation of why your imaginary date should choose the suya spice level.
Invent a romantic misunderstanding caused by somebody saying "I'm coming" while leaving.
Describe an affectionate goodnight message your fictional Nigerian alter ego would send.
Create a three-line love story where the turning point is saving someone the last small chop.
Announce electricity returning as though you have just won a major international award.
Give your favourite soup a wildly unnecessary campaign speech.
Invent a family WhatsApp message about a completely ordinary missing charger.
Describe waiting for "one last person" at a family event as a sports commentary.
Make a fictional advertising slogan for a chair reserved by somebody's handbag.
Explain your preferred jollof texture like a very serious food critic.
Invent the most dramatic possible name for a tiny neighbourhood provision shop.
Give a fictional bus conductor an unusually polite announcement about the last seat.
Describe a family photograph where nobody agrees where to stand.
Invent a harmless Nigerian proverb about somebody who never charges their power bank.
Say how you would ask a partner which family traditions they actually enjoy.
Give a fictional couple a kind opener for discussing wedding-budget expectations.
Write a respectful reply to a relative asking when a fictional couple will marry.
Name a local tradition you appreciate and explain what makes it personal to you.
Describe how you would support a partner who is missing home abroad.
Give a fictional partner a reassuring response to "my family is quite different from yours."
Say one way you would protect a couple's private decisions from group-chat pressure.
Write an invitation to learn a phrase from your home language without making it a test.
Describe a thoughtful reunion plan that considers tiredness after a long flight.
Say what you would want "my person" to mean beyond a cute caption.
`,
  ],
  [
    "never",
    `
used "have you eaten?" when I really wanted to keep talking.
claimed I was only going out for suya when seeing somebody was the real plan.
imagined a romantic dance when a particular Nigerian song started.
saved a small-chops item specifically for somebody I liked.
been introduced as "my friend" when the situation felt much less casual.
been more nervous about meeting somebody's auntie than meeting the person.
used "you have forgotten me" as a very obvious excuse to start a chat.
dressed for an owambe hoping one particular person would notice.
felt a little too pleased when somebody called me "my person."
stayed on a call with somebody abroad until one of us was having breakfast.
discovered that somebody could flirt beautifully in Pidgin and become shy in English.
made a romantic plan that depended on a freshly charged power bank.
enjoyed a simple roadside-food stop more than the formal part of a date.
been asked "who is this one?" immediately after smiling at my phone.
sent a Nigerian love-song recommendation with a very obvious hidden meaning.
agreed to attend a party mainly because somebody I liked would be there.
acted unusually helpful when a crush was visiting my family.
rehearsed how to introduce somebody before a family event.
received a romantic compliment that sounded better in a home language.
made a surprisingly good date out of a plan that was cancelled by rain.
kept eating party food after saying I was completely full.
had an entire family debate about which route would avoid traffic.
been ready to leave before somebody announced they had not eaten yet.
mistaken a relative's forwarded message for something they wrote themselves.
felt personally offended by a disappointing plate of jollof.
charged every device immediately after the light came back.
hidden a portion of snacks for later during a busy family gathering.
explained a Nigerian expression abroad and realised a direct translation wasn't helping.
been recruited into helping at an event when I thought I was just a guest.
heard "we are almost there" from somebody who had barely started getting ready.
had to explain that family approval and personal compatibility were different questions.
missed a very ordinary food or sound from home while travelling.
changed my mind about a tradition after hearing what it meant to somebody else.
asked a partner what kind of support they needed during a move abroad.
learned a phrase from a partner's home language because it mattered to them.
felt grateful when somebody defended my privacy during family questioning.
had a thoughtful conversation about whose family traditions to include in a celebration.
realised that a familiar joke about relationships didn't reflect what I wanted.
needed reassurance that choosing a different path didn't mean rejecting my family.
found a new way to feel connected to home through somebody I cared about.
`,
  ],
  [
    "likely",
    `
turn a suya stop into an unofficial second date
use "have you eaten?" as the opening line of a romance
choose a date-night playlist before choosing the venue
introduce a crush to an auntie and immediately regret how observant she is
save the last puff-puff for somebody and pretend it means nothing
call somebody "my person" before admitting they have a crush
make a long-distance call last until breakfast in one country
send a Nigerian love song instead of directly admitting their feelings
claim an owambe invitation is casual while planning the outfit for days
become suspiciously helpful when a crush visits the family
turn a rainy cancelled outing into a much better date at home
flirt confidently in a home language and blush explaining the translation
find somebody more attractive after hearing them greet an elder thoughtfully
plan a romantic reunion around the food somebody has missed from home
have a fictional Nollywood-level explanation for one delayed reply
make a thoughtful date out of a very ordinary neighbourhood walk
pretend not to notice a relative asking whether they are smiling at their phone
create a private joke involving a badly timed "I'm coming"
remember exactly which song played during a promising conversation
convince a friend that buying extra small chops was definitely not romantic
have strong evidence for why their favourite jollof is superior
charge three power banks after one short power cut
become the unofficial organiser at a party they only came to enjoy
tell the longest story about a very short trip in traffic
be asked to take every photograph at a family gathering
reserve a chair and somehow lose it anyway
pack food from home more carefully than their clothes
translate Nigerian slang into English and make it more confusing
announce they are leaving a gathering and stay another hour
recognise a relative's mood from the way their full name is called
ask which family traditions a partner would genuinely like to keep
defend a partner's privacy without starting a family argument
make somebody abroad feel included in an ordinary day at home
discuss celebration costs before anybody makes public promises
remember which greeting matters to a partner's family
support a partner's relocation plans while being honest about their own feelings
make room for two different family customs in one celebration
notice when a joke about relationships has become uncomfortable
ask what "supporting each other" looks like during a demanding season
make a partner feel at home without expecting them to copy every tradition
`,
  ],
  [
    "rather",
    `
A suya stop after a long walk|A homemade dinner with a carefully chosen playlist
Receive "have you eaten?" with genuine attention|Receive a voice note remembering your difficult afternoon
An owambe date with coordinated outfits|A quiet date with absolutely no photographs
A romantic invitation in Pidgin|A romantic invitation in a home language you are learning
A partner who knows your favourite small chops|A partner who remembers your preferred soup and swallow
A virtual dinner across two countries|A shared playlist and an unhurried late-night call
Go to a Nigerian music show together|Stay home and debate your favourite Nigerian songs together
Introduce a date to your closest cousin first|Introduce a date to your oldest friend first
Be surprised with your favourite food from home|Be surprised with tickets to visit a place you've discussed
A romantic reunion at arrivals with snacks|A quiet reunion after you've both had time to rest
A first date during a wonderfully calm afternoon|A first date after the city has finally quieted down
Have somebody learn your family's favourite greeting|Have somebody learn the story behind your favourite family recipe
A date where rain changes every plan|A date where both of you deliberately make no detailed plans
A romantic Nollywood marathon with commentary|A playlist of love songs with an explanation for every choice
Hear a crush call you "my person" privately|Hear a crush describe a thoughtful future plan involving you
Share your favourite local food spot|Discover a new food spot together
Get a playful "you have forgotten me" message|Get a straightforward "I wanted to hear your voice" message
Dress beautifully for a small family introduction|Dress casually for a long honest conversation before any introduction
A date that ends with takeaway puff-puff|A date that starts with choosing ingredients in a market
One carefully planned reunion after months apart|Small reliable ways to feel close throughout the months apart
Unlimited excellent puff-puff at every party|Always arrive just before the best food is served
Choose the jollof for every family gathering|Choose the music for every family gathering
Have a power bank that is always charged|Always remember where you left your charging cable
Be the person taking all the family photographs|Be the person persuading everybody to stand still
Bring home too much party food|Bring home too many souvenirs from a short trip
Have every relative pronounce your nickname differently|Have every friend invent a completely different nickname
Get perfect directions from a stranger|Find the one friend who actually knows a shortcut
Spend an afternoon arguing about a favourite Nigerian film|Spend an afternoon arguing about a favourite Nigerian meal
Always guess when a family event will actually start|Always guess when your family will actually leave
Be famous for an excellent soup recipe|Be famous for organising a surprisingly calm family event
Build a new tradition combining both families|Take turns giving each family's traditions the spotlight
Discuss relocation expectations before making big plans|Discuss the relationship expectations that would guide any relocation choice
Have a partner understand your family's language|Have a partner be curious enough to keep learning it
Keep introductions small and personal|Include more relatives but keep the plans simple
Explain a family custom before a partner experiences it|Experience the custom together and make room for questions afterwards
Stay connected to home through regular conversations|Stay connected to home through shared food and music
Agree a celebration budget before choosing a date|Agree what the celebration should mean before choosing a budget
Have a partner support you during family pressure|Have a partner help you prepare a clear response beforehand
Visit each other's hometowns slowly|Hear the personal stories behind each other's hometown photographs
Be understood when you say you miss home|Be helped to create a new feeling of home where you are
`,
  ],
];
export const naijaPrompts: Prompt[] = packs.flatMap(([kind, text]) =>
  text
    .trim()
    .split("\n")
    .map((raw, index) => {
      const line = raw.trim();
      return {
        id: `naija-20261119-${kind}-${String(index + 1).padStart(3, "0")}`,
        kind,
        heat: index < 20 ? "afterdark" : "bold",
        adult: index < 20,
        deep: index >= 30,
        text:
          kind === "rather"
            ? "Would you rather…"
            : kind === "never"
              ? `Never have I ever ${line}`
              : kind === "likely"
                ? `Who is most likely to ${line}?`
                : line,
        ...(kind === "rather"
          ? { options: line.split("|") as [string, string] }
          : {}),
      };
    }),
);
